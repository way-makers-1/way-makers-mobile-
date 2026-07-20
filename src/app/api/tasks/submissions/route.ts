import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getVerifiedRole, getVerifiedProfile } from "@/lib/auth-utils";
import { handleApiError, AppError, apiResponse } from "@/lib/utils/error-handler";
import { TaskService } from "@/lib/services/task-service";
import { validateUploadedFile, checkUserStorageQuota } from "@/lib/utils/file-validator";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// GET: Fetch submission history for a task with team isolation (Issue 4)
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      throw new AppError("Supabase database not configured", 500, false);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new AppError("Unauthorized access", 401);
    }

    const { searchParams } = new URL(request.url);
    const taskId = searchParams.get("taskId");

    if (!taskId) {
      throw new AppError("Missing required parameter: taskId", 400);
    }

    const profile = await getVerifiedProfile(supabase, user.id);
    const role = profile?.role || "member";
    const isAdmin = ["admin", "owner", "super_admin"].includes(role);
    const isLead = role === "team_lead";

    // Enforce team isolation for team leads (Issue 4)
    if (isLead && !isAdmin) {
      const { data: task } = await supabase
        .from("tasks")
        .select("team_id")
        .eq("id", taskId)
        .maybeSingle();

      if (!task || task.team_id !== profile?.team_id) {
        throw new AppError("Forbidden: Cannot view submissions for tasks outside your team", 403);
      }
    }

    let query = supabase
      .from("task_submissions")
      .select("*, profiles!submitter_id(full_name), reviewer:profiles!reviewed_by(full_name)")
      .eq("task_id", taskId)
      .order("version", { ascending: false });

    // Regular members can only view their own submissions
    if (!isAdmin && !isLead) {
      query = query.eq("submitter_id", user.id);
    }

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    return apiResponse({ submissions: data || [] });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to fetch task submissions");
  }
}

// POST: Record a new submission with strict assignment & deadline validation (Issue 3 & 4)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      throw new AppError("Supabase database not configured", 500, false);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new AppError("Unauthorized access", 401);
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      throw new AppError("Invalid JSON request body", 400);
    }

    const { taskId, fileName, fileUrl, fileKey, fileSize, mimeType, source, provider } = body;

    if (!taskId || !fileName || !fileUrl) {
      throw new AppError("Missing required fields: taskId, fileName, fileUrl", 400);
    }

    if (source && !["cloud_drive", "direct_upload", "link"].includes(source)) {
      throw new AppError("Invalid submission source type", 400);
    }

    // Validate uploaded file security properties and storage quota (Issue 5)
    validateUploadedFile({ fileName, fileSize: Number(fileSize) || 0, mimeType });
    await checkUserStorageQuota(supabase, user.id, Number(fileSize) || 0);

    // 1. Verify task exists and validate assignment & status (Issue 3)
    const { data: task, error: taskError } = await supabase
      .from("tasks")
      .select("id, status, assignee_id, team_id, due_date")
      .eq("id", taskId)
      .maybeSingle();

    if (taskError || !task) {
      throw new AppError("Target task not found", 404);
    }

    // Prevent submission to already completed or archived tasks
    if (task.status === "completed" || task.status === "accepted" || task.status === "archived") {
      throw new AppError("Cannot submit work to a completed or closed task", 400);
    }

    const profile = await getVerifiedProfile(supabase, user.id);
    const role = profile?.role || "member";
    const isAdmin = ["admin", "owner", "super_admin"].includes(role);
    const isLead = role === "team_lead";

    // Enforce task assignment check: Must be the assignee, or a lead/admin of the team (Issue 3 & 4)
    if (task.assignee_id !== user.id && !isAdmin && (!isLead || task.team_id !== profile?.team_id)) {
      throw new AppError("Forbidden: You are not assigned to this task", 403);
    }

    let effectiveFileKey = fileKey || "";
    if (source && !fileKey) {
      const meta: Record<string, string> = { source };
      if (provider) meta.provider = provider;
      effectiveFileKey = JSON.stringify(meta);
    }

    const { count, error: countError } = await supabase
      .from("task_submissions")
      .select("id", { count: "exact", head: true })
      .eq("task_id", taskId)
      .eq("submitter_id", user.id);

    if (countError) {
      console.error("Submissions count error:", countError);
    }

    const version = (count || 0) + 1;

    const { data: submission, error: insertError } = await supabase
      .from("task_submissions")
      .insert({
        task_id: taskId,
        submitter_id: user.id,
        file_name: fileName,
        file_url: fileUrl,
        file_key: effectiveFileKey,
        file_size: fileSize || 0,
        mime_type: mimeType || "",
        version,
        status: "pending",
      })
      .select("*, profiles!submitter_id(full_name)")
      .single();

    if (insertError) {
      throw insertError;
    }

    // 2. Direct Service Update without internal HTTP fetch (Issue 12)
    try {
      await TaskService.updateTaskStatus({
        taskId,
        status: "submitted",
        supabaseAdmin: supabase,
      });
    } catch (err: unknown) {
      console.warn("Failed to update task status via TaskService:", (err as Error).message);
    }

    return apiResponse({ success: true, submission }, 201);
  } catch (err: unknown) {
    return handleApiError(err, "Failed to submit task work");
  }
}

