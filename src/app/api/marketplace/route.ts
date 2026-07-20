import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getVerifiedRole } from "@/lib/auth-utils";
import { getCockroachClient, deleteCourseCompletely } from "@/lib/db-sync";
import { createClient } from "@supabase/supabase-js";
import { reviewCourseWithAI } from "@/lib/services/ai-reviewer";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function withoutDerivedCourseFields(courseData: any) {
  const { direct_link, ...rest } = courseData || {};
  return {
    ...rest,
    ...(direct_link !== undefined ? { direct_link } : {}),
  };
}



export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;
  const role = await getVerifiedRole(supabase, user.id);
  const isAdmin = role === "admin" || role === "owner" || role === "super_admin";

  try {
    // Query courses
    let query = supabase.from("courses").select(`
      *,
      course_purchases(count),
      course_ratings(*),
      course_analytics(*),
      creator:profiles(
        id,
        full_name,
        team_id,
        team:teams!team_id(
          id,
          name
        )
      )
    `);

    // Non-admins can only see approved courses, or their own courses.
    // They also cannot see courses scheduled for the future.
    if (!isAdmin) {
      const now = new Date().toISOString();
      query = query.or(`and(status.eq.approved,published_at.lte.${now}),creator_id.eq.${userId}`);
    }

    const { data: courses, error } = await query;
    if (error) throw error;

    // Fetch user purchases and team ID
    const { data: purchases, error: purchaseErr } = await supabase
      .from("course_purchases")
      .select("course_id")
      .eq("user_id", userId);

    if (purchaseErr) throw purchaseErr;

    const { data: profile } = await supabase
      .from("profiles")
      .select("team_id")
      .eq("id", userId)
      .single();
    const userTeamId = profile?.team_id;

    const purchasedIds = new Set(purchases?.map((p) => p.course_id));

    const mapped = courses?.map((c: any) => {
      const ratings = c.course_ratings || [];
      const avgRating = ratings.length > 0 
        ? ratings.reduce((acc: number, cur: any) => acc + cur.rating, 0) / ratings.length 
        : 0;
      
      return {
        ...c,
        is_purchased: purchasedIds.has(c.id) || c.creator_id === userId,
        average_rating: avgRating,
        purchases_count: c.course_purchases?.[0]?.count || 0,
        views_count: c.course_analytics?.[0]?.views_count || 0,
        downloads_count: c.course_analytics?.[0]?.downloads_count || 0,
      };
    }).filter((c: any) => {
      if (isAdmin || c.creator_id === userId) return true;
      if (!c.target_audience || c.target_audience.length === 0 || c.target_audience.includes("all")) return true;
      if (userTeamId && c.target_audience.includes(userTeamId)) return true;
      return false;
    });

    return NextResponse.json({ courses: mapped });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to load courses" }, { status: 500 });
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

  const courseData = await request.json();
  const userId = user.id;
  const role = await getVerifiedRole(supabase, user.id);
  const isAdmin = role === "admin" || role === "owner" || role === "super_admin";

  const cleanCourseData = withoutDerivedCourseFields(courseData);
  if (!isAdmin) {
    delete cleanCourseData.published_at;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseAdmin = supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey)
    : null;

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase admin not configured" }, { status: 500 });
  }

  try {
    // Fetch user profile and team name to automatically populate instructor fields (database columns are NOT NULL)
    const { data: profile } = await supabase
      .from("profiles")
      .select(`
        full_name,
        team:teams!team_id(
          name
        )
      `)
      .eq("id", userId)
      .single();

    const instructor_name = profile?.full_name || user.email || "Member";
    const instructor_team = (profile?.team as any)?.name || "Way Makers";

    let ai_score = null;
    let ai_feedback = null;

    if (!isAdmin) {
      const reviewResult = await reviewCourseWithAI(cleanCourseData);
      ai_score = reviewResult.score;
      ai_feedback = reviewResult;
    }

    const { data, error } = await supabaseAdmin
      .from("courses")
      .insert({
        id: generateUUID(),
        ...cleanCourseData,
        creator_id: userId,
        instructor_name,
        instructor_team,
        status: isAdmin ? "approved" : "pending_review",
        ai_score,
        ai_feedback,
        submission_date: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    // Initialize course analytics
    await supabase.from("course_analytics").insert({ course_id: data.id });

    return NextResponse.json({ course: data });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to publish course" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { courseId, updates } = await request.json();
  const userId = user.id;
  const role = await getVerifiedRole(supabase, user.id);
  const isAdmin = role === "admin" || role === "owner" || role === "super_admin";

  const cleanUpdates = withoutDerivedCourseFields(updates);
  if (!isAdmin) {
    delete cleanUpdates.published_at;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseAdmin = supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey)
    : null;

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase admin not configured" }, { status: 500 });
  }

  try {
    // Load existing course to verify ownership or admin role
    const { data: course, error: loadErr } = await supabase
      .from("courses")
      .select("creator_id")
      .eq("id", courseId)
      .single();

    if (loadErr || !course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    if (course.creator_id !== userId && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Guard status modification: non-admins cannot approve/feature/reject
    if (cleanUpdates.status || cleanUpdates.is_featured !== undefined) {
      if (!isAdmin) {
        return NextResponse.json({ error: "Forbidden: Admin approval required" }, { status: 403 });
      }
    }

    const { data: updatedCourse, error } = await supabaseAdmin
      .from("courses")
      .update(cleanUpdates)
      .eq("id", courseId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ course: updatedCourse });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message || "Failed to update course" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");
  const userId = user.id;
  const role = await getVerifiedRole(supabase, user.id);
  const isAdmin = role === "admin" || role === "owner" || role === "super_admin";

  if (!courseId) {
    return NextResponse.json({ error: "Missing courseId" }, { status: 400 });
  }

  try {
    // 1. Verify course exists and check ownership / admin permissions
    const { data: course, error: loadErr } = await supabase
      .from("courses")
      .select("creator_id, title")
      .eq("id", courseId)
      .single();

    if (loadErr || !course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    if (course.creator_id !== userId && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseAdmin =
      supabaseUrl && supabaseServiceKey
        ? createClient(supabaseUrl, supabaseServiceKey)
        : null;

    const { success, errors, cleaned } = await deleteCourseCompletely(courseId, supabaseAdmin as any);
    
    if (!success) {
      console.error("[course-delete] deletion errors:", errors);
      return NextResponse.json({ error: errors.join(", ") }, { status: 500 });
    }



    return NextResponse.json({
      success: true,
      courseId,
      cleaned,
    });
  } catch (err: unknown) {
    console.error("[course-delete] Fatal error:", err);
    return NextResponse.json({ error: (err as Error).message || "Failed to delete course" }, { status: 500 });
  }
}
