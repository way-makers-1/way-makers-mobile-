import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { verifyAdmin, getVerifiedRole } from "@/lib/auth-utils";
import { handleApiError } from "@/lib/utils/error-handler";
import { createClient } from "@supabase/supabase-js";
export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = (supabaseUrl && supabaseServiceKey)
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

let pgClientModule: any = null;

async function getCockroachClient() {
  const connectionString = process.env.COCKROACH_DATABASE_URL;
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
    console.warn("pg/CockroachDB client connection failed or not supported in this runtime:", e);
    return null;
  }
}

// 1. POST: Perform Owner-only balance adjustment
export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized || !auth.user) {
    return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: 401 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase admin client not configured" }, { status: 500 });
  }

  // Strict Permission Enforcements: Only the platform Owner can perform balance adjustments.
  const email = auth.user.email?.toLowerCase();
  const ownerEmail = process.env.OWNER_EMAIL?.toLowerCase();

  // Fetch caller profile from database to get live role (source of truth).
  // SECURITY: never fall back to `user.user_metadata.role` here — it is
  // client-writable and must not be trusted for authorization.
  const { data: callerProfile } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .single();

  const role = callerProfile?.role || "member";
  const isOwner = (Boolean(ownerEmail) && email === ownerEmail) || role === "owner";

  if (!isOwner) {
    return NextResponse.json({ error: "Forbidden: Owner-only action" }, { status: 403 });
  }

  const body = await request.json();
  const { userId, actionType, amount, reason } = body;

  if (!userId || !actionType) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // 1. Get current balance from profiles (use supabaseAdmin to bypass RLS and get actual database state)
  const { data: profile, error: selectErr } = await supabaseAdmin
    .from("profiles")
    .select("coins_balance, full_name, email")
    .eq("id", userId)
    .single();

  if (selectErr || !profile) {
    return NextResponse.json({ error: "Target member profile not found" }, { status: 404 });
  }

  const currentBalance = profile.coins_balance || 0;
  let finalAmount = 0;
  let newBalance = 0;

  if (actionType === "add") {
    const adjAmount = parseInt(amount, 10);
    if (isNaN(adjAmount) || adjAmount <= 0) {
      return NextResponse.json({ error: "Amount to add must be a positive number" }, { status: 400 });
    }
    finalAmount = adjAmount;
    newBalance = currentBalance + finalAmount;
  } else if (actionType === "deduct") {
    const adjAmount = parseInt(amount, 10);
    if (isNaN(adjAmount) || adjAmount <= 0) {
      return NextResponse.json({ error: "Amount to deduct must be a positive number" }, { status: 400 });
    }
    finalAmount = -adjAmount;
    newBalance = currentBalance + finalAmount;
  } else if (actionType === "set") {
    const targetBalance = parseInt(amount, 10);
    if (isNaN(targetBalance) || targetBalance < 0) {
      return NextResponse.json({ error: "Exact balance must be a non-negative number" }, { status: 400 });
    }
    newBalance = targetBalance;
    finalAmount = newBalance - currentBalance;
  } else {
    return NextResponse.json({ error: "Invalid action type" }, { status: 400 });
  }

  // Validate resulting balance is non-negative
  if (newBalance < 0) {
    return NextResponse.json({ error: "Resulting balance cannot be negative" }, { status: 400 });
  }

  // Construct structured audit note
  const auditNoteObj = {
    previous_balance: currentBalance,
    new_balance: newBalance,
    amount: finalAmount,
    reason: reason || "No reason provided",
    performed_by: auth.user.email,
  };
  const auditNoteStr = JSON.stringify(auditNoteObj);
  const ledgerId = `coin-${Date.now()}`;

  let client = null;
  try {
    client = await getCockroachClient();
    if (client) {
      // Begin Transaction
      await client.query("BEGIN");

      // Insert ledger entry
      const insertQuery = `
        INSERT INTO public.coins_ledger (id, user_id, amount, source_type, source_id, note, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        RETURNING *
      `;
      const ledgerResult = await client.query(insertQuery, [
        ledgerId,
        userId,
        finalAmount,
        "manual_admin",
        auth.user.id,
        auditNoteStr,
      ]);

      // Update Supabase profile balance (use supabaseAdmin to bypass RLS)
      const { error: updateErr } = await supabaseAdmin
        .from("profiles")
        .update({ coins_balance: newBalance })
        .eq("id", userId);

      if (updateErr) {
        await client.query("ROLLBACK");
        return handleApiError(updateErr, "Supabase profile balance update failed", 500);
      }

      // Also update CockroachDB profiles coins_balance to sync if it's there
      try {
        await client.query(
          "UPDATE public.profiles SET coins_balance = $1 WHERE id = $2",
          [newBalance, userId]
        );
      } catch (e: unknown) {
        console.warn("CockroachDB profile balance update failed:", (e as Error).message);
      }

      // Also update Neon profiles coins_balance to sync if it's there
      const neonUrl = process.env.NEON_DATABASE_URL;
      if (neonUrl) {
        let neonClient = null;
        try {
          if (!pgClientModule) {
            pgClientModule = await import('pg').then(m => m.default || m);
          }
          neonClient = new pgClientModule.Client({ connectionString: neonUrl, ssl: { rejectUnauthorized: true } });
          await neonClient.connect();
          await neonClient.query(
            "UPDATE public.profiles SET coins_balance = $1 WHERE id = $2",
            [newBalance, userId]
          );
        } catch (e: unknown) {
          console.warn("Neon profile balance update failed:", (e as Error).message);
        } finally {
          if (neonClient) await neonClient.end();
        }
      }

      // Commit Transaction
      await client.query("COMMIT");

      return NextResponse.json({
        success: true,
        entry: ledgerResult.rows[0],
        newBalance,
      });
    } else {
      // Fallback to Supabase: Update profiles and insert ledger (use supabaseAdmin to bypass RLS)
      const { error: updateErr } = await supabaseAdmin
        .from("profiles")
        .update({ coins_balance: newBalance })
        .eq("id", userId);

      if (updateErr) {
        return handleApiError(updateErr, "Supabase profile balance update failed", 500);
      }

      const { data: ledgerEntry, error: insertErr } = await supabaseAdmin
        .from("coins_ledger")
        .insert({
          id: ledgerId,
          user_id: userId,
          amount: finalAmount,
          source_type: "manual_admin",
          source_id: auth.user.id,
          note: auditNoteStr,
        })
        .select()
        .single();

      if (insertErr) {
        return handleApiError(insertErr, "Supabase ledger insert failed", 500);
      }

      return NextResponse.json({
        success: true,
        entry: ledgerEntry,
        newBalance,
      });
    }
  } catch (err: unknown) {
    if (client) await client.query("ROLLBACK");
    return NextResponse.json({ error: (err as Error).message || "Transaction failed" }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}

// 2. GET: Get manual adjustment history for all users (Audit log access)
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Authorization: Only administrative roles (Admin, Super Admin, Owner) can view audit logs.
  // SECURITY: role must come from the `profiles` table, never from
  // `user.user_metadata` — that field is client-writable and must not be
  // trusted for authorization.
  const email = user.email?.toLowerCase();
  const ownerEmail = process.env.OWNER_EMAIL?.toLowerCase();
  const role = await getVerifiedRole(supabase, user.id);
  const isAdminOrOwner =
    role === "admin" || role === "super_admin" || role === "owner" || (Boolean(ownerEmail) && email === ownerEmail);

  if (!isAdminOrOwner) {
    return NextResponse.json({ error: "Forbidden: Administrative access required" }, { status: 403 });
  }

  let client = null;
  try {
    client = await getCockroachClient();
    if (client) {
      // Fetch all manual adjustments with target user names and emails from CockroachDB
      const query = `
        SELECT 
          l.id,
          l.user_id,
          l.amount,
          l.source_type,
          l.source_id,
          l.note,
          l.created_at,
          p.full_name as member_name,
          p.email as member_email
        FROM public.coins_ledger l
        LEFT JOIN public.profiles p ON l.user_id = p.id
        WHERE l.source_type = 'manual_admin'
        ORDER BY l.created_at DESC
      `;
      const result = await client.query(query);
      return NextResponse.json({ auditLogs: result.rows });
    } else {
      // Fallback to Supabase coins_ledger
      const { data: auditLogs, error: auditErr } = await supabase
        .from("coins_ledger")
        .select(`
          id,
          user_id,
          amount,
          source_type,
          source_id,
          note,
          created_at,
          profiles (
            full_name,
            email
          )
        `)
        .eq("source_type", "manual_admin")
        .order("created_at", { ascending: false });

      if (auditErr) {
        return NextResponse.json({ error: auditErr.message }, { status: 500 });
      }

      const mappedLogs = (auditLogs || []).map((log: any) => ({
        id: log.id,
        user_id: log.user_id,
        amount: log.amount,
        source_type: log.source_type,
        source_id: log.source_id,
        note: log.note,
        created_at: log.created_at,
        member_name: log.profiles?.full_name || "Unknown User",
        member_email: log.profiles?.email || log.user_id,
      }));

      return NextResponse.json({ auditLogs: mappedLogs });
    }
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to fetch audit logs" }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}