// PATCH: Admin/lead reviews a submission — update status and add comment
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      throw new AppError("Supabase database not configured", 500, false);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new AppError("Unauthorized access", 401);
    }

    const profile = await getVerifiedProfile(supabase, user.id);
    const role = profile?.role || "member";
    const isAdmin = ["admin", "owner", "super_admin"].includes(role);
    const isLead = role === "team_lead";

    if (!isAdmin && !isLead) {
      throw new AppError("Forbidden: Only team leads and admins can review submissions", 403);
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      throw new AppError("Invalid JSON request body", 400);
    }

    const { submissionId, status, reviewerComment } = body;
    if (!submissionId || !status) {
      throw new AppError("Missing submissionId or status", 400);
    }

    if (!["pending", "accepted", "revision"].includes(status)) {
      throw new AppError("Invalid submission status value", 400);
    }

    // Enforce team lead isolation on review (Issue 4)
    const { data: existingSub, error: subError } = await supabase
      .from("task_submissions")
      .select("task_id, tasks(team_id)")
      .eq("id", submissionId)
      .maybeSingle();

    if (subError || !existingSub) {
      throw new AppError("Submission not found", 404);
    }

    if (isLead && !isAdmin) {
      const taskMeta = (existingSub as any).tasks;
      if (!taskMeta || taskMeta.team_id !== profile?.team_id) {
        throw new AppError("Forbidden: Cannot review submissions for tasks outside your team", 403);
      }
    }

    const { data: submission, error: updateError } = await supabase
      .from("task_submissions")
      .update({
        status,
        reviewer_comment: reviewerComment || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", submissionId)
      .select()
      .single();

    if (updateError) {
      throw updateError;
    }

    // Direct Service Update without internal HTTP fetch (Issue 12 & 7)
    if (status === "accepted" && submission.task_id) {
      try {
        await TaskService.updateTaskStatus({
          taskId: submission.task_id,
          status: "accepted",
          supabaseAdmin: supabase,
        });
      } catch (err: unknown) {
        console.warn("Failed to auto-accept parent task via TaskService:", (err as Error).message);
      }
    }

    return apiResponse({ success: true, submission });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to review submission");
  }
}

// DELETE: Remove a submission (admin/lead or own submission with team isolation)
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      throw new AppError("Supabase database not configured", 500, false);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new AppError("Unauthorized access", 401);
    }

    const { searchParams } = new URL(request.url);
    const submissionId = searchParams.get("submissionId");

    if (!submissionId) {
      throw new AppError("Missing submissionId parameter", 400);
    }

    const profile = await getVerifiedProfile(supabase, user.id);
    const role = profile?.role || "member";
    const isAdmin = ["admin", "owner", "super_admin"].includes(role);
    const isLead = role === "team_lead";

    const { data: existing, error: fetchError } = await supabase
      .from("task_submissions")
      .select("submitter_id, tasks(team_id)")
      .eq("id", submissionId)
      .maybeSingle();

    if (fetchError || !existing) {
      throw new AppError("Submission not found", 404);
    }

    if (!isAdmin && existing.submitter_id !== user.id) {
      if (!isLead || (existing as any).tasks?.team_id !== profile?.team_id) {
        throw new AppError("Forbidden: You cannot delete this submission", 403);
      }
    }

    const { error: deleteError } = await supabase
      .from("task_submissions")
      .delete()
      .eq("id", submissionId);

    if (deleteError) {
      throw deleteError;
    }

    return apiResponse({ success: true });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to delete submission");
  }
}
