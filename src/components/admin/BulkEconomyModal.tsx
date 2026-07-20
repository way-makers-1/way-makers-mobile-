"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Coins, Zap, Users, AlertTriangle } from "lucide-react";

type Team = { id: string; name: string };

interface BulkEconomyModalProps {
  isOpen: boolean;
  onClose: () => void;
  teams: Team[];
  onSuccess: () => void;
}

export function BulkEconomyModal({ isOpen, onClose, teams, onSuccess }: BulkEconomyModalProps) {
  const [target, setTarget] = useState<string>("ALL");
  const [type, setType] = useState<"coins" | "xp">("coins");
  const [action, setAction] = useState<"add" | "deduct">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setError("Please enter a valid positive amount.");
      return;
    }
    if (!reason.trim()) {
      setError("Please enter a reason for this bulk operation.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/bulk-economy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target,
          type,
          action,
          amount: Number(amount),
          reason,
          adminId: "admin-system" // Handled by API middleware usually, but passing a fallback
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message);
        onSuccess();
        onClose();
      } else {
        setError(data.error || "An error occurred.");
      }
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to process request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-surface border border-surface-border rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-surface-border flex justify-between items-center bg-surface-subtle">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-brand" />
            Bulk Economy Distribution
          </h2>
          <button onClick={onClose} className="text-ink-subtle hover:text-ink text-xl font-bold px-2">&times;</button>
        </div>

        <div className="p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-danger/10 border border-danger/20 text-danger text-sm rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </div>
          )}

          <form id="bulk-economy-form" onSubmit={handleSubmit} className="space-y-5">
            {/* Target */}
            <div>
              <label className="block text-xs font-bold text-ink-subtle uppercase mb-1">Target Audience</label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full rounded-md border border-surface-border bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="ALL">All Platform Members</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>Team: {t.name}</option>
                ))}
              </select>
            </div>

            {/* Type & Action */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-ink-subtle uppercase mb-1">Asset Type</label>
                <div className="flex bg-surface-subtle border border-surface-border rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setType("coins")}
                    className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-xs font-bold rounded-md transition-all ${type === "coins" ? "bg-surface shadow-sm text-warning" : "text-ink-subtle hover:text-ink"}`}
                  >
                    <Coins className="w-3.5 h-3.5" /> Coins
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("xp")}
                    className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-xs font-bold rounded-md transition-all ${type === "xp" ? "bg-surface shadow-sm text-info" : "text-ink-subtle hover:text-ink"}`}
                  >
                    <Zap className="w-3.5 h-3.5" /> XP
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-ink-subtle uppercase mb-1">Action</label>
                <div className="flex bg-surface-subtle border border-surface-border rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setAction("add")}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${action === "add" ? "bg-success text-white shadow-sm" : "text-ink-subtle hover:text-ink"}`}
                  >
                    Add (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAction("deduct")}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${action === "deduct" ? "bg-danger text-white shadow-sm" : "text-ink-subtle hover:text-ink"}`}
                  >
                    Deduct (-)
                  </button>
                </div>
              </div>
            </div>

            {/* Amount */}
            <div>
              <Input
                label={`Amount to ${action} per user`}
                type="number"
                placeholder="e.g. 100"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="1"
                required
              />
            </div>

            {/* Reason */}
            <div>
              <Input
                label="Reason (Will be visible in Ledgers)"
                type="text"
                placeholder="e.g. End of month bonus"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>

            <div className="bg-warning/10 border border-warning/20 p-3 rounded-lg flex items-start gap-2 text-warning text-xs mt-4">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                <strong>Warning:</strong> You are about to {action} {amount || "0"} {type.toUpperCase()} to 
                {target === "ALL" ? " EVERY MEMBER on the platform." : " ALL MEMBERS in the selected team."} 
                This action is irreversible.
              </p>
            </div>
          </form>
        </div>

        <div className="p-4 border-t border-surface-border bg-surface-subtle flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button 
            type="submit" 
            form="bulk-economy-form" 
            variant={action === "add" ? "primary" : "danger"} 
            disabled={loading}
          >
            {loading ? "Processing..." : `Confirm Bulk ${action === "add" ? "Reward" : "Deduction"}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
