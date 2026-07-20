import { NextResponse, type NextRequest } from "next/server";
import { verifyAdmin } from "@/lib/auth-utils";
import { createClient } from "@supabase/supabase-js";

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

export async function GET(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: 401 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "Missing user ID parameter" }, { status: 400 });
    }

    // Fetch coins ledger history
    const { data: coinsLedger, error: coinsErr } = await supabaseAdmin
      .from("coins_ledger")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (coinsErr) throw coinsErr;

    // Fetch XP ledger history
    const { data: xpLedger, error: xpErr } = await supabaseAdmin
      .from("xp_ledger")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (xpErr) throw xpErr;

    return NextResponse.json({
      success: true,
      coinsLedger: coinsLedger || [],
      xpLedger: xpLedger || [],
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to fetch histories" }, { status: 500 });
  }
}
