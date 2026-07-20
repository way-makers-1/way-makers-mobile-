import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getNeonClient } from "@/lib/db-sync";
import { getVerifiedRoleAndTeam } from "@/lib/auth-utils";

export const dynamic = 'force-dynamic';

/**
 * SECURITY: verifies the current user is authenticated AND is actually
 * related to the given task (assignee, creator, a lead/admin of its team,
 * or a global admin/owner) before letting them read or write its
 * attachments. Without this, any request could read every attachment
 * (including file URLs) on every task on the platform just by omitting
 * or guessing a taskId.
 */
async function verifyTaskAccess(supabase: any, userId: string, taskId: string) {
  const { data: task } = await supabase
    .from("tasks")
    .select("id, assignee_id, creator_id, team_id")
    .eq("id", taskId)
    .single();

  if (!task) return { allowed: false, status: 404 as const, error: "Task not found" };

  const { role, teamId } = await getVerifiedRoleAndTeam(supabase, userId);
  const isAdmin = role === "admin" || role === "super_admin" || role === "owner";
  const isRelated =
    isAdmin ||
    task.assignee_id === userId ||
    task.creator_id === userId ||
    (role === "team_lead" && teamId && teamId === task.team_id);

  if (!isRelated) return { allowed: false, status: 403 as const, error: "Forbidden" };
  return { allowed: true as const };
}

// GET: Fetch attachments for a task (requires the caller to be related to that task)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const taskId = searchParams.get("taskId");

  if (!taskId) {
    return NextResponse.json({ error: "Missing taskId" }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const access = await verifyTaskAccess(supabase, user.id, taskId);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { data, error } = await supabase
    .from("task_attachments")
    .select("*")
    .eq("task_id", taskId)
    .order("created_at", { ascending: true });

  if (!error && data) {
    return NextResponse.json({ attachments: data });
  }

  // Fallback to Neon database (same taskId scoping — never return everything)
  let client = null;
  try {
    client = await getNeonClient();
    if (!client) {
      return NextResponse.json({ attachments: [] });
    }

    const res = await client.query(
      "SELECT * FROM public.task_attachments WHERE task_id = $1 ORDER BY created_at ASC",
      [taskId]
    );
    return NextResponse.json({ attachments: res.rows });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}

// POST: Add a task attachment (metadata only)
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { taskId, fileName, fileUrl, fileSize } = body;

  if (!taskId || !fileName || !fileUrl) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const uploaderId = user.id;

  const access = await verifyTaskAccess(supabase, uploaderId, taskId);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  try {
    // 1. Insert into Supabase
    const { data: sbData, error: sbError } = await supabase
      .from("task_attachments")
      .insert({
        task_id: taskId,
        uploader_id: uploaderId,
        file_name: fileName,
        file_url: fileUrl,
        file_size: parseInt(fileSize, 10) || 0,
      })
      .select()
      .single();

    if (sbError) throw sbError;

    // 2. Sync to Neon DB
    let client = null;
    try {
      client = await getNeonClient();
      if (client) {
        await client.query(
          `INSERT INTO public.task_attachments (id, task_id, uploader_id, file_name, file_url, file_size, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            sbData.id,
            sbData.task_id,
            sbData.uploader_id,
            sbData.file_name,
            sbData.file_url,
            sbData.file_size,
            sbData.created_at,
          ]
        );
      }
    } catch (neonErr: any) {
      console.error("Failed to sync task attachment to Neon DB:", neonErr.message);
    } finally {
      if (client) await client.end();
    }

    return NextResponse.json({ success: true, attachment: sbData });
  } catch (err: unknown) {
    console.error("Error creating task attachment:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
