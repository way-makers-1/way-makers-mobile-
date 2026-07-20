import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Dynamically load Node-specific modules cleanly without eval to support modern bundlers and Cloudflare Edge (Issue 6)
let fs: any = null;
let path: any = null;
let Client: any = null;

export async function ensureNodeModules() {
  if (typeof window === "undefined" && process.env.NEXT_RUNTIME !== "edge") {
    try {
      if (!Client) {
        const pgMod = await import("pg");
        Client = pgMod.Client || pgMod.default?.Client;
      }
      if (!fs) {
        fs = await import("fs");
      }
      if (!path) {
        path = await import("path");
      }
    } catch {
      console.warn("Node-specific modules (fs, path, pg) are not available in this environment.");
    }
  }
}

/**
 * Resilient retry strategy with exponential backoff for database operations (Issue 5)
 */
export async function retrySync<T>(fn: () => Promise<T>, retries = 3, delayMs = 400): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, delayMs * Math.pow(1.5, attempt - 1)));
      }
    }
  }
  throw lastError;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const neonUrl = process.env.NEON_DATABASE_URL;
const cockroachUrl = process.env.COCKROACH_DATABASE_URL;

export function getDbConfigStatus() {
  const isNode = typeof window === "undefined" && process.env.NEXT_RUNTIME !== "edge";
  return {
    supabase: !!(supabaseUrl && supabaseServiceKey),
    neon: !!neonUrl && isNode,
    cockroach: !!cockroachUrl && isNode,
  };
}

export async function getNeonClient() {
  await ensureNodeModules();
  if (!neonUrl || !Client) return null;
  return retrySync(async () => {
    const client = new Client({
      connectionString: neonUrl,
      ssl: { rejectUnauthorized: false },
    });
    await client.connect();
    return client;
  });
}

export async function getCockroachClient() {
  await ensureNodeModules();
  if (!cockroachUrl || !Client) return null;
  return retrySync(async () => {
    const client = new Client({
      connectionString: cockroachUrl,
      ssl: { rejectUnauthorized: false },
    });
    await client.connect();
    return client;
  });
}



