import { NextResponse, type NextRequest } from "next/server";
import { verifyAdmin } from "@/lib/auth-utils";
import { createServerSupabase } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";
import { deleteCourseCompletely } from "@/lib/db-sync";
let pgClientModule: any = null;

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const cockroachUrl = process.env.COCKROACH_DATABASE_URL;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey)
    : null;

function generateUUID(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  try {
    const {
      title,
      description,
      category,
      difficulty,
      durationMinutes,
      thumbnailUrl,
      lessonsCount,
      isEnglish,
      visibilityScope,
      targetId,
      rewardCoins,
      rewardReliability,
      prerequisites,
    } = await request.json();

    if (!title || !description) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();

    if (cleanTitle.length > 200) {
      return NextResponse.json({ error: "Title is too long" }, { status: 400 });
    }
    if (cleanDesc.length > 2000) {
      return NextResponse.json({ error: "Description is too long" }, { status: 400 });
    }

    const courseData = {
      title: cleanTitle,
      description: cleanDesc,
      category: (category || "general").trim().slice(0, 50),
      difficulty: (difficulty || "beginner").trim().slice(0, 50),
      duration_minutes: Number(durationMinutes) || 0,
      thumbnail_url: thumbnailUrl ? String(thumbnailUrl).trim().slice(0, 500) : null,
      lessons_count: Number(lessonsCount) || 0,
      is_english: !!isEnglish,
      visibility_scope: String(visibilityScope || "all").trim().slice(0, 50),
      target_id: targetId ? String(targetId).trim().slice(0, 100) : null,
      reward_coins: Number(rewardCoins) || 0,
      reward_reliability: Number(rewardReliability) || 0,
      prerequisites: Array.isArray(prerequisites) ? prerequisites : [],
    };

    const newId = generateUUID();

    // Write ONLY to CockroachDB (Designated database for Learning)
    const errors: string[] = [];
    if (cockroachUrl) {
      let client = null;
      try {
        if (!pgClientModule) {
          pgClientModule = await import('pg').then(m => m.default || m);
        }
        client = new pgClientModule.Client({
          connectionString: cockroachUrl,
          ssl: { rejectUnauthorized: true },
        });
        await client.connect();

        // Self-healing: make sure columns exist
        await client.query(`
          ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS visibility_scope text NOT NULL DEFAULT 'all';
          ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS target_id text;
          ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS reward_coins integer NOT NULL DEFAULT 100;
          ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS reward_reliability integer NOT NULL DEFAULT 5;
          ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS prerequisites text[] NOT NULL DEFAULT '{}';
        `);

        await client.query(
          `INSERT INTO public.courses (id, title, description, category, difficulty, duration_minutes, thumbnail_url, lessons_count, is_english, visibility_scope, target_id, reward_coins, reward_reliability, prerequisites)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
          [
            newId,
            courseData.title,
            courseData.description,
            courseData.category,
            courseData.difficulty,
            courseData.duration_minutes,
            courseData.thumbnail_url,
            courseData.lessons_count,
            courseData.is_english,
            courseData.visibility_scope,
            courseData.target_id,
            courseData.reward_coins,
            courseData.reward_reliability,
            courseData.prerequisites,
          ]
        );
      } catch (err: unknown) {
        errors.push(`CockroachDB: ${(err as Error).message}`);
      } finally {
        if (client) {
          try {
            await client.end();
          } catch (e) {
            console.error("Error closing CockroachDB client in courses POST:", e);
          }
        }
      }
    }

    // Write to Supabase (so it is immediately visible in the marketplace via HTTP API)
    try {
      const supabase = await createServerSupabase();
      if (supabase && auth.user) {
        // Fetch user profile name and team name to satisfy database columns
        const { data: profile } = await supabase
          .from("profiles")
          .select(`
            full_name,
            team:teams!team_id(
              name
            )
          `)
          .eq("id", auth.user.id)
          .single();

        const instructor_name = profile?.full_name || auth.user.email || "Member";
        const instructor_team = (profile?.team as any)?.name || "Way Makers";

        const { error: supabaseErr } = await supabase
          .from("courses")
          .insert({
            id: newId,
            title: courseData.title,
            description: courseData.description,
            instructor_name,
            instructor_team,
            category: courseData.category,
            skill_level: courseData.difficulty,
            thumbnail_url: courseData.thumbnail_url,
            direct_link: "#",
            price_type: "coins",
            price_coins: courseData.reward_coins,
            status: "approved", // Admin-created courses are automatically approved
            creator_id: auth.user.id,
          });

        if (supabaseErr) {
          console.error("Supabase course insert error:", supabaseErr.message);
        } else {
          // Initialize course analytics
          await supabase.from("course_analytics").insert({ course_id: newId });
        }
      }
    } catch (supabaseErr: any) {
      console.error("Supabase connection/insert error in courses POST:", supabaseErr.message);
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: errors.join(", ") }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      id: newId,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing course ID" }, { status: 400 });
  }

  try {
    if (!supabaseAdmin) throw new Error("Supabase Admin not configured");
    const { success, errors, cleaned } = await deleteCourseCompletely(id, supabaseAdmin);
    if (!success) {
      return NextResponse.json({ error: errors.join(", ") }, { status: 500 });
    }
    return NextResponse.json({ success: true, cleaned });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

