import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getVerifiedRole } from "@/lib/auth-utils";

/**
 * /api/admin/teams/drive-config
 *
 * GET  ?teamId=xxx  — Return the configured Google Drive folder URL for a team.
 * PATCH { teamId, driveFolderUrl } — Set/update the team's Drive folder URL.
 *
 * Admin-only endpoint.
 *
 * Architecture note:
 * We store the Drive folder URL directly in the `teams.drive_folder_url` column.
 * Members do NOT upload to Drive through our server. Instead:
 * 1. Admin sets the folder URL per team in the admin panel.
 * 2. When submitting a task, members see the Drive folder link and upload there.
 * 3. They paste the share link into the submission form.
 * 4. The server records: file_name, file_url (share link), source: "cloud_drive",
 *    provider: "google_drive" in the task_submissions table.
 * 5. No file bytes are ever stored on our servers.
 */
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = await getVerifiedRole(supabase, user.id);
  const isAdmin = ["admin", "owner", "super_admin", "team_lead"].includes(role);
  if (!isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get("teamId");

  if (!teamId) {
    return NextResponse.json({ error: "Missing teamId" }, { status: 400 });
  }

  const { data: team, error } = await supabase
    .from("teams")
    .select("id, name, drive_folder_url")
    .eq("id", teamId)
    .single();

  if (error || !team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  return NextResponse.json({ teamId: team.id, driveFolderUrl: team.drive_folder_url || null });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = await getVerifiedRole(supabase, user.id);
  const isAdmin = ["admin", "owner", "super_admin"].includes(role);
  if (!isAdmin) {
    return NextResponse.json({ error: "Forbidden: Admin-only endpoint" }, { status: 403 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { teamId, driveFolderUrl } = body;

  if (!teamId) {
    return NextResponse.json({ error: "Missing teamId" }, { status: 400 });
  }

  // Validate URL format (must be a Google Drive or Google Workspace URL if provided)
  if (driveFolderUrl && !driveFolderUrl.startsWith("http")) {
    return NextResponse.json(
      { error: "Invalid URL: must start with http(s)://" },
      { status: 400 }
    );
  }

  const { data: team, error } = await supabase
    .from("teams")
    .update({ drive_folder_url: driveFolderUrl || null })
    .eq("id", teamId)
    .select("id, name, drive_folder_url")
    .single();

  if (error || !team) {
    console.error("[drive-config] update error:", error);
    return NextResponse.json({ error: error?.message || "Failed to update team" }, { status: 500 });
  }



  return NextResponse.json({
    success: true,
    teamId: team.id,
    driveFolderUrl: team.drive_folder_url,
  });
}
