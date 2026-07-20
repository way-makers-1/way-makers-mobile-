import { NextResponse, type NextRequest } from "next/server";
import { verifyAdmin } from "@/lib/auth-utils";
import { createClient } from "@supabase/supabase-js";
import { syncProfileToOtherDbs, getNeonClient, getCockroachClient } from "@/lib/db-sync";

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

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized || !auth.user) {
    return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: 401 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  // Strict Owner check:
  const email = auth.user.email?.toLowerCase();
  const ownerEmail = process.env.OWNER_EMAIL?.toLowerCase();

  // SECURITY: role must come from the `profiles` table, never from
  // `user.user_metadata` — that field is client-writable and must not be
  // trusted for authorization.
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

  try {
    const body = await request.json();
    const { userId, type, action, amount, reason } = body;

    if (!userId || !type || !action || amount === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const { data: profile, error: selectErr } = await supabaseAdmin
      .from("profiles")
      .select("coins_balance, xp, email, full_name")
      .eq("id", userId)
      .single();

    if (selectErr || !profile) {
      return NextResponse.json({ error: "Target profile not found" }, { status: 404 });
    }

    const valToChange = type === "coins" ? (profile.coins_balance || 0) : (profile.xp || 0);
    const parsedAmount = parseInt(amount, 10);
    if (isNaN(parsedAmount) || parsedAmount < 0) {
      return NextResponse.json({ error: "Amount must be a non-negative number" }, { status: 400 });
    }

    let finalDelta = 0;
    let newValue = 0;

    if (action === "add") {
      finalDelta = parsedAmount;
      newValue = valToChange + finalDelta;
    } else if (action === "deduct") {
      finalDelta = -parsedAmount;
      newValue = Math.max(0, valToChange + finalDelta);
    } else if (action === "set") {
      newValue = parsedAmount;
      finalDelta = newValue - valToChange;
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const auditNote = JSON.stringify({
      previous: valToChange,
      new: newValue,
      amount: finalDelta,
      reason: reason || "Manual adjustment",
      performed_by: auth.user.email,
    });

    let newBalanceVal = newValue;

    if (type === "coins") {
      // 1. Call award_coins in Supabase
      const { data: rpcRes, error: rpcErr } = await supabaseAdmin.rpc("award_coins", {
        p_user_id: userId,
        p_amount: finalDelta,
        p_source_type: "manual_admin",
        p_source_id: auth.user.id,
        p_note: auditNote,
      });

      if (rpcErr) throw rpcErr;
      newBalanceVal = rpcRes;
    } else {
      // 2. Call award_xp in Supabase
      const { data: rpcRes, error: rpcErr } = await supabaseAdmin.rpc("award_xp", {
        p_user_id: userId,
        p_amount: finalDelta,
        p_source_type: "manual_admin",
        p_source_id: auth.user.id,
        p_note: auditNote,
      });

      if (rpcErr) throw rpcErr;
      newBalanceVal = rpcRes;
    }

    // 3. Sync profile to secondary databases (Neon/CockroachDB profiles table)
    const updatedProfile = {
      ...profile,
      id: userId,
      coins_balance: type === "coins" ? newBalanceVal : (profile.coins_balance || 0),
      xp: type === "xp" ? newBalanceVal : (profile.xp || 0),
    };
    await syncProfileToOtherDbs(updatedProfile);

    // 4. Also insert matching ledger entry in CockroachDB & Neon to keep transaction ledgers in sync
    const ledgerId = `${type}-${Date.now()}`;
    const table = type === "coins" ? "coins_ledger" : "xp_ledger";

    // Write to CockroachDB ledger
    let crClient = null;
    try {
      crClient = await getCockroachClient();
      if (crClient) {
        await crClient.query(
          `INSERT INTO public.${table} (id, user_id, amount, source_type, source_id, note, created_at)
           VALUES ($1, $2, $3, 'manual_admin', $4, $5, NOW())`,
          [ledgerId, userId, finalDelta, auth.user.id, auditNote]
        );
      }
    } catch (e: unknown) {
      console.warn(`CockroachDB ${table} write warning:`, (e as Error).message);
    } finally {
      if (crClient) await crClient.end();
    }

    // Write to Neon ledger
    let neonClient = null;
    try {
      neonClient = await getNeonClient();
      if (neonClient) {
        await neonClient.query(
          `INSERT INTO public.${table} (id, user_id, amount, source_type, source_id, note, created_at)
           VALUES ($1, $2, $3, 'manual_admin', $4, $5, NOW())`,
          [ledgerId, userId, finalDelta, auth.user.id, auditNote]
        );
      }
    } catch (e: unknown) {
      console.warn(`Neon ${table} write warning:`, (e as Error).message);
    } finally {
      if (neonClient) await neonClient.end();
    }

    return NextResponse.json({
      success: true,
      newValue: newBalanceVal,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Operation failed" }, { status: 500 });
  }
}
