import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { handleApiError, AppError, apiResponse } from "@/lib/utils/error-handler";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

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

    const { courseId, reportContent } = body;
    if (!courseId || !reportContent || reportContent.trim().length < 50) {
      throw new AppError("Course ID and a comprehensive report (min 50 chars) are required", 400);
    }

    // 1. Verify course progress
    const { data: progress } = await supabase
      .from("course_progress")
      .select("lessons_completed, completed, report_submitted")
      .eq("user_id", user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    if (!progress) {
      throw new AppError("No progress found for this course", 404);
    }
    
    if (progress.report_submitted) {
      throw new AppError("Report already submitted for this course", 400);
    }

    // 2. Fetch course notes
    const { data: notes } = await supabase
      .from("course_notes")
      .select("title, content")
      .eq("user_id", user.id)
      .eq("course_id", courseId);

    const notesText = notes && notes.length > 0 
      ? notes.map(n => `Title: ${n.title}\nContent: ${n.content}`).join("\n\n")
      : "No notes taken during the course.";

    // 3. Evaluate with Groq AI
    const groqApiKey = process.env.GROQ_API_KEY || "process.env.GROQ_API_KEY || "***"";
    
    const prompt = `
You are an expert educational reviewer. A student has completed a course and submitted a final comprehensive report about what they learned.
You also have access to the notes they took during the course.

Student's Final Report:
"${reportContent}"

Student's Course Notes:
"${notesText}"

Task:
Evaluate the student's understanding based on their report and notes. Apply the following STRICT criteria:
1. Depth of Knowledge: The student must demonstrate a deep understanding of the core concepts, not just superficial repetition.
2. Originality & Synthesis: The report must show independent thought and synthesis of the material. Reject completely if it looks like generated filler or copy-pasted text.
3. Comprehensiveness: The report must cover the main objectives of the course adequately.
4. Application: Extra points if the student mentions how they plan to apply this knowledge practically.

Write a professional, encouraging, yet rigorous feedback report (in the same language the user wrote, preferably Arabic if they used Arabic).
This draft will be sent to the course Admin for final review.
Include:
1. Overall Assessment: A clear judgment of their effort and understanding.
2. Key Strengths: Specific strong points shown in their report/notes.
3. Critical Areas for Improvement: Point out gaps in their knowledge or superficial points.
4. Final Recommendation: End with a clear recommendation for the Admin: "Recommended for Approval" or "Recommended for Rejection (Needs rework)".

Keep it concise, professional, and directly addressed to the student (e.g., "Dear student, excellent work...").
    `;

    let aiFeedbackDraft = "AI Evaluation Failed. Please review the report manually.";
    try {
      const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${groqApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
        }),
      });

      if (groqRes.ok) {
        const groqData = await groqRes.json();
        aiFeedbackDraft = groqData.choices[0].message.content;
      } else {
        console.error("Groq API error:", await groqRes.text());
      }
    } catch (e) {
      console.error("Failed to contact Groq AI", e);
    }

    // 4. Update course_progress
    const { error: updateError } = await supabase
      .from("course_progress")
      .update({
        report_submitted: true,
        report_content: reportContent,
        report_submitted_at: new Date().toISOString(),
        ai_feedback_draft: aiFeedbackDraft,
      })
      .eq("user_id", user.id)
      .eq("course_id", courseId);

    if (updateError) {
      throw updateError;
    }

    return apiResponse({ success: true, message: "Report submitted successfully" });
  } catch (err: unknown) {
    return handleApiError(err, "Failed to submit course report");
  }
}
