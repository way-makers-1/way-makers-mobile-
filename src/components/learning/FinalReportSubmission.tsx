import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { useStore } from "@/components/providers/StoreProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { CourseProgress } from "@/lib/types";

export function FinalReportSubmission({ 
  courseId, 
  progress 
}: { 
  courseId: string; 
  progress: CourseProgress | undefined 
}) {
  const [reportContent, setReportContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { refreshStore } = useStore();

  const handleSubmit = async () => {
    if (reportContent.trim().length < 50) {
      setError("Please write a comprehensive report (at least 50 characters).");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/learning/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, reportContent })
      });
      
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit report");
      }
      
      await refreshStore();
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (progress?.report_approved) {
    return (
      <div className="mt-4 p-4 border border-emerald-500/30 bg-emerald-500/10 rounded-xl space-y-2">
        <h4 className="font-bold text-emerald-600 dark:text-emerald-400">Pathway Completed! 🎉</h4>
        <p className="text-sm text-ink-muted">Your report has been reviewed and approved by the admin.</p>
        {progress.admin_feedback && (
          <div className="mt-2 p-3 bg-surface border border-surface-border rounded-lg text-sm italic">
            <span className="font-semibold block mb-1">Admin Feedback:</span>
            "{progress.admin_feedback}"
          </div>
        )}
      </div>
    );
  }

  if (progress?.report_submitted) {
    return (
      <div className="mt-4 p-4 border border-amber-500/30 bg-amber-500/10 rounded-xl space-y-2">
        <h4 className="font-bold text-amber-600 dark:text-amber-400">Report Submitted</h4>
        <p className="text-sm text-ink-muted">
          Your final report is currently pending AI evaluation and Admin review. 
          You will receive your completion certificate and rewards once approved.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3 p-4 border border-brand/30 bg-brand/5 rounded-xl">
      <h4 className="font-bold text-brand text-sm">Final Step: Course Completion Report</h4>
      <p className="text-xs text-ink-muted leading-relaxed">
        To complete this course and earn your rewards, please write a comprehensive report about what you learned.
        Our AI will evaluate this alongside your course notes to provide personalized feedback!
      </p>
      <Textarea
        label="Your Report"
        value={reportContent}
        onChange={(e) => setReportContent(e.target.value)}
        placeholder="I learned that..."
        className="min-h-[100px] text-sm"
        disabled={isSubmitting}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      <Button 
        onClick={handleSubmit} 
        disabled={isSubmitting} 
        variant="primary" 
        size="sm" 
        className="w-full"
      >
        {isSubmitting ? "Submitting & Evaluating..." : "Submit Report"}
      </Button>
    </div>
  );
}
