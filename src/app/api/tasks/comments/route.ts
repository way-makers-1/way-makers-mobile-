import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getNeonClient } from "@/lib/db-sync";
import { getVerifiedRoleAndTeam } from "@/lib/auth-utils";

export const dynamic = 'force-dynamic';

/**
 * SECURITY: verifies the current user is authenticated AND is actually
 * related to the given task (assignee, creator, a lead/admin of its team,
 * or a global admin/owner) before letting them read or write its
 * comments/attachments. Without this, any authenticated (or even anonymous,
 * before this fix) request could read every comment on every task on the
 * platform just by omitting/guessing a taskId.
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

// GET: Fetch comments for a task (requires the caller to be related to that task)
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
    .from("task_comments")
    .select("*")
    .eq("task_id", taskId)
    .order("created_at", { ascending: true });

  if (!error && data) {
    return NextResponse.json({ comments: data });
  }

  // Fallback to Neon database (same taskId scoping — never return all comments)
  let client = null;
  try {
    client = await getNeonClient();
    if (!client) {
      return NextResponse.json({ comments: [] });
    }

    const res = await client.query(
      "SELECT * FROM public.task_comments WHERE task_id = $1 ORDER BY created_at ASC",
      [taskId]
    );
    return NextResponse.json({ comments: res.rows });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}

// POST: Add a comment to a task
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
  const { taskId, bodyText } = body;

  if (!taskId || !bodyText) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const authorId = user.id;

  const access = await verifyTaskAccess(supabase, authorId, taskId);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  try {
    // 1. Insert into Supabase
    const { data: sbData, error: sbError } = await supabase
      .from("task_comments")
      .insert({
        task_id: taskId,
        author_id: authorId,
        body: bodyText,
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
          `INSERT INTO public.task_comments (id, task_id, author_id, body, created_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            sbData.id,
            sbData.task_id,
            sbData.author_id,
            sbData.body,
            sbData.created_at,
          ]
        );
      }
    } catch (neonErr: any) {
      console.error("Failed to sync task comment to Neon DB:", neonErr.message);
    } finally {
      if (client) await client.end();
    }

    return NextResponse.json({ success: true, comment: sbData });
  } catch (err: unknown) {
    console.error("Error creating task comment:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
