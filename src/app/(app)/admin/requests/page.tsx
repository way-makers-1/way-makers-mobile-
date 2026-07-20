"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { sound } from "@/lib/utils/sound";
import { useAuth } from "@/components/providers/AuthProvider";
import { useRouter } from "next/navigation";

interface PendingRequest {
  id: string;
  email: string;
  full_name: string;
  team_id: string | null;
  skills: string[] | null;
  university: string | null;
  academic_year: string | null;
  created_at: string;
  role: string;
}

export default function AdminRequestsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [requests, setRequests] = useState<PendingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [selectedRequest, setSelectedRequest] = useState<PendingRequest | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [assignRole, setAssignRole] = useState("member");
  const [assignTeam, setAssignTeam] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (user && user.role !== "admin" && user.role !== "owner" && user.role !== "super_admin") {
      router.push("/");
      return;
    }
    fetchRequests();
  }, [user, router]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/requests");
      const data = await res.json();
      if (res.ok && data.success) {
        setRequests(data.requests || []);
      } else {
        setError(data.error || "Failed to fetch requests.");
      }
    } catch (err) {
      setError("Network error fetching requests.");
    } finally {
      setLoading(false);
    }
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !actionType) return;
    
    setProcessing(true);
    try {
      const payload = {
        userId: selectedRequest.id,
        action: actionType,
        role: assignRole,
        teamId: assignTeam || null,
        internalNotes: internalNotes,
        rejectionReason: actionType === "reject" ? rejectionReason : null,
      };

      const res = await fetch("/api/admin/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        sound.playSuccess();
        setRequests(requests.filter(r => r.id !== selectedRequest.id));
        setSelectedRequest(null);
      } else {
        sound.playError();
        alert(data.error || "Action failed.");
      }
    } catch (err) {
      sound.playError();
      alert("Network error.");
    } finally {
      setProcessing(false);
    }
  };

  const openModal = (req: PendingRequest, type: "approve" | "reject") => {
    setSelectedRequest(req);
    setActionType(type);
    setAssignRole(req.role || "member");
    setAssignTeam(req.team_id || "");
    setInternalNotes("");
    setRejectionReason("Your application was declined because it did not meet our criteria.");
  };

  if (loading) {
    return <div className="p-8 text-ink-subtle">Loading pending requests...</div>;
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-3xl font-black text-ink">Pending Approvals</h1>
          <p className="text-ink-subtle mt-1">Review and manage new user registrations.</p>
        </div>
        <div className="flex gap-4 items-center">
          <Button variant="outline" onClick={fetchRequests}>Refresh</Button>
        </div>
      </div>

      {error && (
        <div className="p-4 mb-6 bg-danger/10 border border-danger/30 text-danger rounded-xl">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-surface-border rounded-2xl bg-surface-subtle/50">
          <div className="text-4xl mb-4">🎉</div>
          <h3 className="text-lg font-bold text-ink">All caught up!</h3>
          <p className="text-ink-subtle">There are no pending registration requests.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {requests.map(req => (
            <div key={req.id} className="bg-surface border border-surface-border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg text-ink truncate" title={req.full_name}>{req.full_name}</h3>
                  <p className="text-xs text-ink-subtle">{req.email}</p>
                </div>
                <span className="text-xs font-black px-2.5 py-1 bg-warning/20 text-warning rounded-lg uppercase tracking-wide">
                  Pending
                </span>
              </div>
              
              <div className="space-y-3 mb-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-subtle font-medium">Applied Team:</span>
                  <span className="text-ink font-semibold truncate max-w-[120px]">{req.team_id || "None"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-subtle font-medium">Date:</span>
                  <span className="text-ink font-semibold">{new Date(req.created_at).toLocaleDateString()}</span>
                </div>
                {req.university && (
                  <div className="flex justify-between">
                    <span className="text-ink-subtle font-medium">University:</span>
                    <span className="text-ink font-semibold truncate max-w-[120px]">{req.university}</span>
                  </div>
                )}
                {req.skills && req.skills.length > 0 && (
                  <div className="pt-2 border-t border-surface-border">
                    <span className="text-xs text-ink-subtle font-medium block mb-1">Skills:</span>
                    <div className="flex flex-wrap gap-1">
                      {req.skills.slice(0, 3).map(skill => (
                        <span key={skill} className="px-2 py-0.5 bg-brand/10 text-brand text-[10px] font-bold rounded-md uppercase">
                          {skill}
                        </span>
                      ))}
                      {req.skills.length > 3 && (
                        <span className="px-2 py-0.5 bg-surface-border text-ink-subtle text-[10px] font-bold rounded-md">
                          +{req.skills.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 text-danger border-danger/30 hover:bg-danger/10" onClick={() => openModal(req, "reject")}>
                  Reject
                </Button>
                <Button variant="primary" className="flex-1" onClick={() => openModal(req, "approve")}>
                  Review & Approve
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Action Modal */}
      {selectedRequest && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-surface rounded-3xl p-8 max-w-md w-full shadow-2xl border border-surface-border">
            <h2 className="text-2xl font-black mb-1">
              {actionType === "approve" ? "Approve User" : "Reject Request"}
            </h2>
            <p className="text-sm text-ink-subtle mb-6">
              For: <span className="font-bold text-ink">{selectedRequest.full_name}</span> ({selectedRequest.email})
            </p>

            <form onSubmit={handleActionSubmit} className="space-y-4">
              {actionType === "approve" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">Assign Role</label>
                    <select
                      value={assignRole}
                      onChange={(e) => setAssignRole(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-surface-border bg-surface-subtle text-sm"
                    >
                      <option value="member">Member</option>
                      <option value="team_lead">Team Lead</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">Assign Team ID (Optional)</label>
                    <Input
                      label="Assign Team ID (Optional)"
                      type="text"
                      placeholder="Team ID (uuid)"
                      value={assignTeam}
                      onChange={(e) => setAssignTeam(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">Internal Admin Notes</label>
                    <textarea
                      placeholder="Notes only visible to admins..."
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      className="w-full h-24 p-3 rounded-xl border border-surface-border bg-surface-subtle text-sm resize-none"
                    />
                  </div>
                </>
              )}

              {actionType === "reject" && (
                <div>
                  <label className="block text-xs font-bold text-ink mb-1.5">Reason for Rejection</label>
                  <textarea
                    required
                    placeholder="E.g., Your profile does not match our criteria at this time."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full h-24 p-3 rounded-xl border border-surface-border bg-surface-subtle text-sm resize-none"
                  />
                  <p className="text-[10px] text-ink-subtle mt-1">This reason may be visible to the user.</p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-surface-border mt-6">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setSelectedRequest(null)} disabled={processing}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className={`flex-1 ${actionType === "approve" ? "bg-success hover:bg-emerald-600 text-white" : "bg-danger hover:bg-red-600 text-white"}`} 
                  loading={processing}
                >
                  {actionType === "approve" ? "Confirm Approval" : "Confirm Rejection"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
