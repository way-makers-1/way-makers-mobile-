import { AppError } from "@/lib/utils/error-handler";
import { getNeonClient, getCockroachClient, syncProfileToOtherDbs } from "@/lib/db-sync";

export interface AwardOptions {
  userId: string;
  coinsAmount?: unknown;
  xpAmount?: unknown;
  sourceType: string;
  sourceId: string;
  note?: string;
  supabaseAdmin?: any;
}

export interface AwardResult {
  success: boolean;
  coinsAwarded: number;
  xpAwarded: number;
  message?: string;
  duplicate?: boolean;
}

/**
 * Validates reward amount against negative numbers, non-numeric types, non-integers,
 * and configurable overflow bounds (Issue 11: Reward Validation).
 */
export function validateRewardAmount(
  amount: unknown,
  maxLimit = 50000,
  fieldName = "Reward amount"
): number {
  if (amount === undefined || amount === null || amount === "") {
    return 0;
  }

  const num = typeof amount === "number" ? amount : Number(amount);

  if (isNaN(num) || !isFinite(num)) {
    throw new AppError(`${fieldName} must be a valid finite number`, 400);
  }

  if (!Number.isInteger(num)) {
    throw new AppError(`${fieldName} must be an integer`, 400);
  }

  if (num < 0) {
    throw new AppError(`${fieldName} cannot be negative`, 400);
  }

  if (num > maxLimit) {
    throw new AppError(`${fieldName} exceeds maximum allowable limit of ${maxLimit}`, 400);
  }

  return num;
}

/**
 * Centralized Reward Service (Issue 7 & 11).
 * Single authoritative source for awarding Coins and XP, writing to ledgers,
 * enforcing idempotency, and synchronizing user balance state.
 */
export class RewardService {
  /**
   * Award Coins and/or XP to a user with idempotency check against sourceType + sourceId.
   */
  static async awardRewards(options: AwardOptions): Promise<AwardResult> {
    const { userId, sourceType, sourceId, note = "Achievement Reward", supabaseAdmin } = options;

    if (!userId || !sourceType || !sourceId) {
      throw new AppError("Missing required parameters for reward processing: userId, sourceType, sourceId", 400);
    }

    const coinsReward = validateRewardAmount(options.coinsAmount, 50000, "Coins reward");
    const xpReward = validateRewardAmount(options.xpAmount, 100000, "XP reward");

    if (coinsReward === 0 && xpReward === 0) {
      return { success: true, coinsAwarded: 0, xpAwarded: 0, message: "No rewards to award" };
    }

    // 1. Check Idempotency in Supabase or Neon to prevent double payouts
    if (supabaseAdmin) {
      if (coinsReward > 0) {
        const { data: dupCoins } = await supabaseAdmin
          .from("coins_ledger")
          .select("id")
          .eq("user_id", userId)
          .eq("source_type", sourceType)
          .eq("source_id", sourceId)
          .maybeSingle();
        if (dupCoins) {
          return { success: true, coinsAwarded: 0, xpAwarded: 0, message: "Reward already awarded", duplicate: true };
        }
      }
      if (xpReward > 0) {
        const { data: dupXp } = await supabaseAdmin
          .from("xp_ledger")
          .select("id")
          .eq("user_id", userId)
          .eq("source_type", sourceType)
          .eq("source_id", sourceId)
          .maybeSingle();
        if (dupXp) {
          return { success: true, coinsAwarded: 0, xpAwarded: 0, message: "Reward already awarded", duplicate: true };
        }
      }
    } else {
      // Check idempotency in Neon when Supabase is unavailable
      const neonClient = await getNeonClient();
      if (neonClient) {
        try {
          if (coinsReward > 0) {
            const dup = await neonClient.query(
              "SELECT id FROM public.coins_ledger WHERE user_id = $1 AND source_type = $2 AND source_id = $3 LIMIT 1",
              [userId, sourceType, sourceId]
            );
            if (dup.rows.length > 0) {
              return { success: true, coinsAwarded: 0, xpAwarded: 0, message: "Reward already awarded", duplicate: true };
            }
          }
          if (xpReward > 0) {
            const dup = await neonClient.query(
              "SELECT id FROM public.xp_ledger WHERE user_id = $1 AND source_type = $2 AND source_id = $3 LIMIT 1",
              [userId, sourceType, sourceId]
            );
            if (dup.rows.length > 0) {
              return { success: true, coinsAwarded: 0, xpAwarded: 0, message: "Reward already awarded", duplicate: true };
            }
          }
        } finally {
          try { await neonClient.end(); } catch {}
        }
      }
    }

    // 2. Execute authoritative reward RPC or database updates
    let updatedProfile: any | null = null;

    if (supabaseAdmin) {
      if (coinsReward > 0) {
        await supabaseAdmin.rpc("award_coins", {
          p_user_id: userId,
          p_amount: coinsReward,
          p_source_type: sourceType,
          p_source_id: sourceId,
          p_note: note,
        });
      }
      if (xpReward > 0) {
        await supabaseAdmin.rpc("award_xp", {
          p_user_id: userId,
          p_amount: xpReward,
          p_source_type: sourceType,
          p_source_id: sourceId,
          p_note: note,
        });
      }

      const { data } = await supabaseAdmin
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (data) {
        updatedProfile = data;
        await syncProfileToOtherDbs(updatedProfile);
      }
    }

    // 3. Ensure secondary ledgers (Neon & CockroachDB) are synchronized cleanly
    const coinLedgerId = `coin-${sourceType}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const xpLedgerId = `xp-${sourceType}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const neonClient = await getNeonClient();
    if (neonClient) {
      try {
        if (coinsReward > 0) {
          await neonClient.query(
            `INSERT INTO public.coins_ledger (id, user_id, amount, source_type, source_id, note, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, NOW()) ON CONFLICT DO NOTHING`,
            [coinLedgerId, userId, coinsReward, sourceType, sourceId, note]
          );
        }
        if (xpReward > 0) {
          await neonClient.query(
            `INSERT INTO public.xp_ledger (id, user_id, amount, source_type, source_id, note, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, NOW()) ON CONFLICT DO NOTHING`,
            [xpLedgerId, userId, xpReward, sourceType, sourceId, note]
          );
        }
        if (!supabaseAdmin && !updatedProfile) {
          // If no Supabase, directly update balance in Neon
          if (coinsReward > 0) {
            await neonClient.query("UPDATE public.profiles SET coins_balance = COALESCE(coins_balance, 0) + $1 WHERE id = $2", [coinsReward, userId]);
          }
          if (xpReward > 0) {
            await neonClient.query("UPDATE public.profiles SET xp = COALESCE(xp, 0) + $1 WHERE id = $2", [xpReward, userId]);
          }
        }
      } catch (err: unknown) {
        console.error("Error syncing reward ledgers to Neon:", (err as any).message);
      } finally {
        try { await neonClient.end(); } catch {}
      }
    }

    const crClient = await getCockroachClient();
    if (crClient) {
      try {
        if (coinsReward > 0) {
          await crClient.query(
            `INSERT INTO public.coins_ledger (id, user_id, amount, source_type, source_id, note, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, NOW()) ON CONFLICT DO NOTHING`,
            [coinLedgerId, userId, coinsReward, sourceType, sourceId, note]
          );
        }
        if (xpReward > 0) {
          await crClient.query(
            `INSERT INTO public.xp_ledger (id, user_id, amount, source_type, source_id, note, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, NOW()) ON CONFLICT DO NOTHING`,
            [xpLedgerId, userId, xpReward, sourceType, sourceId, note]
          );
        }
      } catch (err: unknown) {
        console.error("Error syncing reward ledgers to CockroachDB:", (err as any).message);
      } finally {
        try { await crClient.end(); } catch {}
      }
    }

    return {
      success: true,
      coinsAwarded: coinsReward,
      xpAwarded: xpReward,
      message: "Rewards processed successfully",
    };
  }

