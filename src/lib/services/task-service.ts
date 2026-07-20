import { AppError } from "@/lib/utils/error-handler";
import { getNeonClient, getCockroachClient, syncSingleTaskToOtherDbs } from "@/lib/db-sync";
import { RewardService } from "@/lib/services/reward-service";

export interface UpdateTaskStatusOptions {
  taskId: string;
  status: string;
  assigneeId?: string | null;
  supabaseAdmin?: any;
}

/**
 * Task Service (Issue 12: Remove Internal HTTP fetch).
 * Directly interacts with database layers without fragile HTTP loopbacks.
 * Integrates with RewardService for automatic, idempotent reward distribution on task acceptance.
 */
export class TaskService {
  /**
   * Update task status server-side and synchronize across databases.
   */
  static async updateTaskStatus(options: UpdateTaskStatusOptions): Promise<boolean> {
    const { taskId, status, assigneeId, supabaseAdmin } = options;

    if (!taskId || !status) {
      throw new AppError("Task ID and status are required for updating task state", 400);
    }

    let updatedTask: any | null = null;

    if (supabaseAdmin) {
      const updatePayload: any = {
        status,
        updated_at: new Date().toISOString(),
      };
      if (assigneeId !== undefined) {
        updatePayload.assignee_id = assigneeId;
      }

      if (status === "accepted") {
        updatePayload.completed_at = new Date().toISOString();
      }

      const { data, error } = await supabaseAdmin
        .from("tasks")
        .update(updatePayload)
        .eq("id", taskId)
        .select("*")
        .maybeSingle();

      if (error) {
        throw new AppError(`Failed to update task status in Supabase: ${(error as any).message}`, 500, false);
      }

      if (data) {
        updatedTask = data;
        await syncSingleTaskToOtherDbs(updatedTask);
      }
    } else {
      // Direct update in Neon if Supabase is unavailable
      const neonClient = await getNeonClient();
      if (neonClient) {
        try {
          const res = await neonClient.query(
            `UPDATE public.tasks 
             SET status = $1, updated_at = NOW() ${assigneeId !== undefined ? ", assignee_id = $3" : ""} ${status === "accepted" ? ", completed_at = NOW()" : ""} 
             WHERE id = $2 RETURNING *`,
            assigneeId !== undefined ? [status, taskId, assigneeId] : [status, taskId]
          );
          if (res.rows.length > 0) {
            updatedTask = res.rows[0];
            await syncSingleTaskToOtherDbs(updatedTask);
          }
        } finally {
          try { await neonClient.end(); } catch {}
        }
      }
    }

    // Direct update in CockroachDB to guarantee consistency
    const crClient = await getCockroachClient();
    if (crClient) {
      try {
        await crClient.query(
          `UPDATE public.tasks 
           SET status = $1, updated_at = NOW() ${assigneeId !== undefined ? ", assignee_id = $3" : ""} ${status === "accepted" ? ", completed_at = NOW()" : ""} 
           WHERE id = $2`,
          assigneeId !== undefined ? [status, taskId, assigneeId] : [status, taskId]
        );
      } catch (err: unknown) {
        console.error("Error updating task status in CockroachDB:", (err as any).message);
      } finally {
        try { await crClient.end(); } catch {}
      }
    }

    // Automatically award rewards when task transitions to accepted (Issue 7 & 10)
    if (status === "accepted" && updatedTask && updatedTask.assignee_id) {
      await RewardService.awardRewards({
        userId: updatedTask.assignee_id,
        coinsAmount: updatedTask.coins_reward || 0,
        xpAmount: updatedTask.xp_reward || 100,
        sourceType: "task_completed",
        sourceId: taskId,
        note: `Completed task: ${updatedTask.title || "Task"}`,
        supabaseAdmin,
      });
    }

    return true;
  }
}