export async function syncSingleTeamToOtherDbs(team: any) {
  const status = getDbConfigStatus();
  const errors: string[] = [];

  if (status.neon) {
    let client = null;
    try {
      client = await getNeonClient();
      if (client) {
        await client.query(
          `INSERT INTO public.teams (
            id, name, description, lead_id,
            icon, color, assistant_lead_id, capacity, weekly_goals, monthly_goals,
            active_projects, kpis, internal_notes, visibility, status
           ) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) 
           ON CONFLICT (id) DO UPDATE 
           SET name = EXCLUDED.name, 
               description = EXCLUDED.description, 
               lead_id = EXCLUDED.lead_id, icon = EXCLUDED.icon, color = EXCLUDED.color,
               assistant_lead_id = EXCLUDED.assistant_lead_id, capacity = EXCLUDED.capacity,
               weekly_goals = EXCLUDED.weekly_goals, monthly_goals = EXCLUDED.monthly_goals,
               active_projects = EXCLUDED.active_projects, kpis = EXCLUDED.kpis,
               internal_notes = EXCLUDED.internal_notes, visibility = EXCLUDED.visibility,
               status = EXCLUDED.status`,
          [
            team.id,
            team.name,
            team.description || "",
            team.lead_id || null,
            team.icon || "[DIR]",
            team.color || "#3B82F6",
            team.assistant_lead_id || null,
            team.capacity || 10,
            team.weekly_goals || [],
            team.monthly_goals || [],
            team.active_projects || [],
            team.kpis || [],
            team.internal_notes || "",
            team.visibility || "public",
            team.status || "active"
          ]
        );
      }
    } catch (err: unknown) {
      console.error("Error syncing team to Neon:", (err as Error).message);
      errors.push(`Neon: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  if (status.cockroach) {
    let client = null;
    try {
      client = await getCockroachClient();
      if (client) {
        await client.query(
          `INSERT INTO public.teams (
            id, name, description, lead_id,
            icon, color, assistant_lead_id, capacity, weekly_goals, monthly_goals,
            active_projects, kpis, internal_notes, visibility, status
           ) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) 
           ON CONFLICT (id) DO UPDATE 
           SET name = EXCLUDED.name, 
               description = EXCLUDED.description, 
               lead_id = EXCLUDED.lead_id, icon = EXCLUDED.icon, color = EXCLUDED.color,
               assistant_lead_id = EXCLUDED.assistant_lead_id, capacity = EXCLUDED.capacity,
               weekly_goals = EXCLUDED.weekly_goals, monthly_goals = EXCLUDED.monthly_goals,
               active_projects = EXCLUDED.active_projects, kpis = EXCLUDED.kpis,
               internal_notes = EXCLUDED.internal_notes, visibility = EXCLUDED.visibility,
               status = EXCLUDED.status`,
          [
            team.id,
            team.name,
            team.description || "",
            team.lead_id || null,
            team.icon || "[DIR]",
            team.color || "#3B82F6",
            team.assistant_lead_id || null,
            team.capacity || 10,
            team.weekly_goals || [],
            team.monthly_goals || [],
            team.active_projects || [],
            team.kpis || [],
            team.internal_notes || "",
            team.visibility || "public",
            team.status || "active"
          ]
        );
      }
    } catch (err: unknown) {
      console.error("Error syncing team to CockroachDB:", (err as Error).message);
      errors.push(`CockroachDB: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  return { success: errors.length === 0, errors };
}

export async function deleteTeamFromOtherDbs(teamId: string) {
  const status = getDbConfigStatus();
  const errors: string[] = [];

  if (status.neon) {
    let client = null;
    try {
      client = await getNeonClient();
      if (client) {
        await client.query(`DELETE FROM public.teams WHERE id = $1`, [teamId]);
      }
    } catch (err: unknown) {
      console.error("Error deleting team from Neon:", (err as Error).message);
      errors.push(`Neon: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  if (status.cockroach) {
    let client = null;
    try {
      client = await getCockroachClient();
      if (client) {
        await client.query(`DELETE FROM public.teams WHERE id = $1`, [teamId]);
      }
    } catch (err: unknown) {
      console.error("Error deleting team from CockroachDB:", (err as Error).message);
      errors.push(`CockroachDB: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  return { success: errors.length === 0, errors };
}

export async function syncTeamsToOtherDbs() {
  await ensureNodeModules();
  if (!supabaseUrl || !supabaseServiceKey || !Client) {
    return { success: false, error: "Supabase not configured or runtime not supported" };
  }

  try {
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const { data: teams, error } = await supabaseAdmin
      .from("teams")
      .select("*");

    if (error) {
      return { success: false, error: (error as Error).message };
    }

    let neonSynced = 0;
    let cockroachSynced = 0;

    for (const t of teams || []) {
      const res = await syncSingleTeamToOtherDbs(t);
      if (res.success) {
        neonSynced++;
        cockroachSynced++;
      }
    }

    return { success: true, count: (teams || []).length, neonSynced, cockroachSynced };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}



export async function syncProfileToOtherDbs(profile: any) {
  const status = getDbConfigStatus();
  const errors: string[] = [];

  if (status.neon) {
    let client = null;
    try {
      client = await getNeonClient();
      if (client) {
        try {
          await client.query(`ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS secondary_teams text[] DEFAULT '{}'`);
        } catch {}
        await client.query(
          `INSERT INTO public.profiles (id, email, full_name, role, team_id, secondary_teams, xp, frozen, suspended_until, badges, internal_notes, coins_balance, approved) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) 
           ON CONFLICT (id) DO UPDATE 
           SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, role = EXCLUDED.role, team_id = EXCLUDED.team_id,
               secondary_teams = EXCLUDED.secondary_teams, xp = EXCLUDED.xp, frozen = EXCLUDED.frozen, suspended_until = EXCLUDED.suspended_until, 
               badges = EXCLUDED.badges, internal_notes = EXCLUDED.internal_notes,
               coins_balance = EXCLUDED.coins_balance, approved = EXCLUDED.approved`,
          [
            profile.id,
            profile.email,
            profile.full_name,
            profile.role,
            profile.team_id || null,
            profile.secondary_teams || [],
            profile.xp || 0,
            !!profile.frozen,
            profile.suspended_until ? new Date(profile.suspended_until as any).toISOString() : null,
            profile.badges || [],
            profile.internal_notes || "",
            profile.coins_balance || 0,
            !!profile.approved
          ]
        );
      }
    } catch (err: unknown) {
      console.error("Error syncing profile to Neon:", (err as Error).message);
      errors.push(`Neon: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  if (status.cockroach) {
    let client = null;
    try {
      client = await getCockroachClient();
      if (client) {
        try {
          await client.query(`ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS secondary_teams text[] DEFAULT '{}'`);
        } catch {}
        await client.query(
          `INSERT INTO public.profiles (id, email, full_name, role, team_id, secondary_teams, xp, frozen, suspended_until, badges, internal_notes, coins_balance, approved) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) 
           ON CONFLICT (id) DO UPDATE 
           SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, role = EXCLUDED.role, team_id = EXCLUDED.team_id,
               secondary_teams = EXCLUDED.secondary_teams, xp = EXCLUDED.xp, frozen = EXCLUDED.frozen, suspended_until = EXCLUDED.suspended_until, 
               badges = EXCLUDED.badges, internal_notes = EXCLUDED.internal_notes,
               coins_balance = EXCLUDED.coins_balance, approved = EXCLUDED.approved`,
          [
            profile.id,
            profile.email,
            profile.full_name,
            profile.role,
            profile.team_id || null,
            profile.secondary_teams || [],
            profile.xp || 0,
            !!profile.frozen,
            profile.suspended_until ? new Date(profile.suspended_until as any).toISOString() : null,
            profile.badges || [],
            profile.internal_notes || "",
            profile.coins_balance || 0,
            !!profile.approved
          ]
        );
      }
    } catch (err: unknown) {
      console.error("Error syncing profile to CockroachDB:", (err as Error).message);
      errors.push(`CockroachDB: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  return { success: errors.length === 0, errors };
}

export async function deleteProfileFromOtherDbs(profileId: string) {
  const status = getDbConfigStatus();
  const errors: string[] = [];

  if (status.neon) {
    let client = null;
    try {
      client = await getNeonClient();
      if (client) {
        await client.query(`DELETE FROM public.profiles WHERE id = $1`, [profileId]);
      }
    } catch (err: unknown) {
      console.error("Error deleting profile from Neon:", (err as Error).message);
      errors.push(`Neon: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  if (status.cockroach) {
    let client = null;
    try {
      client = await getCockroachClient();
      if (client) {
        await client.query(`DELETE FROM public.profiles WHERE id = $1`, [profileId]);
      }
    } catch (err: unknown) {
      console.error("Error deleting profile from CockroachDB:", (err as Error).message);
      errors.push(`CockroachDB: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  return { success: errors.length === 0, errors };
}

export async function deleteUserCompletely(userId: string, supabaseAdmin: SupabaseClient) {
  const errors: string[] = [];

  try {
    // 0. Find an admin/owner to inherit team leadership to avoid NOT NULL violations
    let fallbackAdminId = null;
    if (supabaseAdmin) {
      const { data: admin } = await supabaseAdmin.from("profiles").select("id").in("role", ["admin", "owner"]).neq("id", userId).limit(1).maybeSingle();
      if (admin) fallbackAdminId = admin.id;
    }

    // 1. Supabase cascade
    if (supabaseAdmin) {
      // Reassign references to preserve teams
      if (fallbackAdminId) {
        await supabaseAdmin.from("teams").update({ lead_id: fallbackAdminId }).eq("lead_id", userId);
        await supabaseAdmin.from("teams").update({ assistant_lead_id: fallbackAdminId }).eq("assistant_lead_id", userId);
      }
      
      // Delete task/event records to satisfy the "all related records" constraint
      await supabaseAdmin.from("tasks").delete().or(`assignee_id.eq.${userId},creator_id.eq.${userId}`);
      await supabaseAdmin.from("events").delete().eq("created_by", userId).then(null, ()=>null);
      await supabaseAdmin.from("challenges").delete().eq("created_by", userId).then(null, ()=>null);
      await supabaseAdmin.from("meetings").delete().eq("created_by", userId).then(null, ()=>null);
      
      // Delete economy and progress records
      await supabaseAdmin.from("course_ratings").delete().eq("user_id", userId);
      await supabaseAdmin.from("course_progress").delete().eq("user_id", userId);
      await supabaseAdmin.from("course_purchases").delete().eq("user_id", userId);
      await supabaseAdmin.from("coins_ledger").delete().eq("user_id", userId);
      await supabaseAdmin.from("marketplace_items").delete().eq("creator_id", userId);
      
      // Profiles and Auth user will be deleted by the calling route
      const { error: profileErr } = await supabaseAdmin.from("profiles").delete().eq("id", userId);
      if (profileErr) errors.push(`Supabase profile delete error: ${profileErr.message}`);
      
      const { error: authErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (authErr) errors.push(`Supabase auth delete error: ${authErr.message}`);
    }

    // 2. Neon cascade
    const status = getDbConfigStatus();
    if (status.neon) {
      let client = null;
      try {
        client = await getNeonClient();
        if (client) {
          if (fallbackAdminId) {
            await client.query("UPDATE public.teams SET lead_id = $1 WHERE lead_id = $2", [fallbackAdminId, userId]).catch(()=>null);
            await client.query("UPDATE public.teams SET assistant_lead_id = $1 WHERE assistant_lead_id = $2", [fallbackAdminId, userId]).catch(()=>null);
          }
          
          await client.query("DELETE FROM public.tasks WHERE assignee_id = $1 OR creator_id = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.events WHERE created_by = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.challenges WHERE created_by = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.meetings WHERE created_by = $1", [userId]).catch(()=>null);
          
          await client.query("DELETE FROM public.coins_ledger WHERE user_id = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.course_ratings WHERE user_id = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.course_progress WHERE user_id = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.course_purchases WHERE user_id = $1", [userId]).catch(()=>null);
          
          await client.query("DELETE FROM public.profiles WHERE id = $1", [userId]);
        }
      } catch (err: unknown) {
        errors.push(`Neon user delete error: ${(err as Error).message}`);
      } finally {
        if (client) {
          try { await client.end(); } catch {}
        }
      }
    }

    // 3. CockroachDB cascade
    if (status.cockroach) {
      let client = null;
      try {
        client = await getCockroachClient();
        if (client) {
          if (fallbackAdminId) {
            await client.query("UPDATE public.teams SET lead_id = $1 WHERE lead_id = $2", [fallbackAdminId, userId]).catch(()=>null);
            await client.query("UPDATE public.teams SET assistant_lead_id = $1 WHERE assistant_lead_id = $2", [fallbackAdminId, userId]).catch(()=>null);
          }

          await client.query("DELETE FROM public.tasks WHERE assignee_id = $1 OR creator_id = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.events WHERE created_by = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.challenges WHERE created_by = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.meetings WHERE created_by = $1", [userId]).catch(()=>null);
          
          await client.query("DELETE FROM public.coins_ledger WHERE user_id = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.course_ratings WHERE user_id = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.course_progress WHERE user_id = $1", [userId]).catch(()=>null);
          await client.query("DELETE FROM public.course_purchases WHERE user_id = $1", [userId]).catch(()=>null);
          
          await client.query("DELETE FROM public.profiles WHERE id = $1", [userId]);
        }
      } catch (err: unknown) {
        errors.push(`CockroachDB user delete error: ${(err as Error).message}`);
      } finally {
        if (client) {
          try { await client.end(); } catch {}
        }
      }
    }

  } catch (err: unknown) {
    errors.push(`Fatal sync error: ${(err as Error).message}`);
  }

  return { success: errors.length === 0, errors };
}

export async function getDbsStatusReport() {
  const status = getDbConfigStatus();
  const report = {
    supabase: { connected: false, profilesCount: 0, error: null as string | null },
    neon: { connected: false, profilesCount: 0, tasksCount: 0, error: null as string | null },
    cockroach: { connected: false, profilesCount: 0, ledgerCount: 0, notificationsCount: 0, error: null as string | null },
  };

  // 1. Supabase Check
  if (status.supabase && supabaseUrl && supabaseServiceKey) {
    try {
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
      const { count, error } = await supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact", head: true });

      if (error) {
        report.supabase.error = (error as Error).message;
      } else {
        report.supabase.connected = true;
        report.supabase.profilesCount = count || 0;
      }
    } catch (err: unknown) {
      report.supabase.error = (err as Error).message;
    }
  } else {
    report.supabase.error = "Supabase URL or Service Role key is missing";
  }

  // 2. Neon Check
  if (status.neon && Client) {
    let client = null;
    try {
      client = await getNeonClient();
      if (client) {
        report.neon.connected = true;
        const pRes = await client.query("SELECT COUNT(*) FROM public.profiles");
        report.neon.profilesCount = parseInt(pRes.rows[0].count, 10);
        
        const tRes = await client.query("SELECT COUNT(*) FROM public.tasks");
        report.neon.tasksCount = parseInt(tRes.rows[0].count, 10);
      }
    } catch (err: unknown) {
      report.neon.error = (err as Error).message;
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  } else {
    report.neon.error = Client ? "Neon connection URL missing" : "TCP connections not supported in this runtime (Edge/Cloudflare Workers)";
  }

  // 3. CockroachDB Check
  if (status.cockroach && Client) {
    let client = null;
    try {
      client = await getCockroachClient();
      if (client) {
        report.cockroach.connected = true;
        
        const pRes = await client.query("SELECT COUNT(*) FROM public.profiles");
        report.cockroach.profilesCount = parseInt(pRes.rows[0].count, 10);
        
        const lRes = await client.query("SELECT COUNT(*) FROM public.coins_ledger");
        report.cockroach.ledgerCount = parseInt(lRes.rows[0].count, 10);

        const nRes = await client.query("SELECT COUNT(*) FROM public.notifications");
        report.cockroach.notificationsCount = parseInt(nRes.rows[0].count, 10);
      }
    } catch (err: unknown) {
      report.cockroach.error = (err as Error).message;
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  } else {
    report.cockroach.error = Client ? "CockroachDB connection URL missing" : "TCP connections not supported in this runtime (Edge/Cloudflare Workers)";
  }

  return report;
}



export async function syncAllProfilesFromSupabase() {
  await ensureNodeModules();
  if (!supabaseUrl || !supabaseServiceKey) {
    return { success: false, error: "Supabase not configured" };
  }

  if (!Client) {
    return { success: false, error: "TCP database operations are not supported in this runtime (Edge/Cloudflare Workers)." };
  }

  try {
    // 1. Sync all teams first to satisfy foreign keys
    await syncTeamsToOtherDbs();

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const { data: profiles, error } = await supabaseAdmin
      .from("profiles")
      .select("id, email, full_name, role, team_id, secondary_teams, xp, frozen, suspended_until, badges, internal_notes, coins_balance, approved");

    if (error) {
      return { success: false, error: (error as Error).message };
    }

    if (!profiles || profiles.length === 0) {
      return { success: true, count: 0 };
    }

    let neonSynced = 0;
    let cockroachSynced = 0;

    if (neonUrl) {
      let client = null;
      try {
        client = await getNeonClient();
        if (client) {
          try {
            await client.query(`ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS secondary_teams text[] DEFAULT '{}'`);
          } catch {}
          for (const p of profiles) {
            await client.query(
              `INSERT INTO public.profiles (id, email, full_name, role, team_id, secondary_teams, xp, frozen, suspended_until, badges, internal_notes, coins_balance, approved) 
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) 
               ON CONFLICT (id) DO UPDATE 
               SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, role = EXCLUDED.role, team_id = EXCLUDED.team_id,
                   secondary_teams = EXCLUDED.secondary_teams, xp = EXCLUDED.xp, frozen = EXCLUDED.frozen, suspended_until = EXCLUDED.suspended_until, 
                   badges = EXCLUDED.badges, internal_notes = EXCLUDED.internal_notes,
                   coins_balance = EXCLUDED.coins_balance, approved = EXCLUDED.approved`,
              [
                p.id,
                p.email,
                p.full_name || "Unknown",
                p.role || "member",
                p.team_id,
                p.secondary_teams || [],
                p.xp || 0,
                !!p.frozen,
                p.suspended_until ? new Date(p.suspended_until as any).toISOString() : null,
                p.badges || [],
                p.internal_notes || "",
                p.coins_balance || 0,
                !!p.approved
              ]
            );
            neonSynced++;
          }
        }
      } catch (err: unknown) {
        console.error("Neon profiles batch sync error:", (err as Error).message);
      } finally {
        if (client) {
          try {
            await client.end();
          } catch {}
        }
      }
    }

    if (cockroachUrl) {
      let client = null;
      try {
        client = await getCockroachClient();
        if (client) {
          try {
            await client.query(`ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS secondary_teams text[] DEFAULT '{}'`);
          } catch {}
          for (const p of profiles) {
            await client.query(
              `INSERT INTO public.profiles (id, email, full_name, role, team_id, secondary_teams, xp, frozen, suspended_until, badges, internal_notes, coins_balance, approved) 
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) 
               ON CONFLICT (id) DO UPDATE 
               SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, role = EXCLUDED.role, team_id = EXCLUDED.team_id,
                   secondary_teams = EXCLUDED.secondary_teams, xp = EXCLUDED.xp, frozen = EXCLUDED.frozen, suspended_until = EXCLUDED.suspended_until, 
                   badges = EXCLUDED.badges, internal_notes = EXCLUDED.internal_notes,
                   coins_balance = EXCLUDED.coins_balance, approved = EXCLUDED.approved`,
              [
                p.id,
                p.email,
                p.full_name || "Unknown",
                p.role || "member",
                p.team_id,
                p.secondary_teams || [],
                p.xp || 0,
                !!p.frozen,
                p.suspended_until ? new Date(p.suspended_until as any).toISOString() : null,
                p.badges || [],
                p.internal_notes || "",
                p.coins_balance || 0,
                !!p.approved
              ]
            );
            cockroachSynced++;
          }
        }
      } catch (err: unknown) {
        console.error("CockroachDB profiles batch sync error:", (err as Error).message);
      } finally {
        if (client) {
          try {
            await client.end();
          } catch {}
        }
      }
    }

    return {
      success: true,
      count: profiles.length,
      neonSynced,
      cockroachSynced,
    };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

function cleanSQL(rawSql: string): string {
  let sql = rawSql;
  sql = sql.replace(/--.*$/gm, "");
  sql = sql.replace(/\/\*[\s\S]*?\*\//g, "");
  sql = sql.replace(/CREATE EXTENSION IF NOT EXISTS "uuid-ossp";/gi, "");
  sql = sql.replace(/uuid_generate_v4\(\)/gi, "gen_random_uuid()");
  sql = sql.replace(/lead_id\s+uuid\s+NOT\s+NULL\s+REFERENCES\s+public\.profiles\(id\)\s+ON\s+DELETE\s+RESTRICT/gi, "lead_id uuid NOT NULL");
  sql = sql.replace(/REFERENCES\s+auth\.users\(id\)\s+ON\s+DELETE\s+CASCADE/gi, "");
  sql = sql.replace(/REFERENCES\s+auth\.users\(id\)/gi, "");
  sql = sql.replace(/\buuid\b/gi, "text");
  sql = sql.replace(/CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION[\s\S]*?\$\$;/gi, "");
  sql = sql.replace(/CREATE\s+TRIGGER[\s\S]*?;/gi, "");
  sql = sql.replace(/ALTER TABLE [\w.]+ ENABLE ROW LEVEL SECURITY;/gi, "");
  sql = sql.replace(/CREATE POLICY [\s\S]*?;/gi, "");
  sql = sql.replace(/ALTER PUBLICATION [\s\S]*?;/gi, "");
  sql = sql.replace(/CREATE OR REPLACE FUNCTION current_user_role\(\)[\s\S]*?AS \$\$[\s\S]*?\$\$;/gi, "");
  sql = sql.replace(/CREATE OR REPLACE FUNCTION current_user_team_id\(\)[\s\S]*?AS \$\$[\s\S]*?\$\$;/gi, "");
  sql = sql.replace(/CREATE OR REPLACE FUNCTION is_team_member\([\s\S]*?AS \$\$[\s\S]*?\$\$;/gi, "");
  sql = sql.replace(/CREATE OR REPLACE FUNCTION is_admin\(\)[\s\S]*?AS \$\$[\s\S]*?\$\$;/gi, "");
  sql = sql.replace(/DO\s+\$\$[\s\S]*?\$\$;/gi, "");
  sql = sql.replace(/ALTER TABLE (?:public\.)?teams\s+ADD CONSTRAINT fk_teams_lead_id[\s\S]*?;/gi, "");
  return sql;
}

export async function resetNeonAndCockroachSchemas() {
  await ensureNodeModules();
  if (process.env.NODE_ENV === "production") {
    return { success: false, errors: ["Schema reset is disabled in production"] };
  }
  if (!Client || !fs || !path) {
    return { success: false, error: "Database table resets are not supported in this runtime (Edge/Cloudflare Workers)." };
  }

  const errors: string[] = [];
  const schemaPath = path.join(process.cwd(), "supabase", "schema.sql");

  if (!fs.existsSync(schemaPath)) {
    return { success: false, error: "schema.sql file not found" };
  }

  const rawSql = fs.readFileSync(schemaPath, "utf8");
  const cleanedSql = cleanSQL(rawSql);
  const statements = cleanedSql
    .split(";")
    .map((s: string) => s.trim())
    .filter((s: string) => s.length > 0);

  const tableMatches = [...rawSql.matchAll(/CREATE\s+TABLE\s+([\w.]+)/gi)];
  const tablesToDrop = tableMatches.map((m: unknown) => (m as RegExpMatchArray)[1]);

  if (neonUrl) {
    let client = null;
    try {
      client = await getNeonClient();
      if (client) {
        for (const table of tablesToDrop) {
          await client.query(`DROP TABLE IF EXISTS ${table} CASCADE;`);
        }
        for (const stmt of statements) {
          await client.query(stmt);
        }
      }
    } catch (err: unknown) {
      console.error("Error resetting Neon schema:", (err as Error).message);
      errors.push(`Neon: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  if (cockroachUrl) {
    let client = null;
    try {
      client = await getCockroachClient();
      if (client) {
        for (const table of tablesToDrop) {
          await client.query(`DROP TABLE IF EXISTS ${table} CASCADE;`);
        }
        for (const stmt of statements) {
          await client.query(stmt);
        }
      }
    } catch (err: unknown) {
      console.error("Error resetting CockroachDB schema:", (err as Error).message);
      errors.push(`CockroachDB: ${(err as Error).message}`);
    } finally {
      if (client) {
        try {
          await client.end();
        } catch {}
      }
    }
  }

  if (errors.length === 0) {
    await syncAllProfilesFromSupabase();
  }

  return { success: errors.length === 0, errors };
}

/**
 * Synchronize a single task record across Neon and CockroachDB with retry strategy (Issue 5 & 12).
 */
export async function syncSingleTaskToOtherDbs(task: any) {
  await ensureNodeModules();
  const status = getDbConfigStatus();
  const errors: string[] = [];

  const querySql = `INSERT INTO public.tasks (
    id, team_id, title, description, category, priority, status, assignee_id,
    creator_id, due_date, xp_reward, coins_reward, requirements, deliverables,
    attachments, review_notes, created_at, updated_at
  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
  ON CONFLICT (id) DO UPDATE SET
    team_id = EXCLUDED.team_id, title = EXCLUDED.title, description = EXCLUDED.description,
    category = EXCLUDED.category, priority = EXCLUDED.priority, status = EXCLUDED.status,
    assignee_id = EXCLUDED.assignee_id, creator_id = EXCLUDED.creator_id, due_date = EXCLUDED.due_date,
    xp_reward = EXCLUDED.xp_reward, coins_reward = EXCLUDED.coins_reward,
    requirements = EXCLUDED.requirements, deliverables = EXCLUDED.deliverables,
    attachments = EXCLUDED.attachments, review_notes = EXCLUDED.review_notes,
    updated_at = EXCLUDED.updated_at`;
  
  const params = [
    task.id, task.team_id, task.title, task.description || "", task.category || "development",
    task.priority || "medium", task.status || "open", task.assignee_id || null,
    task.creator_id || null, task.due_date ? new Date(task.due_date as any).toISOString() : null,
    task.xp_reward || 0, task.coins_reward || 0, task.requirements || [],
    task.deliverables || [], task.attachments || [], task.review_notes || "",
    task.created_at ? new Date(task.created_at as string).toISOString() : new Date().toISOString(),
    task.updated_at ? new Date(task.updated_at as any).toISOString() : new Date().toISOString()
  ];

  if (status.neon) {
    let client: any = null;
    try {
      client = await getNeonClient();
      if (client) {
        await retrySync(() => client.query(querySql, params));
      }
    } catch (err: unknown) {
      console.error("Error syncing task to Neon:", (err as Error).message);
      errors.push(`Neon: ${(err as Error).message}`);
    } finally {
      if (client) try { await client.end(); } catch {}
    }
  }

  if (status.cockroach) {
    let client: any = null;
    try {
      client = await getCockroachClient();
      if (client) {
        await retrySync(() => client.query(querySql, params));
      }
    } catch (err: unknown) {
      console.error("Error syncing task to CockroachDB:", (err as Error).message);
      errors.push(`CockroachDB: ${(err as Error).message}`);
    } finally {
      if (client) try { await client.end(); } catch {}
    }
  }

  return { success: errors.length === 0, errors };
}

export async function deleteCourseCompletely(courseId: string, supabaseAdmin: SupabaseClient) {
  const errors: string[] = [];
  const cleaned: Record<string, number> = {};

  try {
    // 1. Supabase cascade deletions
    if (supabaseAdmin) {
      await supabaseAdmin.from("course_ratings").delete().eq("course_id", courseId);
      await supabaseAdmin.from("course_analytics").delete().eq("course_id", courseId);
      await supabaseAdmin.from("course_purchases").delete().eq("course_id", courseId);
      await supabaseAdmin.from("course_progress").delete().eq("course_id", courseId);
      await supabaseAdmin.from("marketplace_items").update({ course_id: null }).eq("course_id", courseId);
      await supabaseAdmin.from("coins_ledger").delete().eq("source_id", courseId);
      await supabaseAdmin.from("notifications").delete().like("link", `%${courseId}%`);
      
      const { error: supErr } = await supabaseAdmin.from("courses").delete().eq("id", courseId);
      if (supErr) errors.push(`Supabase delete course error: ${supErr.message}`);
    }

    // 2. CockroachDB cascade deletions
    const status = getDbConfigStatus();
    if (status.cockroach) {
      let client = null;
      try {
        client = await getCockroachClient();
        if (client) {
          await client.query("DELETE FROM public.lessons WHERE course_id = $1", [courseId]);
          await client.query("DELETE FROM public.course_progress WHERE course_id = $1", [courseId]);
          await client.query("DELETE FROM public.course_purchases WHERE course_id = $1", [courseId]);
          await client.query("DELETE FROM public.course_ratings WHERE course_id = $1", [courseId]);
          await client.query("DELETE FROM public.course_analytics WHERE course_id = $1", [courseId]);
          await client.query("DELETE FROM public.coins_ledger WHERE source_id = $1", [courseId]);
          
          const crRes = await client.query("DELETE FROM public.courses WHERE id = $1", [courseId]);
          cleaned.cockroach_courses = crRes.rowCount ?? 0;
        }
      } catch (err: unknown) {
        errors.push(`CockroachDB: ${(err as Error).message}`);
      } finally {
        if (client) {
          try { await client.end(); } catch {}
        }
      }
    }
    
    // 3. Neon cascade deletions (just in case courses are duplicated there)
    if (status.neon) {
      let client = null;
      try {
        client = await getNeonClient();
        if (client) {
          await client.query("DELETE FROM public.lessons WHERE course_id = $1", [courseId]).catch(() => {});
          await client.query("DELETE FROM public.course_progress WHERE course_id = $1", [courseId]).catch(() => {});
          await client.query("DELETE FROM public.course_purchases WHERE course_id = $1", [courseId]).catch(() => {});
          await client.query("DELETE FROM public.course_ratings WHERE course_id = $1", [courseId]).catch(() => {});
          await client.query("DELETE FROM public.course_analytics WHERE course_id = $1", [courseId]).catch(() => {});
          await client.query("DELETE FROM public.coins_ledger WHERE source_id = $1", [courseId]).catch(() => {});
          await client.query("DELETE FROM public.courses WHERE id = $1", [courseId]).catch(() => {});
        }
      } catch (err: unknown) {
        // Ignore Neon errors as courses mainly live in Cockroach
      } finally {
        if (client) {
          try { await client.end(); } catch {}
        }
      }
    }

  } catch (e: unknown) {
    errors.push(`Fatal sync error: ${(e as Error).message}`);
  }

  return { success: errors.length === 0, errors, cleaned };
}
