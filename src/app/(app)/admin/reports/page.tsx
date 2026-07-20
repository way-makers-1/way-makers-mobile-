"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/components/providers/AuthProvider";

interface Report {
  user_id: string;
  course_id: string;
  report_submitted_at: string;
  report_content: string;
  ai_feedback_draft: string;
  report_approved: boolean;
  courses: {
    id: string;
    title: string;
  };
  profiles: {
    id: string;
    full_name: string;
    email: string;
  };
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approving, setApproving] = useState<string | null>(null);
  const [editingFeedback, setEditingFeedback] = useState<{ [key: string]: string }>({});

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reports");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load reports");
      setReports(data.data.reports || []);
      
      // Initialize feedback editing state with AI drafts
      const initialFeedback: { [key: string]: string } = {};
      (data.data.reports || []).forEach((r: Report) => {
        initialFeedback[`${r.user_id}-${r.course_id}`] = r.ai_feedback_draft || "";
      });
      setEditingFeedback(initialFeedback);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleApprove = async (report: Report) => {
    const key = `${report.user_id}-${report.course_id}`;
    const feedback = editingFeedback[key] || "Great job!";
    
    setApproving(key);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: report.user_id,
          courseId: report.course_id,
          adminFeedback: feedback,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to approve report");

      // Remove from list after approval
      setReports(prev => prev.filter(r => !(r.user_id === report.user_id && r.course_id === report.course_id)));
    } catch (err: unknown) {
      alert("Error approving report: " + (err as Error).message);
    } finally {
      setApproving(null);
    }
  };

  if (loading) return <div className="p-8 text-center text-ink-muted animate-pulse">Loading pending reports...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold font-display text-ink mb-2">
            Course Completion Reports
          </h1>
          <p className="text-ink-muted">
            Review and approve student reports. Courses are only marked as "Completed" after you approve them.
          </p>
        </div>
        <Badge tone="info">{reports.length} Pending</Badge>
      </div>

      {reports.length === 0 ? (
        <Card className="p-12 text-center text-ink-muted border-dashed border-2">
          🎉 No pending reports! All caught up.
        </Card>
      ) : (
        <div className="grid gap-6">
          {reports.map((report) => {
            const key = `${report.user_id}-${report.course_id}`;
            return (
              <Card key={key} className="overflow-hidden border border-surface-border">
                <CardHeader 
                  title={`Report from: ${report.profiles?.full_name || report.profiles?.email || 'Unknown User'}`}
                  description={`Course: ${report.courses?.title || 'Unknown Course'} | Submitted: ${new Date(report.report_submitted_at).toLocaleString()}`}
                />
                <CardBody className="space-y-4">
                  <div>
                    <h4 className="font-bold text-sm mb-1 text-ink-muted">Student's Report:</h4>
                    <div className="p-4 bg-surface-subtle border border-surface-border rounded-lg text-sm whitespace-pre-wrap leading-relaxed">
                      {report.report_content}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm mb-1 text-brand">AI Evaluated Feedback Draft:</h4>
                    <p className="text-xs text-ink-muted mb-2">Edit this feedback before sending it to the student.</p>
                    <Textarea 
                      label="Admin Feedback"
                      value={editingFeedback[key]}
                      onChange={(e) => setEditingFeedback({...editingFeedback, [key]: e.target.value})}
                      className="min-h-[150px] text-sm font-medium"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button 
                      onClick={() => handleApprove(report)}
                      disabled={approving === key}
                      variant="primary"
                    >
                      {approving === key ? "Approving & Finalizing..." : "Approve & Complete Course"}
                    </Button>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