  /**
   * Safely deduct coins from user balance for store purchases or adjustments.
   */
  static async deductCoins(options: { userId: string; amount: number; sourceType: string; sourceId: string; note?: string; supabaseAdmin?: any }): Promise<boolean> {
    const { userId, amount, sourceType, sourceId, note = "Balance Deduction", supabaseAdmin } = options;
    if (!userId || amount <= 0 || !sourceType) {
      throw new AppError("Invalid deduction parameters: userId, positive amount, and sourceType are required", 400);
    }

    if (supabaseAdmin) {
      const { data: profile, error } = await supabaseAdmin
        .from("profiles")
        .select("coins_balance")
        .eq("id", userId)
        .maybeSingle();

      if (error || !profile) {
        throw new AppError("Target user profile not found", 404);
      }

      const currentBalance = Number(profile.coins_balance) || 0;
      if (currentBalance < amount) {
        throw new AppError("Insufficient coins balance for this transaction", 400);
      }

      const newBalance = currentBalance - amount;
      const { error: updateErr } = await supabaseAdmin
        .from("profiles")
        .update({ coins_balance: newBalance })
        .eq("id", userId);

      if (updateErr) {
        throw new AppError(`Failed to update balance: ${updateErr.message}`, 500, false);
      }

      const ledgerId = `coin-deduct-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      await supabaseAdmin.from("coins_ledger").insert({
        id: ledgerId,
        user_id: userId,
        amount: -amount,
        source_type: sourceType,
        source_id: sourceId,
        note,
      });

      const { data: updatedProfile } = await supabaseAdmin
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (updatedProfile) {
        await syncProfileToOtherDbs(updatedProfile);
      }
    } else {
      // Direct deduction in Neon if Supabase is unavailable
      const neonClient = await getNeonClient();
      if (neonClient) {
        try {
          const res = await neonClient.query(
            "UPDATE public.profiles SET coins_balance = coins_balance - $1 WHERE id = $2 AND coins_balance >= $1 RETURNING coins_balance",
            [amount, userId]
          );
          if (res.rows.length === 0) {
            throw new AppError("Insufficient coins balance or user not found", 400);
          }
        } finally {
          try { await neonClient.end(); } catch {}
        }
      }
    }

    return true;
  }
}
