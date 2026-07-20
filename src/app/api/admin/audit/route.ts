import { NextResponse, type NextRequest } from "next/server";
import { verifyAdmin } from "@/lib/auth-utils";
import { createClient } from "@supabase/supabase-js";
import { syncProfileToOtherDbs, syncTeamsToOtherDbs, getNeonClient, getCockroachClient } from "@/lib/db-sync";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const neonUrl = process.env.NEON_DATABASE_URL;
const cockroachUrl = process.env.COCKROACH_DATABASE_URL;

export async function GET(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  try {
    const issues: { category: string; type: "error" | "warning"; msg: string }[] = [];
    const report: any = {
      supabaseProfilesCount: 0,
      neonProfilesCount: 0,
      cockroachProfilesCount: 0,
      unsyncedProfiles: []
    };

    const hasSupabase = !!(supabaseUrl && supabaseServiceKey);
    const supabaseAdmin = hasSupabase ? createClient(supabaseUrl!, supabaseServiceKey!) : null;

    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    // 1. Fetch Supabase Profiles & Teams
    const { data: sbProfiles, error: sbPError } = await supabaseAdmin.from("profiles").select("*");
    if (sbPError) issues.push({ category: "Supabase", type: "error", msg: `Failed to query profiles: ${sbPError.message}` });
    const { data: sbTeams, error: sbTError } = await supabaseAdmin.from("teams").select("*");
    if (sbTError) issues.push({ category: "Supabase", type: "error", msg: `Failed to query teams: ${sbTError.message}` });

    const profilesList = sbProfiles || [];
    const teamsList = sbTeams || [];
    report.supabaseProfilesCount = profilesList.length;

    const sbProfileMap = new Map(profilesList.map((p: any) => [p.id, p]));
    const sbTeamMap = new Map(teamsList.map((t: any) => [t.id, t]));

    // 2. Neon Profiles Check
    let neonProfiles: any[] = [];
    let neonTasks: any[] = [];
    if (neonUrl) {
      let client = null;
      try {
        client = await getNeonClient();
        if (client) {
          const pRes = await client.query("SELECT * FROM public.profiles");
          neonProfiles = pRes.rows || [];
          report.neonProfilesCount = neonProfiles.length;

          const tRes = await client.query("SELECT * FROM public.tasks");
          neonTasks = tRes.rows || [];
        }
      } catch (err: unknown) {
        issues.push({ category: "Neon Database", type: "error", msg: `Query error: ${(err as Error).message}` });
      } finally {
        if (client) await client.end();
      }
    } else {
      issues.push({ category: "Neon Database", type: "warning", msg: "Neon database connection not configured" });
    }

    // 3. CockroachDB Profiles Check
    let cockroachProfiles: any[] = [];
    let cockroachLedger: any[] = [];
    let cockroachNotifications: any[] = [];
    if (cockroachUrl) {
      let client = null;
      try {
        client = await getCockroachClient();
        if (client) {
          const pRes = await client.query("SELECT * FROM public.profiles");
          cockroachProfiles = pRes.rows || [];
          report.cockroachProfilesCount = cockroachProfiles.length;

          const lRes = await client.query("SELECT * FROM public.coins_ledger");
          cockroachLedger = lRes.rows || [];

          const nRes = await client.query("SELECT * FROM public.notifications");
          cockroachNotifications = nRes.rows || [];
        }
      } catch (err: unknown) {
        issues.push({ category: "CockroachDB", type: "error", msg: `Query error: ${(err as Error).message}` });
      } finally {
        if (client) await client.end();
      }
    } else {
      issues.push({ category: "CockroachDB", type: "warning", msg: "CockroachDB connection not configured" });
    }

    // 4. Synchronization Audit
    const neonProfileIds = new Set(neonProfiles.map((p) => p.id));
    const cockroachProfileIds = new Set(cockroachProfiles.map((p) => p.id));

    for (const p of profilesList) {
      const missingInNeon = neonUrl && !neonProfileIds.has(p.id);
      const missingInCockroach = cockroachUrl && !cockroachProfileIds.has(p.id);
      if (missingInNeon || missingInCockroach) {
        report.unsyncedProfiles.push(p);
        issues.push({
          category: "Database Synchronization",
          type: "error",
          msg: `Profile "${p.full_name}" (${p.email}) is missing in: ${[
            missingInNeon ? "Neon" : null,
            missingInCockroach ? "CockroachDB" : null
          ].filter(Boolean).join(", ")}`
        });
      }
    }

    // 5. Database Reference Integrity Audits
    // Profiles -> Teams
    for (const p of profilesList) {
      if (p.team_id && !sbTeamMap.has(p.team_id)) {
        issues.push({
          category: "User Profiles",
          type: "error",
          msg: `User "${p.full_name}" (${p.email}) references deleted or non-existent team ID: ${p.team_id}`
        });
      }
    }

    // Teams -> Lead (profiles)
    for (const t of teamsList) {
      if (t.lead_id && !sbProfileMap.has(t.lead_id)) {
        issues.push({
          category: "Teams",
          type: "warning",
          msg: `Team "${t.name}" references invalid lead user ID: ${t.lead_id}`
        });
      }
    }

    // Tasks -> Users & Teams
    for (const t of neonTasks) {
      if (t.assignee_id && !sbProfileMap.has(t.assignee_id)) {
        issues.push({
          category: "Tasks Integrity",
          type: "error",
          msg: `Task "${t.title}" (${t.id}) references missing assignee ID: ${t.assignee_id}`
        });
      }
      if (t.team_id && !sbTeamMap.has(t.team_id)) {
        issues.push({
          category: "Tasks Integrity",
          type: "error",
          msg: `Task "${t.title}" (${t.id}) references missing team ID: ${t.team_id}`
        });
      }
    }

    // Notifications & Ledger -> Users
    for (const l of cockroachLedger) {
      if (l.user_id && !sbProfileMap.has(l.user_id)) {
        issues.push({
          category: "Coins Ledger",
          type: "warning",
          msg: `Ledger entry #${l.id} (${l.amount} coins) references missing user ID: ${l.user_id}`
        });
      }
    }

    for (const n of cockroachNotifications) {
      if (n.user_id && !sbProfileMap.has(n.user_id)) {
        issues.push({
          category: "Notifications",
          type: "warning",
          msg: `Notification #${n.id} ("${n.title}") references missing user ID: ${n.user_id}`
        });
      }
    }

    return NextResponse.json({
      success: true,
      report,
      issues
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  try {
    const { action } = await request.json();

    const hasSupabase = !!(supabaseUrl && supabaseServiceKey);
    const supabaseAdmin = hasSupabase ? createClient(supabaseUrl!, supabaseServiceKey!) : null;

    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    if (action === "repair_sync") {
      // 1. Sync teams first
      await syncTeamsToOtherDbs();

      // 2. Fetch all profiles and sync
      const { data: profiles } = await supabaseAdmin.from("profiles").select("*");
      let repairedCount = 0;
      
      for (const p of profiles || []) {
        await syncProfileToOtherDbs({
          id: p.id,
          email: p.email,
          full_name: p.full_name,
          role: p.role,
          team_id: p.team_id
        });
        repairedCount++;
      }

      return NextResponse.json({ success: true, message: `Successfully re-synced and repaired ${repairedCount} profiles across Neon and CockroachDB.` });
    }

    if (action === "clean_orphaned_teams") {
      const { data: teams } = await supabaseAdmin.from("teams").select("id");
      const teamIds = new Set((teams || []).map(t => t.id));

      const { data: profiles } = await supabaseAdmin.from("profiles").select("id, email, full_name, role, team_id");
      let cleanedCount = 0;

      for (const p of profiles || []) {
        if (p.team_id && !teamIds.has(p.team_id)) {
          // Reset team_id to null
          await supabaseAdmin.from("profiles").update({ team_id: null }).eq("id", p.id);
          // Sync to other databases
          await syncProfileToOtherDbs({
            id: p.id,
            email: p.email,
            full_name: p.full_name,
            role: p.role,
            team_id: null
          });
          cleanedCount++;
        }
      }

      return NextResponse.json({ success: true, message: `Successfully reset and synced ${cleanedCount} orphaned user team references.` });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
