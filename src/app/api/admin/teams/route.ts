import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyAdmin, verifyUser } from "@/lib/auth-utils";
import { syncSingleTeamToOtherDbs, deleteTeamFromOtherDbs, syncProfileToOtherDbs } from "@/lib/db-sync";

export const runtime = 'edge';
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

/**
 * POST: Create a new team
 */
export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  try {
    const teamData = await request.json();
    const { name, description, icon, color, leadId, assistantLeadId, capacity, visibility } = teamData;

    if (!name) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const { data: team, error } = await supabaseAdmin
      .from("teams")
      .insert({
        name,
        description: description || "",
        icon: icon || "[DIR]",
        color: color || "#3B82F6",
        lead_id: leadId || null,
        assistant_lead_id: assistantLeadId || null,
        capacity: Number(capacity) || 10,
        visibility: visibility || "public",
        status: "active",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }

    // Sync to Neon and CockroachDB
    await syncSingleTeamToOtherDbs(team);

    return NextResponse.json({ success: true, team });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

/**
 * PATCH: Update an existing team or merge teams
 */
export async function PATCH(request: NextRequest) {
  let auth = await verifyAdmin();
  let isLeadOfThisTeam = false;
  let userId = "";

  if (!auth.authorized) {
    const userAuth = await verifyUser();
    if (userAuth.authorized && userAuth.user && supabaseAdmin) {
      userId = userAuth.user.id;
      // SECURITY: role must come from the `profiles` table, never from
      // `user.user_metadata` — that field is client-writable via
      // `supabase.auth.updateUser()` and must not be trusted for authorization.
      const { data: profileRow } = await supabaseAdmin
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      if (profileRow?.role === "team_lead") {
        isLeadOfThisTeam = true;
      }
    }
  }

  if (!auth.authorized && !isLeadOfThisTeam) {
    return NextResponse.json({ error: "Forbidden: Access denied" }, { status: 403 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const { id, action, sourceTeamId, targetTeamId } = body;

    if (!auth.authorized && isLeadOfThisTeam) {
      const { data: profile } = await supabaseAdmin.from("profiles").select("team_id, role").eq("id", userId).single();
      if (!profile || profile.role !== "team_lead" || profile.team_id !== id) {
        return NextResponse.json({ error: "Forbidden: Cannot edit other teams" }, { status: 403 });
      }
    }

    // Handle MERGE Action
    if (action === "merge") {
      if (!sourceTeamId || !targetTeamId) {
        return NextResponse.json({ error: "Missing source or target team ID" }, { status: 400 });
      }

      // 1. Move all members from source team to target team in Supabase
      const { data: profilesToMove, error: selectErr } = await supabaseAdmin
        .from("profiles")
        .select("*")
        .eq("team_id", sourceTeamId);

      if (selectErr) {
        return NextResponse.json({ error: selectErr.message }, { status: 400 });
      }

      const { error: moveErr } = await supabaseAdmin
        .from("profiles")
        .update({ team_id: targetTeamId })
        .eq("team_id", sourceTeamId);

      if (moveErr) {
        return NextResponse.json({ error: moveErr.message }, { status: 400 });
      }

      // 2. Synchronize each updated profile to secondary databases
      for (const profile of profilesToMove || []) {
        const updatedProfile = {
          ...profile,
          team_id: targetTeamId,
        };
        await syncProfileToOtherDbs(updatedProfile);
      }

      // 3. Delete or archive the source team
      const { error: deleteTeamErr } = await supabaseAdmin
        .from("teams")
        .delete()
        .eq("id", sourceTeamId);

      if (deleteTeamErr) {
        // If delete fails (due to other FKs), archive it instead
        await supabaseAdmin.from("teams").update({ status: "archived" }).eq("id", sourceTeamId);
        const { data: archivedTeam } = await supabaseAdmin.from("teams").select("*").eq("id", sourceTeamId).single();
        if (archivedTeam) await syncSingleTeamToOtherDbs(archivedTeam);
      } else {
        await deleteTeamFromOtherDbs(sourceTeamId);
      }

      return NextResponse.json({ success: true, message: `Successfully merged and moved ${profilesToMove?.length || 0} members.` });
    }

    // Normal Update Action
    if (!id) {
      return NextResponse.json({ error: "Missing team ID" }, { status: 400 });
    }

    const {
      name, description, icon, color, leadId, assistantLeadId,
      capacity, weeklyGoals, monthlyGoals, activeProjects, kpis, internalNotes, visibility, status
    } = body;

    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (icon !== undefined) updates.icon = icon;
    if (color !== undefined) updates.color = color;
    if (leadId !== undefined) updates.lead_id = leadId || null;
    if (assistantLeadId !== undefined) updates.assistant_lead_id = assistantLeadId || null;
    if (capacity !== undefined) updates.capacity = Number(capacity);
    if (weeklyGoals !== undefined) updates.weekly_goals = weeklyGoals;
    if (monthlyGoals !== undefined) updates.monthly_goals = monthlyGoals;
    if (activeProjects !== undefined) updates.active_projects = activeProjects;
    if (kpis !== undefined) updates.kpis = kpis;
    if (internalNotes !== undefined) updates.internal_notes = internalNotes;
    if (visibility !== undefined) updates.visibility = visibility;
    if (status !== undefined) updates.status = status;

    const { data: updatedTeam, error: updateErr } = await supabaseAdmin
      .from("teams")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    // Sync to Neon and CockroachDB
    await syncSingleTeamToOtherDbs(updatedTeam);

    return NextResponse.json({ success: true, team: updatedTeam });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

/**
 * DELETE: Delete or Archive a team
 */
export async function DELETE(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  try {
    const { id, action } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "Missing team ID" }, { status: 400 });
    }

    if (action === "archive") {
      // Archive the team
      const { data: team, error } = await supabaseAdmin
        .from("teams")
        .update({ status: "archived" })
        .eq("id", id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 400 });
      }

      await syncSingleTeamToOtherDbs(team);
      return NextResponse.json({ success: true, team });
    } else {
      // Delete the team
      const { error } = await supabaseAdmin
        .from("teams")
        .delete()
        .eq("id", id);

      if (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 400 });
      }

      // Sync delete
      await deleteTeamFromOtherDbs(id);
      return NextResponse.json({ success: true });
    }
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
