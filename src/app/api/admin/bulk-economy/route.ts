import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { target, amount, type, action, reason, adminId } = await request.json();

    if (!target || !amount || !type || !action || !adminId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
    }

    // Determine target users
    let query = supabaseAdmin.from("profiles").select("id, coins_balance, xp");
    if (target !== "ALL") {
      query = query.eq("team_id", target);
    }

    const { data: users, error: fetchError } = await query;

    if (fetchError) {
      console.error("Error fetching users:", fetchError);
      return NextResponse.json({ error: "Failed to fetch target users" }, { status: 500 });
    }

    if (!users || users.length === 0) {
      return NextResponse.json({ error: "No users found for this target" }, { status: 404 });
    }

    // Process updates
    const updates = [];
    const ledgers = [];
    
    for (const user of users) {
      let currentVal = type === "coins" ? (user.coins_balance || 0) : (user.xp || 0);
      let newVal = action === "add" ? currentVal + numAmount : Math.max(0, currentVal - numAmount);

      const updateData: any = { id: user.id };
      if (type === "coins") updateData.coins_balance = newVal;
      if (type === "xp") updateData.xp = newVal;
      
      updates.push(updateData);

      // Log transaction if it's coins
      if (type === "coins") {
        ledgers.push({
          user_id: user.id,
          amount: action === "add" ? numAmount : -numAmount,
          transaction_type: "adjustment",
          source_type: "admin",
          source_id: adminId,
          description: reason || `Bulk ${action} by Admin`,
          created_at: new Date().toISOString(),
        });
      }
    }

    // Upsert profiles
    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .upsert(updates, { onConflict: "id" });

    if (updateError) {
      console.error("Bulk update error:", updateError);
      return NextResponse.json({ error: "Failed to update profiles" }, { status: 500 });
    }

    // Insert ledgers if coins
    if (ledgers.length > 0) {
      const { error: ledgerError } = await supabaseAdmin
        .from("coins_ledger")
        .insert(ledgers);
        
      if (ledgerError) {
        console.error("Ledger insert error:", ledgerError);
        // We don't fail the whole request if ledger fails, but we log it.
      }
    }

    return NextResponse.json({ 
      success: true, 
      affectedCount: users.length,
      message: `Successfully updated ${users.length} members.`
    });

  } catch (error: unknown) {
    console.error("Bulk economy API error:", error);
    return NextResponse.json({ error: (error as Error).message || "Internal server error" }, { status: 500 });
  }
}
