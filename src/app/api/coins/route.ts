import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getVerifiedRole } from "@/lib/auth-utils";
import { handleApiError, AppError, apiResponse } from "@/lib/utils/error-handler";
import { RewardService } from "@/lib/services/reward-service";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// GET: Fetch coin ledger history for the user cleanly via Supabase
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      throw new AppError("Supabase database not configured", 500, false);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new AppError("Unauthorized access", 401);
    }

    const { data: ledger, error } = await supabase
      .from("coins_ledger")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return apiResponse({ ledger: ledger || [] });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to fetch coins ledger");
  }
}

// POST: Log a coin transaction (Award or deduct coins with strict authorization)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      throw new AppError("Supabase database not configured", 500, false);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new AppError("Unauthorized access", 401);
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      throw new AppError("Invalid JSON request body", 400);
    }

    const { userId, amount, sourceType, sourceId, note } = body;

    if (!userId || amount === undefined || !sourceType || !sourceId) {
      throw new AppError("Missing required fields: userId, amount, sourceType, and sourceId", 400);
    }

    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || !Number.isInteger(parsedAmount) || parsedAmount === 0) {
      throw new AppError("Amount must be a non-zero integer", 400);
    }

    const role = await getVerifiedRole(supabase, user.id);
    const isSelf = user.id === userId;
    const isAdmin = ["admin", "owner", "super_admin"].includes(role);

    // SECURITY: Only administrators can directly award positive coin balances.
    // Regular users cannot grant themselves coins via direct API requests.
    if (parsedAmount > 0 && !isAdmin) {
      throw new AppError("Forbidden: Only administrators can award positive coin balances directly", 403);
    }

    // For coin deductions/spending, the user can only affect their own balance (or admin)
    if (parsedAmount < 0 && !isSelf && !isAdmin) {
      throw new AppError("Forbidden: Cannot deduct coins from another user's balance", 403);
    }

    if (parsedAmount > 0) {
      const result = await RewardService.awardRewards({
        userId,
        coinsAmount: parsedAmount,
        xpAmount: 0,
        sourceType,
        sourceId,
        note: note || "Admin Reward",
        supabaseAdmin: supabase,
      });

      return apiResponse({ success: true, result });
    } else {
      const deductionAmount = Math.abs(parsedAmount);
      await RewardService.deductCoins({
        userId,
        amount: deductionAmount,
        sourceType,
        sourceId,
        note: note || "Balance Deduction",
        supabaseAdmin: supabase,
      });

      return apiResponse({ success: true, message: "Coins deducted successfully" });
    }
  } catch (err: unknown) {
    return handleApiError(err, "Failed to process coin transaction");
  }
}
