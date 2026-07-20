import { Course } from "@/lib/types";

interface AIReviewResult {
  score: number;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  safety_review: string[];
  recommendation: "Approve" | "Needs Revision" | "Reject";
}

export async function reviewCourseWithAI(courseData: Partial<Course>): Promise<AIReviewResult> {
  const groqApiKey = process.env.GROQ_API_KEY || "process.env.GROQ_API_KEY || "***"";

  if (!groqApiKey) {
    console.warn("GROQ_API_KEY is not set. Using fallback mock review.");
    return generateFallbackReview(courseData);
  }

  const prompt = `
You are an expert educational reviewer and platform moderator. Please review the following proposed course submission for quality, safety, and educational value.

Course Title: "${courseData.title}"
Course Description: "${courseData.description}"
Category: ${courseData.category}
Target Audience: ${courseData.target_audience?.join(", ") || "General"}
Difficulty: ${courseData.skill_level || courseData.difficulty || "Beginner"}
Duration: ${courseData.estimated_duration || (courseData.total_hours + " hours")}
Learning Outcomes: ${courseData.learning_outcomes?.join(", ") || "None"}

Evaluate the submission based on these STRICT criteria:
1. Title & Description Quality: Must be highly professional, grammatically correct, and free of clickbait/marketing fluff. The description must provide a clear syllabus overview.
2. Educational Value: Learning outcomes must be highly actionable, specific, and measurable. Vague outcomes should result in a lower score.
3. Content Safety & Integrity: Strictly flag any spam, scam, get-rich-quick schemes, or misleading promises. Reject immediately if found.
4. Completeness: Ensure all metadata (duration, audience, difficulty) logically aligns with the syllabus and description.

Scoring Rubric:
- 90-100: Exceptional quality, ready to publish.
- 75-89: Good, but needs minor improvements (Needs Revision).
- Below 75: Poor quality, vague, or violating guidelines (Reject).

Respond STRICTLY in the following JSON format. Do not add any conversational text before or after the JSON.
{
  "score": <0-100 integer>,
  "strengths": ["string"],
  "weaknesses": ["string"],
  "improvements": ["string"],
  "safety_review": ["string array of safety issues found, or 'Clean'"],
  "recommendation": "Approve" | "Needs Revision" | "Reject"
}
`;

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${groqApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant", // Use a fast robust model
        messages: [{ role: "system", content: "You must return a valid JSON object." }, { role: "user", content: prompt }],
        temperature: 0.2,
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    const parsed = JSON.parse(content) as AIReviewResult;
    
    return {
      score: parsed.score || 0,
      strengths: parsed.strengths || [],
      weaknesses: parsed.weaknesses || [],
      improvements: parsed.improvements || [],
      safety_review: parsed.safety_review || ["Clean"],
      recommendation: parsed.recommendation || "Needs Revision",
    };

  } catch (error) {
    console.error("Failed to evaluate course with AI:", error);
    return generateFallbackReview(courseData);
  }
}

function generateFallbackReview(courseData: Partial<Course>): AIReviewResult {
  return {
    score: 75,
    strengths: ["Clear title", "Defined category"],
    weaknesses: ["Description is brief"],
    improvements: ["Add more detailed learning outcomes"],
    safety_review: ["Clean (Fallback)"],
    recommendation: "Needs Revision"
  };
}
