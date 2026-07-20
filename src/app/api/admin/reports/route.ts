import { NextRequest } from "next/server";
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

    // Verify admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && profile?.role !== "owner" && profile?.role !== "super_admin") {
      throw new AppError("Forbidden: Admin access required", 403);
    }

    // Fetch pending reports
    const { data: reports, error: reportsError } = await supabase
      .from("course_progress")
      .select(`
        user_id,
        course_id,
        report_submitted_at,
        report_content,
        ai_feedback_draft,
        report_approved,
        courses ( id, title, reward_coins, reward_xp ),
        profiles ( id, full_name, email )
      `)
      .eq("report_submitted", true)
      .order("report_submitted_at", { ascending: false });

    if (reportsError) throw reportsError;

    return apiResponse({ reports: reports || [] });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to fetch reports");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      throw new AppError("Supabase database not configured", 500, false);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new AppError("Unauthorized access", 401);
    }

    // Verify admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && profile?.role !== "owner" && profile?.role !== "super_admin") {
      throw new AppError("Forbidden: Admin access required", 403);
    }

    const body = await request.json();
    const { userId, courseId, adminFeedback } = body;

    if (!userId || !courseId || !adminFeedback) {
      throw new AppError("Missing required fields", 400);
    }

    // Update progress
    const { error: updateError } = await supabase
      .from("course_progress")
      .update({
        admin_feedback: adminFeedback,
        report_approved: true,
        completed: true,
        completed_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .eq("report_submitted", true);

    if (updateError) throw updateError;

    // Award Rewards
    const { data: course } = await supabase
      .from("courses")
      .select("title, reward_coins, reward_xp")
      .eq("id", courseId)
      .single();

    if (course) {
      await RewardService.awardRewards({
        userId: userId,
        coinsAmount: course.reward_coins || 100,
        xpAmount: course.reward_xp || 150,
        sourceType: "lesson_completed",
        sourceId: courseId,
        note: `Completed course: ${course.title || "Course"}`,
        supabaseAdmin: supabase,
      });
    }

    return apiResponse({ success: true, message: "Report approved and course completed." });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to approve report");
  }
}
