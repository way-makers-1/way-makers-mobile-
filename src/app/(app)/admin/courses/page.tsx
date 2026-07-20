"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Input";
import type { Course } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

export default function AdminCoursesReview() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    setLoading(true);
    try {
      // In a real implementation we would fetch ALL courses as admin, including pending
      const res = await fetch("/api/marketplace");
      if (res.ok) {
        const data = await res.json();
        // Filter locally for pending courses if the API returns all
        const pending = (data.courses || []).filter((c: Course) => c.status === "pending_review" || c.status === "in_review");
        setCourses(pending);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (status: "approved" | "rejected" | "draft") => {
    if (!selectedCourse) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/marketplace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: selectedCourse.id,
          updates: { status, admin_notes: adminNotes }
        })
      });
      if (!res.ok) throw new Error("Failed to update course");
      setSelectedCourse(null);
      setAdminNotes("");
      fetchCourses();
    } catch (err) {
      console.error(err);
      alert("Error updating course.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="p-10 text-center">Loading pending courses...</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-start">
        <div>
          <h2 className="text-2xl font-bold text-ink">Course Review Dashboard</h2>
          <p className="mt-1 text-ink-muted">Review, approve, or reject courses proposed by members.</p>
        </div>
      </div>

      <div className="grid gap-4">
        {courses.length === 0 ? (
          <div className="p-10 text-center border border-dashed rounded-xl border-surface-border text-ink-subtle">
            No courses pending review.
          </div>
        ) : (
          courses.map(course => (
            <Card key={course.id} className="border-brand/20">
              <CardBody className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-lg text-ink">{course.title}</h3>
                    <Badge tone={course.ai_score && course.ai_score > 80 ? "success" : "warning"}>
                      AI Score: {course.ai_score || "N/A"}
                    </Badge>
                  </div>
                  <p className="text-sm text-ink-muted line-clamp-2">{course.description}</p>
                  <p className="text-xs font-medium mt-2 text-ink">
                    Creator: {course.creator?.full_name || "Unknown"} | 
                    Submitted: {course.submission_date ? new Date(course.submission_date).toLocaleDateString() : "N/A"}
                  </p>
                </div>
                <Button onClick={() => setSelectedCourse(course)} variant="primary">
                  Review Submission
                </Button>
              </CardBody>
            </Card>
          ))
        )}
      </div>

      <Modal
        open={!!selectedCourse}
        onClose={() => setSelectedCourse(null)}
        title="Review Course Proposal"
      >
        {selectedCourse && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><strong>Title:</strong> {selectedCourse.title}</div>
              <div><strong>Category:</strong> {selectedCourse.category}</div>
              <div><strong>Difficulty:</strong> {selectedCourse.difficulty || selectedCourse.skill_level}</div>
              <div><strong>Price:</strong> {selectedCourse.price_coins} Coins</div>
            </div>
            
            <div className="bg-surface-subtle p-3 rounded-lg border border-surface-border">
              <h4 className="font-bold mb-2">AI Evaluation</h4>
              <p><strong>Recommendation:</strong> <Badge>{selectedCourse.ai_feedback?.recommendation || "N/A"}</Badge></p>
              
              <div className="mt-2 space-y-2 text-xs">
                <div><strong>Strengths:</strong>
                  <ul className="list-disc ms-4">
                    {selectedCourse.ai_feedback?.strengths?.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div><strong>Weaknesses:</strong>
                  <ul className="list-disc ms-4">
                    {selectedCourse.ai_feedback?.weaknesses?.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
                <div><strong>Safety Review:</strong>
                  <ul className="list-disc ms-4">
                    {selectedCourse.ai_feedback?.safety_review?.map((s, i) => <li key={i} className={s === 'Clean' ? 'text-success' : 'text-danger'}>{s}</li>)}
                  </ul>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">Admin Notes / Feedback</label>
              <Textarea 
                label="Admin Notes"
                value={adminNotes} 
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Explain why it's rejected or changes needed..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button disabled={actionLoading} onClick={() => handleAction("draft")} variant="outline">
                Request Changes
              </Button>
              <Button disabled={actionLoading} onClick={() => handleAction("rejected")} variant="danger">
                Reject
              </Button>
              <Button disabled={actionLoading} onClick={() => handleAction("approved")} variant="primary">
                Approve & Publish
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
