import { NextResponse, type NextRequest } from "next/server";
import { verifyAdmin } from "@/lib/auth-utils";
import { createClient } from "@supabase/supabase-js";
import { getNeonClient, getCockroachClient } from "@/lib/db-sync";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const neonUrl = process.env.NEON_DATABASE_URL;
const cockroachUrl = process.env.COCKROACH_DATABASE_URL;

export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  try {
    const { collections } = await request.json();

    if (!collections || !Array.isArray(collections)) {
      return NextResponse.json({ error: "Invalid collections request" }, { status: 400 });
    }

    const exportedData: any = {};
    const metadata: any = {
      timestamp: new Date().toISOString(),
      counts: {},
      integrity: { passed: true, errors: [] }
    };

    const hasSupabase = !!(supabaseUrl && supabaseServiceKey);
    const supabaseAdmin = hasSupabase ? createClient(supabaseUrl!, supabaseServiceKey!) : null;

    // 1. Export profiles
    if (collections.includes("profiles")) {
      if (supabaseAdmin) {
        const { data, error } = await supabaseAdmin.from("profiles").select("*");
        if (error) throw new Error(`Supabase profiles query error: ${(error as Error).message}`);
        exportedData.profiles = data || [];
      } else {
        exportedData.profiles = [];
      }
      metadata.counts.profiles = exportedData.profiles.length;
    }

    // 2. Export teams
    if (collections.includes("teams")) {
      if (supabaseAdmin) {
        const { data, error } = await supabaseAdmin.from("teams").select("*");
        if (error) throw new Error(`Supabase teams query error: ${(error as Error).message}`);
        exportedData.teams = data || [];
      } else {
        exportedData.teams = [];
      }
      metadata.counts.teams = exportedData.teams.length;
    }

    // 3. Export tasks
    if (collections.includes("tasks")) {
      if (neonUrl) {
        let client = null;
        try {
          client = await getNeonClient();
          if (client) {
            const res = await client.query("SELECT * FROM public.tasks");
            exportedData.tasks = res.rows || [];
          } else {
            exportedData.tasks = [];
          }
        } catch (err: unknown) {
          throw new Error(`Neon tasks query error: ${(err as Error).message}`);
        } finally {
          if (client) await client.end();
        }
      } else {
        exportedData.tasks = [];
      }
      metadata.counts.tasks = exportedData.tasks.length;
    }

    // 4. Export meetings
    if (collections.includes("meetings")) {
      if (supabaseAdmin) {
        const { data, error } = await supabaseAdmin.from("meetings").select("*");
        if (error) throw new Error(`Supabase meetings query error: ${(error as Error).message}`);
        exportedData.meetings = data || [];
      } else {
        exportedData.meetings = [];
      }
      metadata.counts.meetings = exportedData.meetings.length;
    }

    // 5. Export courses
    if (collections.includes("courses")) {
      if (supabaseAdmin) {
        const { data, error } = await supabaseAdmin.from("courses").select("*");
        if (error) throw new Error(`Supabase courses query error: ${(error as Error).message}`);
        exportedData.courses = data || [];
      } else {
        exportedData.courses = [];
      }
      metadata.counts.courses = exportedData.courses.length;
    }

    // 6. Export ledger (coins ledger)
    if (collections.includes("ledger")) {
      if (cockroachUrl) {
        let client = null;
        try {
          client = await getCockroachClient();
          if (client) {
            const res = await client.query("SELECT * FROM public.coins_ledger");
            exportedData.ledger = res.rows || [];
          } else {
            exportedData.ledger = [];
          }
        } catch (err: unknown) {
          throw new Error(`CockroachDB ledger query error: ${(err as Error).message}`);
        } finally {
          if (client) await client.end();
        }
      } else {
        exportedData.ledger = [];
      }
      metadata.counts.ledger = exportedData.ledger.length;
    }

    // 7. Export notifications
    if (collections.includes("notifications")) {
      if (cockroachUrl) {
        let client = null;
        try {
          client = await getCockroachClient();
          if (client) {
            const res = await client.query("SELECT * FROM public.notifications");
            exportedData.notifications = res.rows || [];
          } else {
            exportedData.notifications = [];
          }
        } catch (err: unknown) {
          throw new Error(`CockroachDB notifications query error: ${(err as Error).message}`);
        } finally {
          if (client) await client.end();
        }
      } else {
        exportedData.notifications = [];
      }
      metadata.counts.notifications = exportedData.notifications.length;
    }

    // 8. Basic Integrity Checks on the Exported Dataset
    const profileIds = new Set((exportedData.profiles || []).map((p: any) => p.id));
    const teamIds = new Set((exportedData.teams || []).map((t: any) => t.id));

    if (exportedData.profiles && exportedData.teams) {
      for (const p of exportedData.profiles) {
        if (p.team_id && !teamIds.has(p.team_id)) {
          metadata.integrity.errors.push(`Profile ${p.email} (${p.id}) has invalid team reference: ${p.team_id}`);
          metadata.integrity.passed = false;
        }
      }
    }

    if (exportedData.tasks) {
      for (const t of exportedData.tasks) {
        if (t.assignee_id && !profileIds.has(t.assignee_id)) {
          metadata.integrity.errors.push(`Task "${t.title}" (${t.id}) references missing assignee: ${t.assignee_id}`);
          metadata.integrity.passed = false;
        }
        if (t.team_id && !teamIds.has(t.team_id)) {
          metadata.integrity.errors.push(`Task "${t.title}" (${t.id}) references missing team: ${t.team_id}`);
          metadata.integrity.passed = false;
        }
      }
    }

    if (exportedData.meetings) {
      for (const m of exportedData.meetings) {
        if (m.team_id && !teamIds.has(m.team_id)) {
          metadata.integrity.errors.push(`Meeting "${m.title}" (${m.id}) references missing team: ${m.team_id}`);
          metadata.integrity.passed = false;
        }
      }
    }

    return NextResponse.json({
      success: true,
      metadata,
      data: exportedData
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
