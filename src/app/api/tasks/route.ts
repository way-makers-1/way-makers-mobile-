import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { syncProfileToOtherDbs, getCockroachClient } from "@/lib/db-sync";
import { createClient } from "@supabase/supabase-js";
import { RewardService } from "@/lib/services/reward-service";
// NOTE: this route's primary datastore is Neon via the `pg` package, which
// opens a raw TCP socket. Vercel's Edge Runtime (and Cloudflare Workers) do
// not support raw TCP, so `runtime = 'edge'` here would make every request
// to this route fail with "Database connection failed" in production. Do
// not re-add `export const runtime = 'edge'` unless `pg` is replaced with an
// HTTP/WebSocket-based driver (e.g. @neondatabase/serverless).
export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

let pgClientModule: any = null;

async function getNeonClient() {
  const connectionString = process.env.NEON_DATABASE_URL;
  if (!connectionString) return null;

  try {
    if (!pgClientModule) {
      pgClientModule = await import('pg').then(m => m.default || m);
    }
    const client = new pgClientModule.Client({
      connectionString,
      ssl: { rejectUnauthorized: true },
    });
    await client.connect();
    return client;
  } catch (e) {
    console.warn("pg/Neon client connection failed or not supported in this runtime:", e);
    return null;
  }
}

