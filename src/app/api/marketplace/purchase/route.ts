import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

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

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { courseId } = await request.json();
  const userId = user.id;

  if (!courseId) {
    return NextResponse.json({ error: "Missing courseId" }, { status: 400 });
  }

  try {
    // 1. Fetch course details
    const { data: course, error: loadErr } = await supabase
      .from("courses")
      .select("id, title, price_coins, price_type")
      .eq("id", courseId)
      .single();

    if (loadErr || !course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const price = course.price_type === "coins" ? course.price_coins || 0 : 0;

    // Check if user has already purchased the course to prevent duplicates
    const { data: existingPurchase } = await supabase
      .from("course_purchases")
      .select("id")
      .eq("course_id", courseId)
      .eq("user_id", userId)
      .maybeSingle();

    if (existingPurchase) {
      return NextResponse.json({ error: "Course already purchased" }, { status: 400 });
    }

    // Find course creator up front so we can credit them atomically in the
    // same RPC transaction as the buyer's deduction (see fix note on
    // purchase_course in supabase/migrations.sql).
    const { data: fullCourse } = await supabase
      .from("courses")
      .select("creator_id")
      .eq("id", courseId)
      .single();

    // 2. Call transactional purchase RPC function in Supabase. This now also
    // credits the creator atomically (row-locked in the same transaction as
    // the buyer's deduction) instead of doing a separate, race-prone
    // read-then-write from here.
    const { error: rpcErr } = await supabase.rpc("purchase_course", {
      p_course_id: courseId,
      p_user_id: userId,
      p_price: price,
      p_creator_id: fullCourse?.creator_id ?? null,
    });

    if (rpcErr) {
      return NextResponse.json({ error: rpcErr.message || "Failed to purchase course" }, { status: 400 });
    }

    // 3. Log coin ledger entry to CockroachDB if coins were spent
    if (price > 0) {
      const cockroach = await getCockroachClient();
      if (cockroach) {
        try {
          const query = `
            INSERT INTO public.coins_ledger (id, user_id, amount, source_type, source_id, note, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
          `;
          const ledgerId = `purchase-${Date.now()}`;
          await cockroach.query(query, [
            ledgerId,
            userId,
            -price, // Negative amount represents coin spend
            "marketplace_purchase",
            courseId,
            `Course Purchase: ${course.title}`,
          ]);

          if (fullCourse && fullCourse.creator_id) {
            const sellerLedgerId = `sale-${Date.now()}`;
            await cockroach.query(query, [
              sellerLedgerId,
              fullCourse.creator_id,
              price, // Positive amount represents coin credit
              "marketplace_purchase",
              courseId,
              `Course Sale: ${course.title}`,
            ]);
          }
        } catch (dbErr) {
          console.error("CockroachDB ledger logging failed:", dbErr);
        } finally {
          await cockroach.end();
        }
      } else {
        // Fallback: Write ledger entries directly to Supabase coins_ledger
        try {
          const ledgerId = `purchase-${Date.now()}`;
          await supabase
            .from("coins_ledger")
            .insert({
              id: ledgerId,
              user_id: userId,
              amount: -price,
              source_type: "marketplace_purchase",
              source_id: courseId,
              note: `Course Purchase: ${course.title}`,
            });

          if (fullCourse && fullCourse.creator_id) {
            const sellerLedgerId = `sale-${Date.now()}`;
            await supabase
              .from("coins_ledger")
              .insert({
                id: sellerLedgerId,
                user_id: fullCourse.creator_id,
                amount: price,
                source_type: "marketplace_purchase",
                source_id: courseId,
                note: `Course Sale: ${course.title}`,
              });
          }
        } catch (dbErr) {
          console.error("Supabase fallback ledger logging failed:", dbErr);
        }
      }
    }

    // Initialize course progress record in Supabase
    await supabase.from("course_progress").upsert({
      user_id: userId,
      course_id: courseId,
      lessons_completed: 0,
      completed: false,
      last_accessed_at: new Date().toISOString()
    }, { onConflict: "user_id,course_id" });

    return NextResponse.json({ success: true, price_paid: price });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Checkout failed" }, { status: 500 });
  }
}
