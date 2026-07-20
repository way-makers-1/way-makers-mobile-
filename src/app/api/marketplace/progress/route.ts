import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { handleApiError, AppError, apiResponse } from "@/lib/utils/error-handler";
import { RewardService } from "@/lib/services/reward-service";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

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

    const { data: progress, error } = await supabase
      .from("course_progress")
      .select("*")
      .eq("user_id", user.id);

    if (error) {
      throw error;
    }

    return apiResponse({ progress: progress || [] });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to fetch course progress");
  }
}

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

    const { courseId, lessonsCompleted } = body;
    if (!courseId) {
      throw new AppError("Course ID is required", 400);
    }

    const parsedLessons = Math.max(0, parseInt(lessonsCompleted, 10) || 0);

    // 1. Fetch course details to verify total_lessons and price (Issue 1 & 2)
    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("id, title, total_lessons, price, reward_coins, reward_xp")
      .eq("id", courseId)
      .maybeSingle();

    if (courseError || !course) {
      throw new AppError("Target course not found", 404);
    }

    // 2. Verify Course Ownership (Issue 2): If course is paid, check course_purchases
    const coursePrice = Number(course.price) || 0;
    if (coursePrice > 0) {
      const { data: purchase, error: purchaseError } = await supabase
        .from("course_purchases")
        .select("id, status")
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .maybeSingle();

      if (purchaseError || !purchase || (purchase.status && purchase.status !== "completed" && purchase.status !== "active")) {
        throw new AppError("Forbidden: You must purchase this course before updating progress", 403);
      }
    }

    // 3. Prevent Progress Forgery (Issue 1): Never trust client 'completed' flag
    const totalLessons = Math.max(1, Number(course.total_lessons) || 1);
    const validLessonsCompleted = Math.min(parsedLessons, totalLessons);
    const isCompleted = validLessonsCompleted >= totalLessons;

    // Check existing progress to prevent duplicate completion rewards
    const { data: prevProgress } = await supabase
      .from("course_progress")
      .select("completed, lessons_completed")
      .eq("user_id", user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    const alreadyCompleted = prevProgress?.completed || false;

    // 4. Perform upsert with server-calculated completed status
    // Note: completed is ALWAYS false here because the course is not actually completed until the admin approves the final report.
    const payload: any = {
      user_id: user.id,
      course_id: courseId,
      lessons_completed: validLessonsCompleted,
      // Do not set completed = true here anymore. It happens on admin approval.
      // We also don't touch report_submitted, etc., to avoid overwriting them.
      last_accessed_at: new Date().toISOString(),
    };

    const { data: progress, error: upsertError } = await supabase
      .from("course_progress")
      .upsert(payload, { onConflict: "user_id,course_id" })
      .select()
      .single();

    if (upsertError) {
      throw upsertError;
    }

    // 5. Reward Distribution has been MOVED to the Admin Report Approval workflow.
    // We no longer distribute rewards automatically upon finishing lessons.

    return apiResponse({ progress });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to update course progress");
  }
}