// 1. GET: Fetch tasks assigned to the user or their team
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;

  let client = null;
  try {
    client = await getNeonClient();
    if (!client) {
      return NextResponse.json({ error: "Database connection failed" }, { status: 500 });
    }

    // SECURITY: role must come from the `profiles` table, never from
    // `user.user_metadata` — that field is client-writable via
    // `supabase.auth.updateUser()` and must never be trusted for authorization.
    const roleRes = await client.query("SELECT role FROM public.profiles WHERE id = $1", [userId]);
    const role = roleRes.rows[0]?.role || "member";

    let query = "";
    let params: any[] = [];

    // Admins and owners can see all tasks. Members and leads see their own/team tasks.
    if (role === "admin" || role === "owner" || role === "super_admin") {
      query = `SELECT * FROM public.tasks ORDER BY created_at DESC`;
    } else {
      query = `
        SELECT * FROM public.tasks
        WHERE assignee_id = $1
           OR creator_id = $1
           OR team_id IN (
             SELECT team_id FROM public.profiles WHERE id = $1
           )
        ORDER BY created_at DESC
      `;
      params = [userId];
    }

    const result = await client.query(query, params);
    return NextResponse.json({ tasks: result.rows });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to fetch tasks" }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}

// 2. POST: Create a task (supports single or bulk assignee arrays)
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const taskData = await request.json();
  const { title, description, priority, coins_reward, xp_reward, assignee_id, assignee_ids, team_id, due_date } = taskData;

  if (!title || (!assignee_id && !assignee_ids)) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const targetAssigneeIds: string[] = Array.isArray(assignee_ids)
    ? assignee_ids
    : (Array.isArray(assignee_id) ? assignee_id : [assignee_id].filter(Boolean));

  let client = null;
  try {
    client = await getNeonClient();
    if (!client) {
      return NextResponse.json({ error: "Database connection failed" }, { status: 500 });
    }

    // SECURITY: role must come from the `profiles` table, never from
    // `user.user_metadata` — see note in GET above.
    const roleRes = await client.query("SELECT role FROM public.profiles WHERE id = $1", [user.id]);
    const role = roleRes.rows[0]?.role || "member";
    if (role !== "admin" && role !== "owner" && role !== "super_admin" && role !== "team_lead") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const createdTasks = [];
    for (const id of targetAssigneeIds) {
      // Look up user's team_id to satisfy NOT NULL constraint
      let finalTeamId = team_id;
      if (!finalTeamId) {
        const teamCheck = await client.query("SELECT team_id FROM public.profiles WHERE id = $1", [id]);
        finalTeamId = teamCheck.rows[0]?.team_id || null;
      }
      
      if (!finalTeamId) {
        const defaultTeam = await client.query("SELECT id FROM public.teams LIMIT 1");
        finalTeamId = defaultTeam.rows[0]?.id || null;
      }

      // Enforce team lead isolation on creation: team lead can only assign to their own team
      if (role === "team_lead") {
        const leadProfile = await client.query("SELECT team_id FROM public.profiles WHERE id = $1", [user.id]);
        const leadTeamId = leadProfile.rows[0]?.team_id;
        if (finalTeamId !== leadTeamId) {
          continue; // Skip this user as they belong to another team
        }
      }

      const query = `
        INSERT INTO public.tasks (
          title, description, status, priority, 
          coins_reward, xp_reward, assignee_id, creator_id, team_id, due_date, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        RETURNING *
      `;
      const params = [
        title,
        description || "",
        "assigned",
        priority || "medium",
        parseInt(coins_reward, 10) || 0,
        parseInt(xp_reward, 10) || 100,
        id,
        user.id,
        finalTeamId,
        due_date ? new Date(due_date).toISOString() : null,
      ];

      const result = await client.query(query, params);
      createdTasks.push(result.rows[0]);
    }

    return NextResponse.json({ 
      success: true, 
      tasks: createdTasks, 
      task: createdTasks[0] || null 
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to create tasks" }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}

// 3. PATCH: Update task status or full details (edit/reassign)
export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;

  const body = await request.json();
  const { taskId, status, title, description, priority, coins_reward, xp_reward, assignee_id, team_id, due_date } = body;

  if (!taskId) {
    return NextResponse.json({ error: "Missing task ID" }, { status: 400 });
  }

  let client = null;
  try {
    client = await getNeonClient();
    if (!client) {
      return NextResponse.json({ error: "Database connection failed" }, { status: 500 });
    }

    // SECURITY: role must come from the `profiles` table, never from
    // `user.user_metadata` — see note in GET above. This value gates
    // task-status transitions that trigger real coin/XP payouts below, so it
    // must not be spoofable by the requesting user.
    const roleRes = await client.query("SELECT role FROM public.profiles WHERE id = $1", [userId]);
    const role = roleRes.rows[0]?.role || "member";

    // Get original task
    const checkRes = await client.query("SELECT * FROM public.tasks WHERE id = $1", [taskId]);
    if (checkRes.rows.length === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const task = checkRes.rows[0];

    const isAssignee = task.assignee_id === userId;
    const isCreator = task.creator_id === userId;
    const isAdmin = role === "admin" || role === "owner" || role === "super_admin";
    const isLead = role === "team_lead" || isAdmin;

    const canEditDetails = isCreator || isAdmin;
    const canUpdateStatus = isAssignee || isCreator || isLead;

    if (!canUpdateStatus && !canEditDetails) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (status !== undefined && !canUpdateStatus) {
      return NextResponse.json({ error: "Forbidden: Cannot update status" }, { status: 403 });
    }

    // Team Lead isolation check
    if (role === "team_lead" && !isAdmin) {
      const leadProfile = await client.query("SELECT team_id FROM public.profiles WHERE id = $1", [userId]);
      const leadTeamId = leadProfile.rows[0]?.team_id;
      if (task.team_id !== leadTeamId) {
        return NextResponse.json({ error: "Forbidden: Cannot edit tasks outside your team" }, { status: 403 });
      }
    }

    let query = "";
    let params: any[] = [];

    // Check if we are updating details
    const isDetailUpdate = (
      title !== undefined || 
      description !== undefined || 
      priority !== undefined || 
      coins_reward !== undefined || 
      xp_reward !== undefined || 
      assignee_id !== undefined || 
      due_date !== undefined || 
      team_id !== undefined
    );

    if (canEditDetails && isDetailUpdate) {
      let finalTeamId = team_id !== undefined ? team_id : task.team_id;
      let finalAssigneeId = assignee_id !== undefined ? assignee_id : task.assignee_id;

      if (assignee_id !== undefined && assignee_id !== task.assignee_id && team_id === undefined) {
        const teamCheck = await client.query("SELECT team_id FROM public.profiles WHERE id = $1", [assignee_id]);
        finalTeamId = teamCheck.rows[0]?.team_id || finalTeamId;
      }
      
      if (!finalTeamId) {
        const defaultTeam = await client.query("SELECT id FROM public.teams LIMIT 1");
        finalTeamId = defaultTeam.rows[0]?.id || null;
      }

      // Enforce team lead isolation on reassignment
      if (role === "team_lead" && !isAdmin) {
        const leadProfile = await client.query("SELECT team_id FROM public.profiles WHERE id = $1", [userId]);
        const leadTeamId = leadProfile.rows[0]?.team_id;
        if (finalTeamId !== leadTeamId) {
          return NextResponse.json({ error: "Forbidden: Cannot assign tasks to members of other teams" }, { status: 403 });
        }
      }

      query = `
        UPDATE public.tasks
        SET title = $1, description = $2,
            priority = $3, coins_reward = $4, xp_reward = $5, assignee_id = $6, team_id = $7,
            due_date = $8, status = COALESCE($9, status), updated_at = NOW()
        WHERE id = $10
        RETURNING *
      `;
      params = [
        title !== undefined ? title : task.title,
        description !== undefined ? description : task.description,
        priority !== undefined ? priority : task.priority,
        coins_reward !== undefined ? parseInt(coins_reward, 10) : task.coins_reward,
        xp_reward !== undefined ? parseInt(xp_reward, 10) : task.xp_reward,
        finalAssigneeId,
        finalTeamId,
        due_date !== undefined ? (due_date ? new Date(due_date).toISOString() : null) : task.due_date,
        status !== undefined ? status : null,
        taskId
      ];
    } else {
      // Just status transition update
      let completedAtUpdate = "";
      if (status === "accepted" && task.status !== "accepted") {
        completedAtUpdate = ", completed_at = NOW()";

        // Centralized Reward Service (Issue 7 & 10)
        if (task.assignee_id) {
          await RewardService.awardRewards({
            userId: task.assignee_id,
            coinsAmount: task.coins_reward || 0,
            xpAmount: task.xp_reward || 100,
            sourceType: "task_completed",
            sourceId: taskId,
            note: `Completed task: ${task.title || "Task"}`,
            supabaseAdmin,
          });
        }
      }

      query = `
        UPDATE public.tasks
        SET status = $1, updated_at = NOW() ${completedAtUpdate}
        WHERE id = $2
        RETURNING *
      `;
      params = [status, taskId];
    }

    const result = await client.query(query, params);
    return NextResponse.json({ task: result.rows[0] });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to update task" }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}

// 4. DELETE: Delete a task
export async function DELETE(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;

  const { taskId } = await request.json();
  if (!taskId) {
    return NextResponse.json({ error: "Missing task ID" }, { status: 400 });
  }

  let client = null;
  try {
    client = await getNeonClient();
    if (!client) {
      return NextResponse.json({ error: "Database connection failed" }, { status: 500 });
    }

    // SECURITY: role must come from the `profiles` table, never from
    // `user.user_metadata` — see note in GET above.
    const roleRes = await client.query("SELECT role FROM public.profiles WHERE id = $1", [userId]);
    const role = roleRes.rows[0]?.role || "member";

    const taskRes = await client.query("SELECT * FROM public.tasks WHERE id = $1", [taskId]);
    if (taskRes.rows.length === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const task = taskRes.rows[0];
    const isCreator = task.creator_id === userId;
    const isAdmin = role === "admin" || role === "owner" || role === "super_admin";

    if (!isCreator && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await client.query("DELETE FROM public.tasks WHERE id = $1", [taskId]);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to delete task" }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}
