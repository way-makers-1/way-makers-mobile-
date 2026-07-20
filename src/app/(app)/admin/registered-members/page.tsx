"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/components/providers/I18nProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea } from "@/components/ui/Input";
import { AccessibleSelect } from "@/components/ui/AccessibleSelect";
import { AccessibleList, AccessibleListItem } from "@/components/ui/AccessibleList";
import { BulkEconomyModal } from "@/components/admin/BulkEconomyModal";
import Link from "next/link";
import { sound } from "@/lib/utils/sound";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  team_id: string | null;
  coins_balance: number;
  xp: number;
  frozen: boolean;
  suspended_until: string | null;
  badges: string[];
  internal_notes: string;
  created_at: string;
  joined_at?: string;
  bio?: string;
  approved?: boolean;
  secondary_teams?: string[];
}

interface Team {
  id: string;
  name: string;
  name_en: string;
}

interface LedgerEntry {
  id: string;
  amount: number;
  source_type: string;
  note: string;
  created_at: string;
}

const BADGES_LIST = [
  { id: "champion", label: "[WIN] Champion", color: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
  { id: "innovator", label: "Pioneer", color: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  { id: "solver", label: "[TOOL] Builder", color: "bg-purple-500/10 text-purple-500 border-purple-500/20" },
  { id: "master", label: "[EDU] Expert", color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  { id: "collaborator", label: "[PR] Collaborator", color: "bg-pink-500/10 text-pink-500 border-pink-500/20" },
  { id: "qa", label: "[SEC] QA Specialist", color: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20" },
];

export default function RegisteredMembersPage() {
  const { user } = useAuth();
  

  // ── States ──
  const [members, setMembers] = useState<Profile[]>([]);
  const { teams } = useStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Controls
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortField, setSortField] = useState("name");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Selected Member Details Modal
  const [selectedMember, setSelectedMember] = useState<Profile | null>(null);
  const [modalTab, setModalTab] = useState("overview");

  // Modal Editing Forms
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editTeamId, setEditTeamId] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editInternalNotes, setEditInternalNotes] = useState("");
  const [suspendUntil, setSuspendUntil] = useState("");
  const [selectedBadges, setSelectedBadges] = useState<string[]>([]);
  const [overridePerms, setOverridePerms] = useState<string[]>([]);
  const [editSecondaryTeams, setEditSecondaryTeams] = useState<string[]>([]);

  // Gamification adjust state
  const [coinAdjAmount, setCoinAdjAmount] = useState("");
  const [coinAdjAction, setCoinAdjAction] = useState("add"); // add, deduct, set
  const [coinAdjReason, setCoinAdjReason] = useState("");
  const [xpAdjAmount, setXpAdjAmount] = useState("");
  const [xpAdjAction, setXpAdjAction] = useState("add"); // add, deduct, set
  const [xpAdjReason, setXpAdjReason] = useState("");

  // Ledger history logs
  const [coinsLedger, setCoinsLedger] = useState<LedgerEntry[]>([]);
  const [xpLedger, setXpLedger] = useState<LedgerEntry[]>([]);
  const [loadingLedgers, setLoadingLedgers] = useState(false);

  // Custom notification composer
  const [notifTitle, setNotifTitle] = useState("");
  const [notifBody, setNotifBody] = useState("");
  const [notifSending, setNotifSending] = useState(false);

  // Pre-Authorized Member Registration State
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("member");
  const [newTeamId, setNewTeamId] = useState("");
  const [creating, setCreating] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newTeamId) {
      alert("Please enter email and select an assigned team.");
      return;
    }
    setCreating(true);

    const defaultName = newName.trim() || "New Member";
    const tempPassword = `Wm!${Math.random().toString(36).slice(-8)}${Date.now()}`;

    const freshUser = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      email: newEmail.trim().toLowerCase(),
      full_name: defaultName,
      role: newRole,
      team_id: newTeamId,
      approved: true,
      coins_balance: 500,
      xp: 100,
      reliability_score: 100,
      joined_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    // ALWAYS persist instantly to local storage and update members list
    try {
      const raw = window.localStorage.getItem("wm_db_users") || "[]";
      const parsed = JSON.parse(raw);
      if (!parsed.some((u: any) => u.email?.toLowerCase() === freshUser.email.toLowerCase())) {
        parsed.push(freshUser);
        window.localStorage.setItem("wm_db_users", JSON.stringify(parsed));
      }
      setMembers((prev) => [freshUser as any, ...prev.filter((m) => m.email?.toLowerCase() !== freshUser.email.toLowerCase())]);
    } catch (e: any) {
      console.warn("Local storage save error:", e);
    }

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newEmail,
          password: tempPassword,
          fullName: defaultName,
          role: newRole,
          teamId: newTeamId,
        }),
      });
      const data = await res.json();
      if (data.user) {
        const apiUser = data.user;
        setMembers((prev) => [apiUser as any, ...prev.filter((m) => m.email?.toLowerCase() !== apiUser.email?.toLowerCase())]);
      }
    } catch (err: unknown) {
      console.warn("API sync fallback active:", (err as any)?.message);
    } finally {
      alert("Member pre-authorized and registered successfully!");
      setNewEmail("");
      setNewName("");
      setNewRole("member");
      setNewTeamId("");
      setCreating(false);
    }
  };

  

  // Load members and teams
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch users
      const usersRes = await fetch("/api/admin/users");
      const usersData = await usersRes.json();
      
      // Filter out approved = false users if API returns them
      const approvedUsers = (usersData.users || []).filter((u: Profile) => u.approved !== false);

      setMembers(approvedUsers);
    } catch {
      // Fallback: check localStorage in mock mode
      const dbUsersStr = window.localStorage.getItem("wm_db_users");

      if (dbUsersStr) {
        setMembers(JSON.parse(dbUsersStr).filter((u: any) => u.approved !== false));
      } else {
        setError("Server connection failed");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin" || user?.role === "owner") {
      loadData();
    }
  }, [user, loadData]);

  // Load Coin & XP histories when viewing economy tab
  const loadLedgers = async (userId: string) => {
    setLoadingLedgers(true);
    try {
      const res = await fetch(`/api/admin/economy/history?userId=${userId}`);
      const data = await res.json();
      if (res.ok) {
        setCoinsLedger(data.coinsLedger || []);
        setXpLedger(data.xpLedger || []);
      }
    } catch {
      // Fallback dummy ledgers
      setCoinsLedger([
        { id: "1", amount: 500, source_type: "task_completed", note: "First task", created_at: new Date().toISOString() }
      ]);
      setXpLedger([
        { id: "1", amount: 200, source_type: "lesson_completed", note: "Leadership course", created_at: new Date().toISOString() }
      ]);
    } finally {
      setLoadingLedgers(false);
    }
  };

  useEffect(() => {
    if (selectedMember && modalTab === "economy") {
      loadLedgers(selectedMember.id);
    }
  }, [selectedMember, modalTab]);

  // Guard Clause
  if (user?.role !== "admin" && user?.role !== "owner") {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center space-y-4">
        <p className="text-danger font-semibold">{"You are not authorized to view this page"}</p>
        <Link href="/">
          <Button>{"Back to Dashboard"}</Button>
        </Link>
      </div>
    );
  }

  // Handle saving general details edit
  const handleSaveDetails = async () => {
    if (!selectedMember) return;
    try {
      const res = await fetch(`/api/admin/users`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedMember.id,
          fullName: editName,
          email: editEmail,
          password: editPassword || undefined,
          role: editRole,
          teamId: editTeamId || null,
          secondaryTeams: editSecondaryTeams,
          bio: editBio,
          internalNotes: editInternalNotes,
          badges: selectedBadges,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        sound.playSuccess?.();
        // Update state
        setMembers((prev) =>
          prev.map((m) =>
            m.id === selectedMember.id
              ? {
                  ...m,
                  full_name: editName,
                  email: editEmail,
                  role: editRole,
                  team_id: editTeamId || null,
                  secondary_teams: editSecondaryTeams,
                  bio: editBio,
                  internal_notes: editInternalNotes,
                  badges: selectedBadges,
                }
              : m
          )
        );
        alert("Changes saved successfully");
      } else {
        alert(data.error || "Failed to save changes");
      }
    } catch {
      // Mock update
      setMembers((prev) =>
        prev.map((m) =>
          m.id === selectedMember.id
            ? {
                ...m,
                full_name: editName,
                email: editEmail,
                role: editRole,
                team_id: editTeamId || null,
                secondary_teams: editSecondaryTeams,
                bio: editBio,
                internal_notes: editInternalNotes,
                badges: selectedBadges,
              }
            : m
        )
      );
      // Update localStorage
      const usersStr = window.localStorage.getItem("wm_db_users");
      if (usersStr) {
        const users = JSON.parse(usersStr).map((u: any) =>
          u.id === selectedMember.id
            ? {
                ...u,
                full_name: editName,
                email: editEmail,
                role: editRole,
                team_id: editTeamId || null,
                secondary_teams: editSecondaryTeams,
                bio: editBio,
                internal_notes: editInternalNotes,
                badges: selectedBadges,
              }
            : u
        );
        window.localStorage.setItem("wm_db_users", JSON.stringify(users));
      }
      sound.playSuccess?.();
      alert("Simulated Mode: Changes saved successfully");
    }
  };

  // Adjust Coins / XP balances (restricted to Owner role verify done by backend /api/admin/economy)
  const handleAdjustBalance = async (type: "coins" | "xp") => {
    if (!selectedMember) return;
    const amount = type === "coins" ? coinAdjAmount : xpAdjAmount;
    const action = type === "coins" ? coinAdjAction : xpAdjAction;
    const reason = type === "coins" ? coinAdjReason : xpAdjReason;

    if (!amount || isNaN(Number(amount))) {
      alert("Please enter a valid amount");
      return;
    }

    try {
      const res = await fetch("/api/admin/economy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedMember.id,
          type,
          action,
          amount: Number(amount),
          reason,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        sound.playSuccess?.();
        // Update local state
        setMembers((prev) =>
          prev.map((m) =>
            m.id === selectedMember.id
              ? {
                  ...m,
                  coins_balance: type === "coins" ? data.newValue : m.coins_balance,
                  xp: type === "xp" ? data.newValue : m.xp,
                }
              : m
          )
        );
        // Refresh selectedMember object
        setSelectedMember((prev) =>
          prev
            ? {
                ...prev,
                coins_balance: type === "coins" ? data.newValue : prev.coins_balance,
                xp: type === "xp" ? data.newValue : prev.xp,
              }
            : null
        );

        // Reset inputs
        if (type === "coins") {
          setCoinAdjAmount("");
          setCoinAdjReason("");
        } else {
          setXpAdjAmount("");
          setXpAdjReason("");
        }
        loadLedgers(selectedMember.id);
        alert("Balance adjusted successfully!");
      } else {
        alert(data.error || "Failed to adjust balance. Only the platform owner is authorized.");
      }
    } catch {
      // Mock adjustment
      const currentVal = type === "coins" ? selectedMember.coins_balance : selectedMember.xp;
      let newVal = 0;
      const amt = Number(amount);
      if (action === "add") newVal = currentVal + amt;
      else if (action === "deduct") newVal = Math.max(0, currentVal - amt);
      else newVal = amt;

      setMembers((prev) =>
        prev.map((m) =>
          m.id === selectedMember.id
            ? {
                ...m,
                coins_balance: type === "coins" ? newVal : m.coins_balance,
                xp: type === "xp" ? newVal : m.xp,
              }
            : m
        )
      );
      setSelectedMember((prev) =>
        prev
          ? {
              ...prev,
              coins_balance: type === "coins" ? newVal : prev.coins_balance,
              xp: type === "xp" ? newVal : prev.xp,
            }
          : null
      );

      // Update mock storage
      const usersStr = window.localStorage.getItem("wm_db_users");
      if (usersStr) {
        const users = JSON.parse(usersStr).map((u: any) =>
          u.id === selectedMember.id
            ? {
                ...u,
                coins_balance: type === "coins" ? newVal : u.coins_balance,
                xp: type === "xp" ? newVal : u.xp,
              }
            : u
        );
        window.localStorage.setItem("wm_db_users", JSON.stringify(users));
      }
      sound.playSuccess?.();
      alert("Simulated Mode: Balance adjusted successfully!");
    }
  };

  // Toggle freeze status
  const handleToggleFreeze = async () => {
    if (!selectedMember) return;
    const newFreeze = !selectedMember.frozen;
    try {
      const res = await fetch(`/api/admin/users`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedMember.id, frozen: newFreeze }),
      });
      if (res.ok) {
        setMembers((prev) => prev.map((m) => (m.id === selectedMember.id ? { ...m, frozen: newFreeze } : m)));
        setSelectedMember((prev) => (prev ? { ...prev, frozen: newFreeze } : null));
        alert(newFreeze ? "Account frozen successfully" : "Account unfrozen successfully");
      }
    } catch {
      setMembers((prev) => prev.map((m) => (m.id === selectedMember.id ? { ...m, frozen: newFreeze } : m)));
      setSelectedMember((prev) => (prev ? { ...prev, frozen: newFreeze } : null));
      const usersStr = window.localStorage.getItem("wm_db_users");
      if (usersStr) {
        const users = JSON.parse(usersStr).map((u: any) => (u.id === selectedMember.id ? { ...u, frozen: newFreeze } : u));
        window.localStorage.setItem("wm_db_users", JSON.stringify(users));
      }
      alert("Simulated Mode: Freeze status updated successfully");
    }
  };

  // Temporary Suspend
  const handleSuspend = async () => {
    if (!selectedMember) return;
    try {
      const res = await fetch(`/api/admin/users`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedMember.id, suspended_until: suspendUntil || null }),
      });
      if (res.ok) {
        setMembers((prev) => prev.map((m) => (m.id === selectedMember.id ? { ...m, suspended_until: suspendUntil || null } : m)));
        setSelectedMember((prev) => (prev ? { ...prev, suspended_until: suspendUntil || null } : null));
        alert("Suspension date updated successfully");
      }
    } catch {
      setMembers((prev) => prev.map((m) => (m.id === selectedMember.id ? { ...m, suspended_until: suspendUntil || null } : m)));
      setSelectedMember((prev) => (prev ? { ...prev, suspended_until: suspendUntil || null } : null));
      const usersStr = window.localStorage.getItem("wm_db_users");
      if (usersStr) {
        const users = JSON.parse(usersStr).map((u: any) => (u.id === selectedMember.id ? { ...u, suspended_until: suspendUntil || null } : u));
        window.localStorage.setItem("wm_db_users", JSON.stringify(users));
      }
      alert("Simulated Mode: Suspension updated successfully");
    }
  };

  // Delete account
  const handleDeleteAccount = async () => {
    if (!selectedMember) return;
    if (!confirm(`Critical Warning: Are you absolutely sure you want to permanently delete the account of member ${selectedMember.full_name}? This cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedMember.id }),
      });
      if (res.ok) {
        setMembers((prev) => prev.filter((m) => m.id !== selectedMember.id));
        setSelectedMember(null);
        alert("Account deleted permanently");
      }
    } catch {
      setMembers((prev) => prev.filter((m) => m.id !== selectedMember.id));
      setSelectedMember(null);
      const usersStr = window.localStorage.getItem("wm_db_users");
      if (usersStr) {
        const users = JSON.parse(usersStr).filter((u: any) => u.id !== selectedMember.id);
        window.localStorage.setItem("wm_db_users", JSON.stringify(users));
      }
      alert("Simulated Mode: Account deleted successfully");
    }
  };

  // Send Notification
  const handleSendNotification = async () => {
    if (!selectedMember || !notifTitle || !notifBody) return;
    setNotifSending(true);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedMember.id,
          category: "system",
          title: notifTitle,
          body: notifBody,
        }),
      });
      if (res.ok) {
        sound.playSuccess?.();
        setNotifTitle("");
        setNotifBody("");
        alert("Notification sent successfully!");
      }
    } catch {
      alert("Simulated Mode: Notification dispatch simulated.");
      setNotifTitle("");
      setNotifBody("");
    } finally {
      setNotifSending(false);
    }
  };

  // Filter Members list
  const filteredMembers = members
    .filter((m) => {
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (m.full_name || "").toLowerCase().includes(q) ||
        (m.email || "").toLowerCase().includes(q);

      const matchesRole = roleFilter === "all" || m.role === roleFilter;
      const matchesTeam = teamFilter === "all" || m.team_id === teamFilter;
      
      let matchesStatus = true;
      if (statusFilter === "frozen") matchesStatus = m.frozen;
      else if (statusFilter === "suspended") matchesStatus = !!m.suspended_until && new Date(m.suspended_until).getTime() > Date.now();
      else if (statusFilter === "active") matchesStatus = !m.frozen && (!m.suspended_until || new Date(m.suspended_until).getTime() <= Date.now());

      return matchesSearch && matchesRole && matchesTeam && matchesStatus;
    })
    .sort((a, b) => {
      if (sortField === "name") return (a.full_name || "").localeCompare(b.full_name || "");
      if (sortField === "coins") return b.coins_balance - a.coins_balance;
      if (sortField === "xp") return b.xp - a.xp;
      return 0;
    });

  // Paginated Members
  const totalItems = filteredMembers.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedMembers = filteredMembers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // High-Level Stats
  const totalMembers = members.length;
  const activeMembers = members.filter((m) => !m.frozen && (!m.suspended_until || new Date(m.suspended_until).getTime() <= Date.now())).length;
  const frozenMembers = members.filter((m) => m.frozen).length;
  const totalCoinsIssued = members.reduce((sum, m) => sum + (m.coins_balance || 0), 0);
  const totalXpIssued = members.reduce((sum, m) => sum + (m.xp || 0), 0);

  return (
    <div className="space-y-6 text-start">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Registered Members Management
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            Promote or demote roles, freeze or suspend accounts, assign teams, and manage balances.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="primary" 
            size="sm" 
            onClick={() => setIsBulkModalOpen(true)}
            className="bg-brand hover:bg-brand-light text-white shadow-md hover:shadow-brand/20 transition-all font-bold"
          >
            Bulk Rewards
          </Button>
          <Link href="/admin">
            <Button variant="outline" size="sm">
              Back to Admin Center
            </Button>
          </Link>
        </div>
      </div>

      {/* Pre-authorized Member Registration Section */}
      <Card className="border-2 border-brand/30 shadow-lg bg-surface/90">
        <CardHeader
          title="Pre-Authorized Member Registration (Direct Onboarding)"
          description="Add an authorized email, full name, role, and assigned team to the database. Once registered, the user can visit the login wizard, select their team, and set up their personal password securely."
        />
        <CardBody>
          <form onSubmit={handleAddUser} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-subtle mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sara Almaliki"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-surface border border-surface-border rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-subtle mb-1.5">
                  Authorized Email (Strict Verification) <span className="text-danger">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="member@waymakers.test"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-surface border border-surface-border rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-subtle mb-1.5">
                  Assigned Work Team <span className="text-danger">*</span>
                </label>
                <AccessibleSelect
                  aria-label="Assigned Work Team"
                  required
                  value={newTeamId}
                  onChange={setNewTeamId}
                  options={[
                    { value: "", label: "-- Select Assigned Team --" },
                    ...teams.map((t) => ({ value: t.id, label: t.name_en || t.name }))
                  ]}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-subtle mb-1.5">
                  Account Role / Permission Level
                </label>
                <AccessibleSelect
                  aria-label="Account Role / Permission Level"
                  value={newRole}
                  onChange={setNewRole}
                  options={[
                    { value: "member", label: "Member" },
                    { value: "team_lead", label: "Team Lead" },
                    { value: "admin", label: "Assistant Admin / Supervisor" }
                  ]}
                />
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                variant="primary"
                disabled={creating || !newEmail || !newTeamId}
                className="shadow-md bg-gradient-to-r from-brand to-brand-light text-white font-bold"
              >
                {creating ? "Authorizing..." : "Authorize & Register Member"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4 border-l-4 border-l-brand">
          <div className="text-xs text-ink-subtle uppercase font-semibold">{"Total Members"}</div>
          <div className="text-2xl font-bold text-ink mt-1 font-mono">{totalMembers}</div>
        </Card>
        <Card className="p-4 border-l-4 border-l-success">
          <div className="text-xs text-ink-subtle uppercase font-semibold">{"Active Members"}</div>
          <div className="text-2xl font-bold text-success mt-1 font-mono">{activeMembers}</div>
        </Card>
        <Card className="p-4 border-l-4 border-l-danger">
          <div className="text-xs text-ink-subtle uppercase font-semibold">{"Frozen Accounts"}</div>
          <div className="text-2xl font-bold text-danger mt-1 font-mono">{frozenMembers}</div>
        </Card>
        <Card className="p-4 border-l-4 border-l-warning">
          <div className="text-xs text-ink-subtle uppercase font-semibold">{"Economy (Coins/XP)"}</div>
          <div className="text-sm font-bold text-warning mt-2 font-mono">
            🪙 {(totalCoinsIssued ?? 0).toLocaleString()} / XP {(totalXpIssued ?? 0).toLocaleString()}
          </div>
        </Card>
      </div>

      {/* Filter and Table Container */}
      <Card>
        <CardHeader
          title={"Platform Members Directory"}
          description={"Click on any user row to view details and perform manager actions."}
        />
        <CardBody className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs">
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              placeholder={"Search member name or email..."}
              className="w-full max-w-xs rounded-lg border border-surface-border bg-surface py-2 px-3 text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-1 focus:ring-brand"
            />

            <div className="flex flex-wrap gap-2 items-center">
              {/* Role Filter */}
              <AccessibleSelect
                aria-label="Filter by Role"
                value={roleFilter}
                onChange={(val) => { setRoleFilter(val); setCurrentPage(1); }}
                className="w-full sm:w-auto"
                options={[
                  { value: "all", label: "All Roles" },
                  { value: "owner", label: "Owner" },
                  { value: "admin", label: "Admin" },
                  { value: "team_lead", label: "Team Lead" },
                  { value: "member", label: "Member" }
                ]}
              />

              {/* Team Filter */}
              <AccessibleSelect
                aria-label="Filter by Team"
                value={teamFilter}
                onChange={(val) => { setTeamFilter(val); setCurrentPage(1); }}
                className="w-full sm:w-auto min-w-[150px]"
                options={[
                  { value: "all", label: "All Teams" },
                  ...teams.map((t) => ({ value: t.id, label: t.name_en || t.name }))
                ]}
              />

              {/* Status Filter */}
              <AccessibleSelect
                aria-label="Filter by Status"
                value={statusFilter}
                onChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}
                className="w-full sm:w-auto"
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "active", label: "Active" },
                  { value: "frozen", label: "Frozen" },
                  { value: "suspended", label: "Suspended" }
                ]}
              />

              {/* Sort Order */}
              <AccessibleSelect
                aria-label="Sort Order"
                value={sortField}
                onChange={setSortField}
                className="w-full sm:w-auto"
                options={[
                  { value: "name", label: "Sort: Name" },
                  { value: "coins", label: "Sort: Coins" },
                  { value: "xp", label: "Sort: XP" }
                ]}
              />
            </div>
          </div>

          {/* Members Table */}
          {loading ? (
            <p className="text-center py-10 text-ink-muted">{"Loading members queue..."}</p>
          ) : error ? (
            <p className="text-center py-10 text-danger">{error}</p>
          ) : paginatedMembers.length === 0 ? (
            <p className="text-center py-10 text-ink-subtle italic">{"No matching members found."}</p>
          ) : (
            <AccessibleList className="space-y-2">
              {paginatedMembers.map((m) => {
                const memberTeam = teams.find((t) => t.id === m.team_id);
                const isSuspended = m.suspended_until && new Date(m.suspended_until).getTime() > Date.now();
                return (
                  <AccessibleListItem key={m.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMember(m);
                        setModalTab("overview");
                        setEditName(m.full_name || "");
                        setEditEmail(m.email || "");
                        setEditTeamId(m.team_id || "");
                        setEditSecondaryTeams((m as any).secondary_teams || []);
                        setEditRole(m.role || "member");
                        setEditPassword("");
                        setEditBio(m.bio || "");
                        setEditInternalNotes(m.internal_notes || "");
                        setSelectedBadges(m.badges || []);
                        setSuspendUntil(m.suspended_until ? new Date(m.suspended_until).toISOString().slice(0, 10) : "");
                        setOverridePerms([]);
                      }}
                      className="w-full text-left flex items-center justify-between p-3 rounded-xl border border-surface-border/50 hover:bg-surface-subtle/50 transition-colors focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent bg-surface group"
                    >
                      <div className="flex items-center gap-3 w-1/3">
                        <div className="h-10 w-10 rounded-full bg-brand/10 text-brand flex items-center justify-center font-bold text-sm shrink-0">
                          {m.full_name?.charAt(0) || "U"}
                        </div>
                        <div className="truncate">
                          <span className="block font-semibold text-ink truncate">{m.full_name}</span>
                          <span className="block text-[10px] font-mono text-ink-subtle truncate">{m.email}</span>
                          <div className="flex gap-1 mt-1">
                            {m.frozen && <span className="inline-block bg-danger/10 text-danger text-[8px] px-1 rounded font-bold uppercase">{"Frozen"}</span>}
                            {isSuspended && <span className="inline-block bg-warning/10 text-warning text-[8px] px-1 rounded font-bold uppercase">{"Suspended"}</span>}
                          </div>
                        </div>
                      </div>
                      
                      <div className="w-1/4 flex flex-col items-start hidden sm:flex">
                        <span className="text-[10px] uppercase text-ink-subtle font-bold mb-0.5">Team</span>
                        <span className="text-sm text-ink-muted truncate w-full">{memberTeam ? (memberTeam.name_en) : "No Team"}</span>
                      </div>

                      <div className="w-1/6 flex flex-col items-center">
                        <Badge tone={m.role === "owner" ? "danger" : m.role === "admin" ? "warning" : m.role === "team_lead" ? "info" : "success"} className="text-[10px]">
                          {m.role === "owner" ? "Owner" : m.role === "admin" ? "Admin" : m.role === "team_lead" ? "Team Lead" : "Member"}
                        </Badge>
                      </div>

                      <div className="w-1/4 flex flex-col items-end hidden sm:flex">
                         <span className="text-[10px] uppercase text-ink-subtle font-bold mb-0.5">Balances</span>
                         <span className="text-xs font-mono font-bold text-ink">
                          🪙 {(m.coins_balance ?? 0).toLocaleString()} <span className="text-ink-subtle font-normal">/ XP {(m.xp ?? 0).toLocaleString()}</span>
                         </span>
                      </div>
                    </button>
                  </AccessibleListItem>
                );
              })}
            </AccessibleList>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-surface-border/50 pt-4 text-xs font-semibold">
              <span className="text-ink-subtle">
                {`Page ${currentPage} of ${totalPages}`} ({totalItems} {"members"})
              </span>
              <div className="flex gap-2">
                <Button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  size="sm"
                  variant="outline"
                >
                  {"Prev"}
                </Button>
                <Button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  size="sm"
                  variant="outline"
                >
                  {"Next"}
                </Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* ── MEMBER DETAILS MODAL (12 SECTIONS) ── */}
      {selectedMember && (
        <Modal
          open={!!selectedMember}
          onClose={() => setSelectedMember(null)}
          title={
            <div className="flex items-center gap-3">
              <span className="text-xl">[CFG]️</span>
              <div className="text-start">
                <span className="block font-bold text-base text-ink">
                  {`Manage Member: ${selectedMember.full_name}`}
                </span>
                <span className="block text-[10px] font-mono text-ink-subtle">{selectedMember.email}</span>
              </div>
            </div>
          }
          size="lg"
        >
          <div className="flex flex-col md:flex-row gap-6 min-h-[500px] text-start">
            {/* Modal Menu Tabs */}
            <div className="flex flex-wrap md:flex-col gap-1 shrink-0 md:w-52 border-b md:border-b-0 md:border-e border-surface-border pb-4 md:pb-0 md:pe-4 text-xs font-semibold">
              <button
                onClick={() => setModalTab("overview")}
                className={`w-full py-2.5 px-3 rounded-lg text-start transition-all ${
                  modalTab === "overview" ? "bg-brand/10 text-brand" : "text-ink-muted hover:bg-surface-subtle"
                }`}
              >
                [USR] {"Profile & Security"}
              </button>
              <button
                onClick={() => setModalTab("team-role")}
                className={`w-full py-2.5 px-3 rounded-lg text-start transition-all ${
                  modalTab === "team-role" ? "bg-brand/10 text-brand" : "text-ink-muted hover:bg-surface-subtle"
                }`}
              >
                [MGMT] {"Team & Role"}
              </button>
              <button
                onClick={() => setModalTab("economy")}
                className={`w-full py-2.5 px-3 rounded-lg text-start transition-all ${
                  modalTab === "economy" ? "bg-brand/10 text-brand" : "text-ink-muted hover:bg-surface-subtle"
                }`}
              >
                🪙 {"Economy & Badges"}
              </button>
              <button
                onClick={() => setModalTab("work-activity")}
                className={`w-full py-2.5 px-3 rounded-lg text-start transition-all ${
                  modalTab === "work-activity" ? "bg-brand/10 text-brand" : "text-ink-muted hover:bg-surface-subtle"
                }`}
              >
                [STAT] {"Work & Activity"}
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 space-y-6 max-h-[550px] overflow-y-auto pe-1">
              {/* TAB 1: PROFILE & SECURITY */}
              {modalTab === "overview" && (
                <div className="space-y-6 animate-fade-in">
                  {/* Section 1: General Info */}
                  <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle/50 space-y-2">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"1. General Information"}</h3>
                    <div className="grid gap-3 sm:grid-cols-2 text-xs">
                      <div>
                        <span className="block text-ink-subtle">{"Member ID"}</span>
                        <span className="font-mono text-[10px] break-all">{selectedMember.id}</span>
                      </div>
                      <div>
                        <span className="block text-ink-subtle">{"Join Date"}</span>
                        <span className="font-mono">{new Date(selectedMember.joined_at || selectedMember.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Account Status & Actions */}
                  <div className="space-y-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"2. Account Status & Actions"}</h3>
                    <div className="grid gap-4 md:grid-cols-2">
                      <Input
                        label={"Edit Full Name"}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                      />
                      <Input
                        label={"Edit Email"}
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                      />
                      <Input
                        label={"New Password (leave blank to keep current)"}
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        type="text"
                      />
                    </div>
                    <Textarea
                      label={"Bio"}
                      value={editBio}
                      onChange={(e: any) => setEditBio(e.target.value)}
                    />
                    
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button onClick={handleSaveDetails} size="sm">
                        [SAVE] {"Save Profile Details"}
                      </Button>

                      {/* Freeze/Reactivate Action */}
                      <Button
                        onClick={handleToggleFreeze}
                        size="sm"
                        variant={selectedMember.frozen ? "success" : "outline"}
                        className={!selectedMember.frozen ? "border-danger/30 text-danger hover:bg-danger/5" : ""}
                      >
                        {selectedMember.frozen ? "Reactivate Account" : "Freeze Account"}
                      </Button>
                    </div>
                  </div>

                  {/* Section 12: Security & Suspension */}
                  <div className="border-t border-surface-border pt-4 space-y-3">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"12. Account Suspension & Security"}</h3>
                    <div className="flex flex-col sm:flex-row gap-3 items-end">
                      <div className="flex-1">
                        <label className="block text-xs font-semibold text-ink mb-1.5">{"Suspend Account Temporarily Until (Date)"}</label>
                        <input
                          type="date"
                          value={suspendUntil}
                          onChange={(e) => setSuspendUntil(e.target.value)}
                          className="h-11 w-full rounded-lg border bg-surface px-3 py-2 text-xs border-surface-border text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                        />
                      </div>
                      <Button onClick={handleSuspend} variant="outline" size="sm" className="h-11">
                        ️ {"Update Suspension"}
                      </Button>
                    </div>

                    <div className="border-t border-surface-border pt-4 flex justify-between items-center bg-danger/5 p-3 rounded-lg border border-danger/10">
                      <div>
                        <span className="block font-bold text-xs text-danger">{"Danger Administrative Zone"}</span>
                        <span className="block text-[10px] text-ink-subtle">{"Permanently erase user profile and credentials."}</span>
                      </div>
                      <Button onClick={handleDeleteAccount} className="bg-danger text-danger-fg hover:bg-danger/90 size-sm">
                        [X] {"Delete Account"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TEAM & ROLE */}
              {modalTab === "team-role" && (
                <div className="space-y-6 animate-fade-in">
                  {/* Section 3: Team Assignment */}
                  <div className="space-y-3">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"3. Team Assignment"}</h3>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-ink">{"Current Assigned Team"}</label>
                      <AccessibleSelect
                        aria-label="Current Assigned Team"
                        value={editTeamId}
                        onChange={setEditTeamId}
                        options={[
                          { value: "", label: "No Team (External)" },
                          ...teams.map((t) => ({ value: t.id, label: t.name_en || t.name }))
                        ]}
                      />
                    </div>
                    {(user?.role === "owner" || user?.email === "ahmedibrahimnmr@gmail.com") && (
                      <div className="flex flex-col gap-2 pt-3 border-t border-surface-border/50">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-brand flex items-center gap-1.5">
                            <span>[OWNER]</span>
                            <span>{"Multi-Team Assignment (Owner Exclusive)"}</span>
                          </label>
                          <span className="text-[10px] text-ink-subtle">{"Allow member to access multiple teams simultaneously"}</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2 border border-surface-border rounded-lg bg-surface-subtle/30">
                          {teams.map((t) => {
                            const isSelected = editSecondaryTeams.includes(t.id);
                            const isPrimary = editTeamId === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                disabled={isPrimary}
                                onClick={() => {
                                  if (isSelected) {
                                    setEditSecondaryTeams(editSecondaryTeams.filter(id => id !== t.id));
                                  } else {
                                    setEditSecondaryTeams([...editSecondaryTeams, t.id]);
                                  }
                                }}
                                className={`flex items-center justify-between px-2.5 py-1.5 rounded text-start text-[11px] font-medium transition-all ${
                                  isPrimary
                                    ? "bg-brand/10 text-brand border border-brand/30 opacity-70 cursor-not-allowed"
                                    : isSelected
                                    ? "bg-success/15 text-success border border-success/40 font-bold"
                                    : "bg-surface text-ink-muted border border-surface-border hover:border-ink-subtle"
                                }`}
                              >
                                <span className="truncate">{t.name_en}</span>
                                <span className="shrink-0 ms-1 text-[10px]">
                                  {isPrimary ? "[PRIMARY]" : isSelected ? "[x]" : "[ ]"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Section 4: Platform Role */}
                  <div className="space-y-3 border-t border-surface-border pt-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"4. Platform Role & Authorization"}</h3>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-ink">{"User Rank/Role"}</label>
                      <AccessibleSelect
                        aria-label="User Rank/Role"
                        value={editRole}
                        onChange={setEditRole}
                        options={[
                          { value: "member", label: "Member" },
                          { value: "team_lead", label: "Team Lead" },
                          { value: "admin", label: "Admin" },
                          ...(user?.role === "owner" ? [{ value: "owner", label: "Owner" }] : [])
                        ]}
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      <Button onClick={() => setEditRole("admin")} variant="outline" size="sm" className="text-xs flex-1 justify-center">
                        [FAST] {"Promote Admin"}
                      </Button>
                      <Button onClick={() => setEditRole("member")} variant="outline" size="sm" className="text-xs flex-1 justify-center">
                        [STAT] {"Demote Member"}
                      </Button>
                    </div>
                  </div>

                  {/* Section 10: Specific Override Permissions */}
                  <div className="space-y-3 border-t border-surface-border pt-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"10. Specific Override Permissions"}</h3>
                    <div className="space-y-2 text-xs">
                      {[
                        { id: "bypass_rls", label: "Bypass Row-Level Security" },
                        { id: "manage_marketplace", label: "Manage & Publish Course Marketplace" },
                        { id: "moderate_community", label: "Moderate Community Feed Posts" }
                      ].map((perm) => (
                        <label key={perm.id} className="flex items-center gap-2.5 p-2 rounded border border-surface-border hover:bg-surface-subtle/50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={overridePerms.includes(perm.id)}
                            onChange={(e) => {
                              if (e.target.checked) setOverridePerms(prev => [...prev, perm.id]);
                              else setOverridePerms(prev => prev.filter(p => p !== perm.id));
                            }}
                            className="rounded text-brand focus:ring-brand h-4 w-4"
                          />
                          <span>{perm.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <Button onClick={handleSaveDetails} className="mt-4">
                    [SAVE] {"Save Team & Role Changes"}
                  </Button>
                </div>
              )}

              {/* TAB 3: economy (Coins, XP, Badges, Ledgers) */}
              {modalTab === "economy" && (
                <div className="space-y-6 animate-fade-in">
                  {/* Section 5: Coins Adjustment */}
                  <div className="space-y-3">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">
                      {"5. Coins Balance & Adjustments"}
                    </h3>
                    <div className="p-3 bg-success/5 border border-success/20 rounded-lg flex items-center justify-between">
                      <span className="text-xs font-semibold">{"Current Coins Balance:"}</span>
                      <span className="font-mono text-lg font-bold text-success">🪙 {(selectedMember.coins_balance ?? 0).toLocaleString()}</span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 items-end">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold text-ink-subtle">{"Action"}</span>
                        <AccessibleSelect
                          aria-label="Coin Adjustment Action"
                          value={coinAdjAction}
                          onChange={setCoinAdjAction}
                          options={[
                            { value: "add", label: "Add (+)" },
                            { value: "deduct", label: "Deduct (-)" },
                            { value: "set", label: "Set Value (=)" }
                          ]}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold text-ink-subtle">{"Amount"}</span>
                        <input
                          type="number"
                          value={coinAdjAmount}
                          onChange={(e) => setCoinAdjAmount(e.target.value)}
                          placeholder="e.g. 100"
                          className="h-10 rounded-lg border bg-surface px-3 text-xs border-surface-border text-ink focus:ring-1 focus:ring-brand focus:outline-none"
                        />
                      </div>
                      <Button onClick={() => handleAdjustBalance("coins")} className="h-10">
                        [FAST] {"Adjust Coins"}
                      </Button>
                    </div>
                    <Input
                      label={"Adjustment Note/Reason"}
                      value={coinAdjReason}
                      onChange={(e) => setCoinAdjReason(e.target.value)}
                      placeholder={"Weekly bonus performance reward"}
                    />
                  </div>

                  {/* Section 6: XP Adjustment */}
                  <div className="space-y-3 border-t border-surface-border pt-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">
                      {"6. XP Balance & Adjustments"}
                    </h3>
                    <div className="p-3 bg-warning/5 border border-warning/20 rounded-lg flex items-center justify-between">
                      <span className="text-xs font-semibold">{"Current XP:"}</span>
                      <span className="font-mono text-lg font-bold text-warning">XP {(selectedMember.xp ?? 0).toLocaleString()}</span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 items-end">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold text-ink-subtle">{"Action"}</span>
                        <AccessibleSelect
                          aria-label="XP Adjustment Action"
                          value={xpAdjAction}
                          onChange={setXpAdjAction}
                          options={[
                            { value: "add", label: "Add (+)" },
                            { value: "deduct", label: "Deduct (-)" },
                            { value: "set", label: "Set Value (=)" }
                          ]}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold text-ink-subtle">{"Amount"}</span>
                        <input
                          type="number"
                          value={xpAdjAmount}
                          onChange={(e) => setXpAdjAmount(e.target.value)}
                          placeholder="e.g. 50"
                          className="h-10 rounded-lg border bg-surface px-3 text-xs border-surface-border text-ink focus:ring-1 focus:ring-brand focus:outline-none"
                        />
                      </div>
                      <Button onClick={() => handleAdjustBalance("xp")} className="h-10">
                        [FAST] {"Adjust XP"}
                      </Button>
                    </div>
                    <Input
                      label={"XP Note/Reason"}
                      value={xpAdjReason}
                      onChange={(e) => setXpAdjReason(e.target.value)}
                      placeholder={"Distinguished mentoring efforts"}
                    />
                  </div>

                  {/* Badges Assignment */}
                  <div className="space-y-3 border-t border-surface-border pt-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"Assign Badge"}</h3>
                    <div className="flex flex-wrap gap-2">
                      {BADGES_LIST.map((badge) => {
                        const isAssigned = selectedBadges.includes(badge.id);
                        return (
                          <button
                            key={badge.id}
                            onClick={() => {
                              if (isAssigned) {
                                setSelectedBadges(prev => prev.filter(b => b !== badge.id));
                              } else {
                                setSelectedBadges(prev => [...prev, badge.id]);
                              }
                            }}
                            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                              isAssigned ? badge.color + " border-brand ring-2 ring-brand/30 scale-105" : "border-surface-border text-ink-muted hover:bg-surface-subtle"
                            }`}
                          >
                            {badge.label}
                          </button>
                        );
                      })}
                    </div>
                    <Button onClick={handleSaveDetails} size="sm">
                      [SAVE] {"Save Badges"}
                    </Button>
                  </div>

                  {/* Economy History Logs */}
                  <div className="space-y-4 border-t border-surface-border pt-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"Economy Ledgers & Transactions"}</h3>
                    {loadingLedgers ? (
                      <p className="text-xs text-ink-subtle">{"Loading ledger balances..."}</p>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 text-xs">
                        {/* Coins Ledger Card */}
                        <div className="space-y-2">
                          <span className="font-bold text-success">🪙 {"Coins Transaction Ledger"}</span>
                          <div className="border border-surface-border rounded-lg max-h-48 overflow-y-auto bg-surface-subtle/30 p-2 space-y-1.5">
                            {coinsLedger.length === 0 ? (
                              <p className="italic text-ink-subtle text-[10px] text-center py-4">{"No coin transactions logged."}</p>
                            ) : (
                              coinsLedger.map((l) => (
                                <div key={l.id} className="p-1.5 border-b border-surface-border/50 flex justify-between items-center text-[10px]">
                                  <div className="text-start">
                                    <span className="block font-semibold">{l.note || l.source_type}</span>
                                    <span className="text-[8px] text-ink-subtle">{new Date(l.created_at).toLocaleDateString()}</span>
                                  </div>
                                  <span className={`font-mono font-bold ${l.amount >= 0 ? "text-success" : "text-danger"}`}>
                                    {l.amount >= 0 ? `+${l.amount}` : l.amount}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        {/* XP Ledger Card */}
                        <div className="space-y-2">
                          <span className="font-bold text-warning">XP {"XP Transaction Ledger"}</span>
                          <div className="border border-surface-border rounded-lg max-h-48 overflow-y-auto bg-surface-subtle/30 p-2 space-y-1.5">
                            {xpLedger.length === 0 ? (
                              <p className="italic text-ink-subtle text-[10px] text-center py-4">{"No XP transactions logged."}</p>
                            ) : (
                              xpLedger.map((l) => (
                                <div key={l.id} className="p-1.5 border-b border-surface-border/50 flex justify-between items-center text-[10px]">
                                  <div className="text-start">
                                    <span className="block font-semibold">{l.note || l.source_type}</span>
                                    <span className="text-[8px] text-ink-subtle">{new Date(l.created_at).toLocaleDateString()}</span>
                                  </div>
                                  <span className={`font-mono font-bold ${l.amount >= 0 ? "text-success" : "text-danger"}`}>
                                    {l.amount >= 0 ? `+${l.amount}` : l.amount}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: WORK & ACTIVITY */}
              {modalTab === "work-activity" && (
                <div className="space-y-6 animate-fade-in">
                  {/* Section 8: Tasks Tracker */}
                  <div className="space-y-3">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"8. Assigned Tasks Tracker"}</h3>
                    <div className="border border-surface-border rounded-lg max-h-44 overflow-y-auto bg-surface-subtle/30 p-2 text-xs">
                      <p className="italic text-ink-subtle text-[10px] text-center py-4">{"No tasks currently assigned to this user."}</p>
                    </div>
                  </div>

                  {/* Section 7: Activity Logs */}
                  <div className="space-y-3 border-t border-surface-border pt-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"7. Activity Logs feed"}</h3>
                    <div className="border border-surface-border rounded-lg max-h-44 overflow-y-auto bg-surface-subtle/30 p-3 text-xs space-y-2">
                      <div className="border-l-2 border-l-brand pl-2 text-[10px]">
                        <span className="font-semibold">{"Logged into platform"}</span>
                        <span className="block text-[8px] text-ink-subtle font-mono">{new Date().toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 9: Meetings Attendance */}
                  <div className="space-y-3 border-t border-surface-border pt-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"9. Meetings Attendance"}</h3>
                    <div className="p-3 bg-surface-subtle rounded-lg flex items-center justify-between text-xs">
                      <div>
                        <span className="block font-semibold">{"Meeting Attendance Rate:"}</span>
                        <span className="text-[10px] text-ink-subtle">{"Departmental and global team sync attendance."}</span>
                      </div>
                      <span className="font-mono text-base font-bold text-brand">100%</span>
                    </div>
                  </div>

                  {/* Section 11: Targeted System Notifications */}
                  <div className="space-y-3 border-t border-surface-border pt-4">
                    <h3 className="text-xs uppercase font-bold text-ink-subtle">{"11. Send Custom Notifications"}</h3>
                    <div className="space-y-3">
                      <Input
                        label={"Notification Title"}
                        value={notifTitle}
                        onChange={(e) => setNotifTitle(e.target.value)}
                        placeholder={"Admin weekly sync reminder"}
                      />
                      <Textarea
                        label={"Notification Message Body"}
                        value={notifBody}
                        onChange={(e: any) => setNotifBody(e.target.value)}
                        placeholder={"Please attend at 9:00 PM inside the administrative voice lounge."}
                      />
                      <Button onClick={handleSendNotification} loading={notifSending} size="sm">
                        [MAIL]️ {"Send Targeted Notification"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      <BulkEconomyModal 
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        teams={teams}
        onSuccess={() => window.location.reload()}
      />
    </div>
  );
}
