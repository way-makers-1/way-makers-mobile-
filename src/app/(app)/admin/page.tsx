"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { useStore } from "@/components/providers/StoreProvider";
import { updateStoreUser, getStoreCourses } from "@/lib/data/store";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { AccessibleSelect } from "@/components/ui/AccessibleSelect";
import { ScenarioEngine } from "@/lib/services/scenario-engine";
import type { Role } from "@/lib/types";

interface AuditResult {
  headings: { tag: string; text: string }[];
  issues: { category: string; type: "error" | "warning"; msg: string }[];
}

export default function AdminPage() {
  return <AdminPanelInner />;
}

function AdminPanelInner() {
  const { t } = useI18n();
  const { user } = useAuth();

  const { 
    users, 
    season, 
    refreshStore, 
    teams, 
    createTeam, 
    deleteTeam, 
    updateTeam, 
    applications, 
    approveApplication, 
    rejectApplication, 
    tasks,
    roadmaps,
    roadmapAssignments,
    createRoadmap,
    deleteRoadmap,
    assignRoadmapToUser
  } = useStore();
  const [activeTab, setActiveTab] = useState<"overview" | "audit" | "settings" | "super_admin" | "users" | "teams" | "currency" | "services" | "export" | "system-audit" | "moderation" | "learning">("overview");

  // Services states
  const [servicesReport, setServicesReport] = useState<any>(null);
  const [loadingServices, setLoadingServices] = useState(false);
  const [savingService, setSavingService] = useState(false);

  // D1 Archiving & Storage states
  const [d1Info, setD1Info] = useState<any>(null);
  const [loadingD1, setLoadingD1] = useState(false);
  const [archivingD1, setArchivingD1] = useState(false);
  const [d1UploadTable, setD1UploadTable] = useState("");
  const [d1UploadDesc, setD1UploadDesc] = useState("");
  const [d1UploadFile, setD1UploadFile] = useState<File | null>(null);
  const [uploadingD1, setUploadingD1] = useState(false);

  // Export states
  const [exportSel, setExportSel] = useState<string[]>(["profiles", "teams", "tasks", "courses", "ledger", "notifications"]);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportResult, setExportResult] = useState<any>(null);

  // System Audit states
  const [sysAuditIssues, setSysAuditIssues] = useState<any[]>([]);
  const [sysAuditReport, setSysAuditReport] = useState<any>(null);
  const [loadingSysAudit, setLoadingSysAudit] = useState(false);
  const [repairingAudit, setRepairingAudit] = useState(false);

  // Load services report
  const loadServicesReport = async () => {
    setLoadingServices(true);
    try {
      const res = await fetch("/api/admin/services");
      const data = await res.json();
      if (data.report) {
        setServicesReport(data.report);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingServices(false);
    }
  };

  // Toggle service active state
  const handleToggleService = async (serviceKey: string, enabled: boolean) => {
    setSavingService(true);
    try {
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [serviceKey]: enabled })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast("Service status updated successfully");
        loadServicesReport();
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setSavingService(false);
    }
  };

  // Load D1 storage and archiving info
  const loadD1Info = async () => {
    setLoadingD1(true);
    try {
      const res = await fetch("/api/admin/d1");
      const data = await res.json();
      if (data.success) {
        setD1Info(data);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingD1(false);
    }
  };

  const handleArchiveToD1 = async () => {
    setArchivingD1(true);
    try {
      const res = await fetch("/api/admin/d1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive_system" })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast("System state archived to D1 successfully!");
        loadD1Info();
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setArchivingD1(false);
    }
  };

  const handleUploadToD1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!d1UploadTable.trim()) {
      triggerToast("Please enter a table/file name first");
      return;
    }
    setUploadingD1(true);
    try {
      const res = await fetch("/api/admin/d1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upload_data",
          tableName: d1UploadTable.trim(),
          description: d1UploadDesc.trim() || (d1UploadFile ? `Uploaded file: ${d1UploadFile.name}` : "Custom data upload")
        })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast("File uploaded and archived to D1 successfully!");
        setD1UploadTable("");
        setD1UploadDesc("");
        setD1UploadFile(null);
        loadD1Info();
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setUploadingD1(false);
    }
  };

  const handleDeleteD1Archive = async (id: string) => {
    if (!confirm("Are you sure you want to delete this D1 archive?")) return;
    try {
      const res = await fetch(`/api/admin/d1?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        triggerToast("Archive deleted successfully");
        loadD1Info();
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  // Run database relation audit
  const handleRunSystemAudit = async () => {
    setLoadingSysAudit(true);
    try {
      const res = await fetch("/api/admin/audit");
      const data = await res.json();
      if (data.issues) {
        setSysAuditIssues(data.issues);
        setSysAuditReport(data.report);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingSysAudit(false);
    }
  };

  // Run automated repair action
  const handleRunSystemRepair = async (repairAction: "repair_sync" | "clean_orphaned_teams") => {
    setRepairingAudit(true);
    try {
      const res = await fetch("/api/admin/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: repairAction })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast(data.message || ("Repair action completed successfully"));
        handleRunSystemAudit();
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setRepairingAudit(false);
    }
  };

  // Execute JSON data export
  const handleExecuteExport = async () => {
    setExporting(true);
    setExportProgress(10);
    setExportResult(null);
    const interval = setInterval(() => {
      setExportProgress(prev => (prev < 80 ? prev + 15 : prev));
    }, 150);

    try {
      const res = await fetch("/api/admin/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collections: exportSel })
      });
      clearInterval(interval);
      setExportProgress(100);
      const data = await res.json();
      if (data.success) {
        setExportResult(data);
        triggerToast("Export file generated successfully");
      } else {
        triggerToast(data.error || ("Data export failed"));
      }
    } catch (err: any) {
      clearInterval(interval);
      console.error(err);
      triggerToast("Error during data export");
    } finally {
      setExporting(false);
    }
  };

  // Moderation state
  useEffect(() => {
    if (activeTab === "moderation") {
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === "services") {
      loadServicesReport();
      loadD1Info();
    } else if (activeTab === "system-audit") {
      handleRunSystemAudit();
    } else if (activeTab === "settings") {
      loadDriveConfig();
    }
  }, [activeTab]);

  // Owner Currency States
  // Note: this only controls which UI is shown. The real authorization check
  // happens server-side (see /api/admin/coins and /api/admin/economy), which
  // verify the caller's role against the `profiles` table / OWNER_EMAIL env var.
  const isOwner = user?.role === "owner";
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [adjActionType, setAdjActionType] = useState<"add" | "deduct" | "set">("add");
  const [adjAmount, setAdjAmount] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [adjLoading, setAdjLoading] = useState(false);
  const [ownerLedger, setOwnerLedger] = useState<any[]>([]);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [auditResults, setAuditResults] = useState<AuditResult | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [gradingMode, setGradingMode] = useState<"auto" | "teacher" | "ai">("ai");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [seasonGoal, setSeasonGoal] = useState(1000000);

  const [driveEnabled, setDriveEnabled] = useState(false);
  const [storageDest, setStorageDest] = useState<"r2" | "google_drive">("r2");
  const [loadingDriveConfig, setLoadingDriveConfig] = useState(false);

  const loadDriveConfig = async () => {
    setLoadingDriveConfig(true);
    try {
      const res = await fetch("/api/admin/services");
      const data = await res.json();
      if (data.report) {
        setDriveEnabled(!!data.report.google_drive?.enabled);
        setStorageDest(data.storageDestination || "r2");
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingDriveConfig(false);
    }
  };

  const handleSaveDriveConfig = async (enabled: boolean, destination: "r2" | "google_drive") => {
    try {
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          google_drive: enabled,
          storage_destination: destination
        })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast("Storage settings updated successfully");
        setDriveEnabled(enabled);
        setStorageDest(destination);
      }
    } catch (err: any) {
      console.error(err);
      triggerToast("Failed to update settings");
    }
  };

  const [dbUsers, setDbUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [hasSupabase, setHasSupabase] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<Role>("member");
  const [creating, setCreating] = useState(false);
  const [newTeamId, setNewTeamId] = useState("");

  // Complete Member Management Panel states
  const [mgmtUser, setMgmtUser] = useState<any | null>(null);
  const [userSearchText, setUserSearchText] = useState("");
  const [modalTab, setModalTab] = useState<"overview" | "economy" | "work" | "notes">("overview");

  const [editFullName, setEditFullName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editTeamId, setEditTeamId] = useState("");
  const [editSecondaryTeams, setEditSecondaryTeams] = useState<string[]>([]);
  const [editRole, setEditRole] = useState<Role>("member");

  const [coinAdj, setCoinAdj] = useState("");
  const [xpAdj, setXpAdj] = useState("");
  const [suspendDate, setSuspendDate] = useState("");
  const [directTitle, setDirectTitle] = useState("");
  const [directBody, setDirectBody] = useState("");
  const [internalNoteText, setInternalNoteText] = useState("");
  const [selectedBadges, setSelectedBadges] = useState<string[]>([]);

  // Redesigned Team Management States
  const [newTeamNameAr, setNewTeamNameAr] = useState("");
  const [newTeamDescAr, setNewTeamDescAr] = useState("");
  const [newTeamIcon, setNewTeamIcon] = useState("[DIR]");
  const [newTeamColor, setNewTeamColor] = useState("#3B82F6");
  const [newTeamCapacity, setNewTeamCapacity] = useState("10");
  const [newTeamVisibility, setNewTeamVisibility] = useState("public");

  const [editingTeam, setEditingTeam] = useState<any | null>(null);
  const [mergingTeam, setMergingTeam] = useState<any | null>(null);
  const [viewingStatsTeam, setViewingStatsTeam] = useState<any | null>(null);
  const [targetMergeTeamId, setTargetMergeTeamId] = useState("");
  const [bulkMoveSourceId, setBulkMoveSourceId] = useState("");
  const [bulkMoveTargetId, setBulkMoveTargetId] = useState("");
  const [bulkMoveLoading, setBulkMoveLoading] = useState(false);

  // Editing Team form states
  const [editTeamName, setEditTeamName] = useState("");
  const [editTeamDesc, setEditTeamDesc] = useState("");
  const [editTeamIcon, setEditTeamIcon] = useState("");
  const [editTeamColor, setEditTeamColor] = useState("");
  const [editTeamLeadId, setEditTeamLeadId] = useState("");
  const [editTeamAssistantId, setEditTeamAssistantId] = useState("");
  const [editTeamCapacity, setEditTeamCapacity] = useState("");
  const [editTeamWeeklyGoals, setEditTeamWeeklyGoals] = useState<string[]>([]);
  const [editTeamMonthlyGoals, setEditTeamMonthlyGoals] = useState<string[]>([]);
  const [editTeamActiveProjects, setEditTeamActiveProjects] = useState<string[]>([]);
  const [editTeamKpis, setEditTeamKpis] = useState<string[]>([]);
  const [editTeamInternalNotes, setEditTeamInternalNotes] = useState("");
  const [editTeamVisibility, setEditTeamVisibility] = useState("public");
  const [editTeamRecruitment, setEditTeamRecruitment] = useState("open");
  const [editTeamStatus, setEditTeamStatus] = useState("active");

  // DB Sync control states
  const [dbReport, setDbReport] = useState<any>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [syncingDbs, setSyncingDbs] = useState(false);
  const [resettingDbs, setResettingDbs] = useState(false);

  // Course creation state
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseCategory, setCourseCategory] = useState("general");
  const [courseDifficulty, setCourseDifficulty] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [courseDuration, setCourseDuration] = useState(120);
  const [courseLessonsCount, setCourseLessonsCount] = useState(5);
  const [addingCourse, setAddingCourse] = useState(false);
  
  // Custom Targeted Course and Rewards States
  const [courseVisibility, setCourseVisibility] = useState<"all" | "team" | "employee">("all");
  const [courseTargetId, setCourseTargetId] = useState("");
  const [courseRewardCoins, setCourseRewardCoins] = useState(100);
  const [courseRewardReliability, setCourseRewardReliability] = useState(5);
  const [coursePrereqs, setCoursePrereqs] = useState<string[]>([]);
  const [existingCourses, setExistingCourses] = useState<any[]>([]);

  // Learning Admin States
  const [roadmapTitleAr, setRoadmapTitleAr] = useState("");
  const [roadmapDescAr, setRoadmapDescAr] = useState("");
  const [roadmapCoursesList, setRoadmapCoursesList] = useState<string[]>([]);
  const [assignUserId, setAssignUserId] = useState("");
  const [assignRoadmapId, setAssignRoadmapId] = useState("");
  const [mandatoryCourseId, setMandatoryCourseId] = useState("");
  const [mandatoryTeamId, setMandatoryTeamId] = useState("");

  // Double Confirmation Modal States
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [confirmActionType, setConfirmActionType] = useState<"reset_dbs" | "reset_season" | null>(null);
  const [confirmInputText, setConfirmInputText] = useState("");
  const [confirmErrorText, setConfirmErrorText] = useState("");

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [postEdits, setPostEdits] = useState<any[]>([]);
  const [loadingEdits, setLoadingEdits] = useState(false);

  const loadPostEdits = async () => {
    setLoadingEdits(true);
    try {
      const res = await fetch("/api/admin/post-edits");
      const data = await res.json();
      if (data.edits) {
        setPostEdits(data.edits);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingEdits(false);
    }
  };

  useEffect(() => {
    if (activeTab === "audit") {
      loadPostEdits();
    }
  }, [activeTab]);

  // Notification broadcast state
  const [notifTitle, setNotifTitle] = useState("");
  const [notifTitleEn, setNotifTitleEn] = useState("");
  const [notifBody, setNotifBody] = useState("");
  const [notifBodyEn, setNotifBodyEn] = useState("");
  const [notifCategory, setNotifCategory] = useState("system");
  const [notifLink, setNotifLink] = useState("");
  const [sendingNotif, setSendingNotif] = useState(false);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      setHasSupabase(true);
    }
  }, []);

  const loadUsers = async () => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    setLoadingUsers(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (data.users) {
        setDbUsers(data.users);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadDbReport = async () => {
    setLoadingReport(true);
    try {
      const res = await fetch("/api/admin/users?action=status");
      const data = await res.json();
      if (data.report) {
        setDbReport(data.report);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      loadUsers();
    }
  }, []);

  // Load existing courses and local audit logs on mount
  useEffect(() => {
    setExistingCourses(getStoreCourses());
    
    const savedLogs = localStorage.getItem("wm_audit_logs");
    if (savedLogs) {
      try {
        setAuditLogs(JSON.parse(savedLogs));
      } catch (e: any) {}
    } else {
      const initialLogs = [
        {
          id: "log-1",
          user: "ahmedibrahimnmr@gmail.com",
          action: "Initialize system and cloud database",
          timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
        },
        {
          id: "log-2",
          user: "ahmedibrahimnmr@gmail.com",
          action: "Configure first season settings and define common goals",
          timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
        }
      ];
      localStorage.setItem("wm_audit_logs", JSON.stringify(initialLogs));
      setAuditLogs(initialLogs);
    }
  }, []);

  const addAuditLog = (actionDescription: string) => {
    const newLog = {
      id: `log-${Date.now()}`,
      user: user?.email || "ahmedibrahimnmr@gmail.com",
      action: actionDescription,
      timestamp: new Date().toISOString(),
    };
    const updated = [newLog, ...auditLogs];
    setAuditLogs(updated);
    localStorage.setItem("wm_audit_logs", JSON.stringify(updated));
  };

  useEffect(() => {
    if (activeTab === "super_admin") {
      loadDbReport();
    }
  }, [activeTab]);

  const handleAssignUserTeam = async (userId: string, teamId: string) => {
    // 1. Update in local storage
    const store = await import("@/lib/data/store");
    store.updateStoreUser(userId, { team_id: teamId || null });
    
    // 2. Update in Supabase profiles table if active
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        if (supabase) {
          const { error } = await supabase
            .from("profiles")
            .update({ team_id: teamId || null })
            .eq("id", userId);
          if (error) {
            console.error("Error updating user team in Supabase:", (error as Error).message);
          }
        }
      } catch (e: any) {
        console.error("Supabase team assign exception:", e);
      }
    }
    
    triggerToast("User team updated successfully");
    refreshStore();
    loadUsers();
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newTeamId) {
      triggerToast("Please enter email and select team");
      return;
    }
    setCreating(true);

    const defaultName = newName.trim() || ("New Member");
    const tempPassword = newPassword || `Wm!${Math.random().toString(36).slice(-8)}${Date.now()}`;

    const freshUser = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      email: newEmail.trim().toLowerCase(),
      full_name: defaultName,
      bio: "",
      avatar_url: null,
      role: newRole,
      team_id: newTeamId,
      locale: "ar",
      coins_balance: 500,
      reliability_score: 100,
      joined_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      xp: 100,
      badges: ["innovator"],
      frozen: false,
      suspended_until: null,
      internal_notes: "Added via Owner/Admin Onboarding",
      approved: true,
    };

    // ALWAYS save to local storage and update local state immediately so user sees them instantly
    try {
      const raw = localStorage.getItem("wm_db_users") || "[]";
      const parsed = JSON.parse(raw);
      if (!parsed.some((u: any) => u.email?.toLowerCase() === freshUser.email.toLowerCase())) {
        parsed.push(freshUser);
        localStorage.setItem("wm_db_users", JSON.stringify(parsed));
      }
      setDbUsers((prev) => [freshUser as any, ...prev.filter((u) => u.email?.toLowerCase() !== freshUser.email.toLowerCase())]);
      refreshStore();
    } catch (e: any) {
      console.warn("Local storage save error:", e);
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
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
          setDbUsers((prev) => [apiUser as any, ...prev.filter((u) => u.email?.toLowerCase() !== apiUser.email?.toLowerCase())]);
        }
      } catch (err: unknown) {
        console.warn("API sync fallback active:", (err as any)?.message);
      }
    }

    triggerToast("Member pre-authorized successfully");
    setNewEmail("");
    setNewPassword("");
    setNewName("");
    setNewRole("member");
    setNewTeamId("");
    setCreating(false);
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    const confirm = window.confirm(
      `Are you sure you want to delete account ${email}?`
    );
    if (!confirm) return;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      try {
        const res = await fetch("/api/admin/users", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: userId }),
        });
        const data = await res.json();
        if (data.error) {
          triggerToast(`Error: ${data.error}`);
        } else {
          triggerToast("User deleted successfully");
          loadUsers();
        }
      } catch (err: unknown) {
        triggerToast("Server connection error");
      }
    } else {
      const raw = localStorage.getItem("wm_db_users") || "[]";
      const parsed = JSON.parse(raw);
      const filtered = parsed.filter((u: any) => u.id !== userId);
      localStorage.setItem("wm_db_users", JSON.stringify(filtered));
      refreshStore();
      triggerToast("Mock user deleted");
    }
  };

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamNameAr) {
      triggerToast("Please fill in required fields");
      return;
    }

    try {
      createTeam({
        name: newTeamNameAr,
        description: newTeamDescAr,
        lead_id: "",
        icon: newTeamIcon,
        color: newTeamColor,
        capacity: Number(newTeamCapacity),
        visibility: newTeamVisibility,
      } as any);
      triggerToast("Team created successfully");
      setNewTeamNameAr("");
      setNewTeamDescAr("");
      setNewTeamIcon("[DIR]");
      setNewTeamColor("#3B82F6");
      setNewTeamCapacity("10");
      setNewTeamVisibility("public");
      refreshStore();
    } catch (err: unknown) {
      triggerToast("Failed to create team");
    }
  };

  const handleDeleteTeam = (teamId: string) => {
    const confirm = window.confirm(
      "Are you sure you want to delete this team?"
    );
    if (!confirm) return;
    try {
      deleteTeam(teamId);
      triggerToast("Team deleted successfully");
      refreshStore();
    } catch (err: unknown) {
      triggerToast("Failed to delete team");
    }
  };

  const handleUpdateTeamDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;

    try {
      const res = await updateTeam(editingTeam.id, {
        name: editTeamName,
        description: editTeamDesc,
        icon: editTeamIcon,
        color: editTeamColor,
        lead_id: editTeamLeadId || null,
        assistant_lead_id: editTeamAssistantId || null,
        capacity: Number(editTeamCapacity),
        weekly_goals: editTeamWeeklyGoals,
        monthly_goals: editTeamMonthlyGoals,
        active_projects: editTeamActiveProjects,
        kpis: editTeamKpis,
        internal_notes: editTeamInternalNotes,
        visibility: editTeamVisibility,
        recruitment_status: editTeamRecruitment,
        status: editTeamStatus,
      } as any);

      if (res) {
        triggerToast("Team details updated successfully");
        setEditingTeam(null);
        refreshStore();
      } else {
        triggerToast("Failed to update team details");
      }
    } catch (err: any) {
      triggerToast("Server connection error");
    }
  };

  const handleMergeTeamsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mergingTeam || !targetMergeTeamId) return;

    try {
      const res = await fetch("/api/admin/teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merge",
          sourceTeamId: mergingTeam.id,
          targetTeamId: targetMergeTeamId,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        triggerToast("Teams merged and members moved successfully!");
        setMergingTeam(null);
        setTargetMergeTeamId("");
        refreshStore();
      } else {
        triggerToast(data.error || ("Failed to merge teams"));
      }
    } catch {
      triggerToast("Server connection error");
    }
  };

  const handleBulkMoveMembersSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkMoveSourceId || !bulkMoveTargetId) return;
    setBulkMoveLoading(true);

    try {
      const res = await fetch("/api/admin/teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merge",
          sourceTeamId: bulkMoveSourceId,
          targetTeamId: bulkMoveTargetId,
        }),
      });

      if (res.ok) {
        triggerToast("Members bulk-moved successfully!");
        setBulkMoveSourceId("");
        setBulkMoveTargetId("");
        refreshStore();
      } else {
        triggerToast("Failed to bulk move members");
      }
    } catch {
      triggerToast("Server connection error");
    } finally {
      setBulkMoveLoading(false);
    }
  };

  const handleExportTeamData = (team: any) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(team, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `team-${team.id}-export.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerToast("Team data exported successfully");
  };

  const handleSyncAllDbs = async () => {
    const confirm = window.confirm(
      "Are you sure you want to sync all user profiles across all databases?"
    );
    if (!confirm) return;

    setSyncingDbs(true);
    try {
      const res = await fetch("/api/admin/users?action=sync");
      const data = await res.json();
      if (data.success) {
        triggerToast(
          `Sync completed! Synced ${data.count} accounts to Neon and CockroachDB.`
        );
        loadDbReport();
      } else {
        triggerToast(`Error: ${data.error}`);
      }
    } catch (err: unknown) {
      triggerToast("Server connection error");
    } finally {
      setSyncingDbs(false);
    }
  };

  const handleResetAllCloudDbs = async () => {
    const confirm = window.confirm(
      "[!]️ CRITICAL WARNING: Are you sure you want to wipe and rebuild Neon and CockroachDB tables? This will delete all tasks, messages, and ledger history permanently!"
    );
    if (!confirm) return;

    setResettingDbs(true);
    try {
      const res = await fetch("/api/admin/users?action=reset");
      const data = await res.json();
      if (data.success) {
        triggerToast(
          "Cloud databases tables re-initialized and wiped successfully!"
        );
        loadDbReport();
      } else {
        const errMsg = data.errors ? data.errors.join(", ") : data.error;
        triggerToast(`Error: ${errMsg}`);
      }
    } catch (err: unknown) {
      triggerToast("Server connection error");
    } finally {
      setResettingDbs(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle || !courseDesc) return;
    setAddingCourse(true);

    const payload = {
      title: courseTitle,
      description: courseDesc,
      category: courseCategory,
      difficulty: courseDifficulty,
      durationMinutes: courseDuration,
      lessonsCount: courseLessonsCount,
      visibilityScope: courseVisibility,
      targetId: courseVisibility === "all" ? null : courseTargetId,
      rewardCoins: Number(courseRewardCoins) || 0,
      rewardReliability: Number(courseRewardReliability) || 0,
      prerequisites: coursePrereqs,
    };

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      try {
        const res = await fetch("/api/admin/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.error) {
          triggerToast(`Error: ${data.error}`);
        } else {
          triggerToast("Course added successfully");
          addAuditLog(`Added new course: ${courseTitle}`);
          setCourseTitle("");
          setCourseDesc("");
          setCourseVisibility("all");
          setCourseTargetId("");
          setCourseRewardCoins(100);
          setCourseRewardReliability(5);
          setCoursePrereqs([]);
          setExistingCourses(getStoreCourses());
        }
      } catch (err: unknown) {
        triggerToast("Server connection error");
      } finally {
        setAddingCourse(false);
      }
    } else {
      // Mock mode
      const store = await import("@/lib/data/store");
      store.createStoreCourse({
        title: courseTitle,
        description: courseDesc,
        category: courseCategory,
        difficulty: courseDifficulty,
        duration_minutes: courseDuration,
        lessons_count: courseLessonsCount,
        thumbnail_url: null,
        visibility_scope: courseVisibility,
        target_id: courseVisibility === "all" ? null : courseTargetId,
        reward_coins: Number(courseRewardCoins) || 0,
        reward_reliability: Number(courseRewardReliability) || 0,
        prerequisites: coursePrereqs,
      } as any);
      triggerToast("Mock course added");
      addAuditLog(`Added new mock course: ${courseTitle}`);
      setCourseTitle("");
      setCourseDesc("");
      setCourseVisibility("all");
      setCourseTargetId("");
      setCourseRewardCoins(100);
      setCourseRewardReliability(5);
      setCoursePrereqs([]);
      setExistingCourses(getStoreCourses());
      setAddingCourse(false);
    }
  };

  const handleDeleteCourse = async (courseId: string, courseTitle: string) => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (url && key) {
      try {
        const resSupabase = await fetch(`/api/marketplace?courseId=${courseId}`, {
          method: "DELETE",
        });
        const dataSupabase = await resSupabase.json();
        if (dataSupabase.error) {
          triggerToast(`Error deleting course from Supabase: ${dataSupabase.error}`);
          return;
        }

        const resCockroach = await fetch(`/api/admin/courses?id=${courseId}`, {
          method: "DELETE",
        });
        const dataCockroach = await resCockroach.json();
        if (dataCockroach.error) {
          triggerToast(`Error deleting course from CockroachDB: ${dataCockroach.error}`);
          return;
        }
      } catch (err: unknown) {
        triggerToast("Server connection error deleting course");
        return;
      }
    }

    const store = await import("@/lib/data/store");
    store.deleteStoreCourse(courseId);

    triggerToast("Course deleted successfully");
    addAuditLog(`Deleted published course: ${courseTitle}`);
    setExistingCourses(store.getStoreCourses());
  };

  const handleBroadcastNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle || !notifBody) return;
    setSendingNotif(true);

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      try {
        const res = await fetch("/api/admin/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: notifTitle,
            titleEn: notifTitleEn,
            body: notifBody,
            bodyEn: notifBodyEn,
            category: notifCategory,
            link: notifLink,
          }),
        });
        const data = await res.json();
        if (data.error) {
          triggerToast(`Error: ${data.error}`);
        } else {
          triggerToast(
            `Notification sent successfully to ${data.recipientsCount} users!`
          );
          setNotifTitle("");
          setNotifTitleEn("");
          setNotifBody("");
          setNotifBodyEn("");
          setNotifLink("");
        }
      } catch (err: unknown) {
        triggerToast("Server connection error");
      } finally {
        setSendingNotif(false);
      }
    } else {
      // Mock mode: broadcast to all mock users
      const store = await import("@/lib/data/store");
      const mockUsers = store.getStoreUsers();
      mockUsers.forEach((u) => {
        store.createStoreNotification(u.id, notifCategory as any, notifTitle, notifBody, notifLink);
      });
      triggerToast("Mock notifications broadcasted");
      setNotifTitle("");
      setNotifTitleEn("");
      setNotifBody("");
      setNotifBodyEn("");
      setNotifLink("");
      setSendingNotif(false);
    }
  };

  useEffect(() => {
    if (season) {
      setSeasonGoal(season.goal_coins);
    }
  }, [season]);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(null);
    }, 4000);
  };

  const handleUpdateRole = (userId: string, newRole: Role) => {
    const original = users.find(u => u.id === userId);
    if (!original) return;

    if (userId === user?.id && newRole !== "super_admin") {
      const confirmDowngrade = window.confirm(
        "You are downgrading your own permissions! You will lose access to this page. Do you want to proceed?"
      );
      if (!confirmDowngrade) return;
    }

    updateStoreUser(userId, { role: newRole });
    refreshStore();
    triggerToast(
      `Role of ${original.full_name} updated to ${newRole}`
    );
  };

  const handleResetPassword = (userId: string, fullName: string) => {
    triggerToast(
      `Direct password reset is not currently available. Please manage it via the Supabase dashboard.`
    );
  };

  // Save edited personal details, role, and team
  const handleSaveMgmtProfile = async () => {
    if (!mgmtUser) return;
    const updates = {
      full_name: editFullName.trim(),
      bio: editBio.trim(),
      team_id: editTeamId || null,
      secondary_teams: editSecondaryTeams,
      role: editRole,
    };
    
    // Call local update
    const store = await import("@/lib/data/store");
    store.updateStoreUser(mgmtUser.id, updates);
    
    // Sync to databases if live
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      try {
        await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: mgmtUser.id,
            fullName: editFullName.trim(),
            role: editRole,
            teamId: editTeamId || null,
            secondaryTeams: editSecondaryTeams
          })
        });
      } catch (e: any) {
        console.error(e);
      }
    }
    
    refreshStore();
    loadUsers();
    setMgmtUser((prev: any) => prev ? { ...prev, ...updates } : null);
    triggerToast("Member details updated successfully");
  };

  // Adjust member statistics: Add/Remove Coins, Add/Remove XP
  const handleMgmtAdjustEconomy = async (type: "coins" | "xp", action: "add" | "deduct") => {
    if (!mgmtUser) return;
    const inputVal = type === "coins" ? coinAdj : xpAdj;
    const amount = Number(inputVal);
    if (isNaN(amount) || amount <= 0) {
      triggerToast("Please enter a valid amount");
      return;
    }
    
    const finalAmount = action === "add" ? amount : -amount;
    const storeObj = await import("@/lib/data/store");
    
    if (type === "coins") {
      storeObj.addStoreCoinEntry(
        mgmtUser.id,
        finalAmount,
        "manual_admin",
        null,
        "Manual admin adjustment"
      );
      setCoinAdj("");
    } else {
      const currentXp = mgmtUser.xp || 0;
      const newXp = Math.max(0, currentXp + finalAmount);
      storeObj.updateStoreUser(mgmtUser.id, { xp: newXp } as any);
      setXpAdj("");
    }
    
    refreshStore();
    loadUsers();
    
    // Update local modal user
    const updatedUsersList = storeObj.getStoreUsers();
    const updatedUser = updatedUsersList.find(u => u.id === mgmtUser.id);
    if (updatedUser) setMgmtUser(updatedUser);
    
    triggerToast(
      "Statistics adjusted successfully"
    );
  };

  // Freeze/Reactivate account
  const handleToggleFreeze = async () => {
    if (!mgmtUser) return;
    const nextFrozen = !mgmtUser.frozen;
    const storeObj = await import("@/lib/data/store");
    storeObj.updateStoreUser(mgmtUser.id, { frozen: nextFrozen } as any);
    refreshStore();
    loadUsers();
    setMgmtUser((prev: any) => prev ? { ...prev, frozen: nextFrozen } : null);
    triggerToast(
      (nextFrozen ? "Account frozen successfully" : "Account reactivated")
    );
  };

  // Temporarily suspend member until a date
  const handleSetSuspension = async (days: number | null) => {
    if (!mgmtUser) return;
    let untilDate: string | null = null;
    if (days !== null) {
      untilDate = new Date(Date.now() + days * 86400000).toISOString();
      setSuspendDate(untilDate.slice(0, 10));
    } else if (suspendDate) {
      untilDate = new Date(suspendDate).toISOString();
    }
    
    const storeObj = await import("@/lib/data/store");
    storeObj.updateStoreUser(mgmtUser.id, { suspended_until: untilDate } as any);
    refreshStore();
    loadUsers();
    setMgmtUser((prev: any) => prev ? { ...prev, suspended_until: untilDate } : null);
    triggerToast(
      (untilDate ? "Member suspended successfully" : "Suspension cleared")
    );
  };

  // Reset platform stats
  const handleResetMgmtStats = async () => {
    if (!mgmtUser) return;
    const confirm = window.confirm(
      "Are you sure you want to reset this member's statistics? This clears coins, reliability score, and XP."
    );
    if (!confirm) return;
    
    const storeObj = await import("@/lib/data/store");
    storeObj.updateStoreUser(mgmtUser.id, {
      coins_balance: 0,
      reliability_score: 100,
      xp: 0,
      badges: [],
      internal_notes: ""
    } as any);
    
    refreshStore();
    loadUsers();
    setMgmtUser((prev: any) => prev ? {
      ...prev,
      coins_balance: 0,
      reliability_score: 100,
      xp: 0,
      badges: [],
      internal_notes: ""
    } : null);
    setInternalNoteText("");
    setSelectedBadges([]);
    triggerToast("Member statistics reset successfully");
  };

  // Save Internal Notes
  const handleSaveInternalNote = async () => {
    if (!mgmtUser) return;
    const storeObj = await import("@/lib/data/store");
    storeObj.updateStoreUser(mgmtUser.id, { internal_notes: internalNoteText.trim() } as any);
    refreshStore();
    loadUsers();
    setMgmtUser((prev: any) => prev ? { ...prev, internal_notes: internalNoteText.trim() } : null);
    triggerToast("Internal note saved successfully");
  };

  // Send Direct Notification
  const handleSendDirectNotif = async () => {
    if (!mgmtUser || !directTitle || !directBody) return;
    
    const storeObj = await import("@/lib/data/store");
    storeObj.createStoreNotification(mgmtUser.id, "system", directTitle, directBody, "/notifications");
    
    setDirectTitle("");
    setDirectBody("");
    triggerToast("Direct notification sent successfully");
  };

  // Toggle badge assignment
  const handleToggleBadge = async (badgeCode: string) => {
    if (!mgmtUser) return;
    const currentBadges = mgmtUser.badges || [];
    let updatedBadges: string[];
    if (currentBadges.includes(badgeCode)) {
      updatedBadges = currentBadges.filter((b: string) => b !== badgeCode);
    } else {
      updatedBadges = [...currentBadges, badgeCode];
    }
    
    const storeObj = await import("@/lib/data/store");
    storeObj.updateStoreUser(mgmtUser.id, { badges: updatedBadges } as any);
    refreshStore();
    loadUsers();
    setMgmtUser((prev: any) => prev ? { ...prev, badges: updatedBadges } : null);
    setSelectedBadges(updatedBadges);
    triggerToast("Badges updated successfully");
  };

  const handleExportBackup = () => {
    const backup = {
      users: localStorage.getItem("wm_db_users"),
      tasks: localStorage.getItem("wm_db_tasks"),
      notifications: localStorage.getItem("wm_db_notifications"),
      ledger: localStorage.getItem("wm_db_ledger"),
      season: localStorage.getItem("wm_db_season"),
      comments: localStorage.getItem("wm_db_comments"),
      attachments: localStorage.getItem("wm_db_attachments"),
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `way_makers_backup_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerToast(
      "Database backup exported successfully"
    );
  };

  const handleRestoreDefaults = () => {
    const confirm = window.confirm(
      "Are you sure you want to reset all platform data? All customized changes will be lost."
    );
    if (!confirm) return;

    localStorage.removeItem("wm_db_users");
    localStorage.removeItem("wm_db_tasks");
    localStorage.removeItem("wm_db_notifications");
    localStorage.removeItem("wm_db_ledger");
    localStorage.removeItem("wm_db_season");
    localStorage.removeItem("wm_db_comments");
    localStorage.removeItem("wm_db_attachments");
    
    window.location.reload();
  };

  const handleUpdateSeasonGoal = () => {
    const seasonData = localStorage.getItem("wm_db_season");
    if (seasonData) {
      const parsed = JSON.parse(seasonData);
      parsed.goal_coins = seasonGoal;
      localStorage.setItem("wm_db_season", JSON.stringify(parsed));
      refreshStore();
      triggerToast(
        "Season goal updated successfully"
      );
    }
  };

  const handleResetEconomy = () => {
    const confirm = window.confirm(
      "Warning: This will clear the coin balance and ledger history for all users. Do you want to proceed?"
    );
    if (!confirm) return;

    const usersData = localStorage.getItem("wm_db_users");
    if (usersData) {
      const parsed = JSON.parse(usersData);
      const updated = parsed.map((u: any) => ({ ...u, coins_balance: 0 }));
      localStorage.setItem("wm_db_users", JSON.stringify(updated));
    }

    const seasonData = localStorage.getItem("wm_db_season");
    if (seasonData) {
      const parsed = JSON.parse(seasonData);
      parsed.collected_coins = 0;
      localStorage.setItem("wm_db_season", JSON.stringify(parsed));
    }

    localStorage.setItem("wm_db_ledger", JSON.stringify([]));
    refreshStore();
    triggerToast(
      "Economy has been reset successfully"
    );
  };

  const loadOwnerLedger = useCallback(async () => {
    if (!isOwner) return;
    setLoadingLedger(true);
    try {
      const res = await fetch("/api/admin/coins");
      const data = await res.json();
      if (data.auditLogs) {
        setOwnerLedger(data.auditLogs);
      }
    } catch (err: any) {
      console.error("Error loading owner ledger:", err);
    } finally {
      setLoadingLedger(false);
    }
  }, [isOwner]);

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !adjActionType || !adjAmount) return;
    setAdjLoading(true);

    try {
      const res = await fetch("/api/admin/coins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedUser.id,
          actionType: adjActionType,
          amount: adjAmount,
          reason: adjReason,
        }),
      });

      const data = await res.json();
      if (data.error) {
        triggerToast(`Error: ${data.error}`);
      } else {
        triggerToast(
          `Balance adjusted successfully for ${selectedUser.full_name}`
        );
        setSelectedUser(null);
        setAdjAmount("");
        setAdjReason("");
        loadUsers(); // refresh members list
        loadOwnerLedger(); // refresh manual ledger history
      }
    } catch (err: any) {
      triggerToast("Server connection error");
    } finally {
      setAdjLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "currency" && isOwner) {
      loadOwnerLedger();
    }
  }, [activeTab, isOwner, loadOwnerLedger]);

  // Non-admin users see a restricted message
  if (user && user.role !== "admin" && user.role !== "super_admin" && user.role !== "owner") {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <h2 className="text-2xl font-bold text-ink">{t("admin.title")}</h2>
        <Card>
          <CardBody className="text-center py-12">
            <p className="text-lg text-ink-muted">{t("admin.restricted")}</p>
            <Button href="/" variant="outline" className="mt-4">
              {t("nav.backToDashboard")}
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  const ADMIN_SECTIONS = [
    { key: "users", icon: "[GRP]", count: hasSupabase ? dbUsers.length : users.length },
    { key: "teams", icon: "[ORG]", count: teams.length },
    { key: "courses", icon: "[LIB]", count: existingCourses.length },
    { key: "tasks", icon: "[LIST]", count: tasks.length },
    { key: "seasons", icon: "[WIN]", count: 1 },
    { key: "reports", icon: "[STAT]", count: null },
  ] as const;

  // Real Accessibility Audit Scan
  const handleRunAudit = () => {
    setIsAuditing(true);
    setTimeout(() => {
      const results: AuditResult = { headings: [], issues: [] };

      // 1. Heading hierarchy scan
      const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"));
      results.headings = headings.map(h => ({
        tag: h.tagName.toLowerCase(),
        text: h.textContent || ""
      }));

      const h1Count = headings.filter(h => h.tagName === "H1").length;
      if (h1Count === 0) {
        results.issues.push({ category: "headings", type: "error", msg: "Heading 1 (H1) missing on this page. All pages should have exactly one H1." });
      } else if (h1Count > 1) {
        results.issues.push({ category: "headings", type: "warning", msg: "Multiple H1 headings detected. It is recommended to use only one H1 for optimal screen reader compatibility." });
      }

      let prevLevel = 0;
      headings.forEach(h => {
        const level = parseInt(h.tagName.substring(1));
        if (prevLevel && level - prevLevel > 1) {
          results.issues.push({
            category: "headings",
            type: "warning",
            msg: `Heading hierarchy skip detected: H${prevLevel} skipped directly to H${level} on "${h.textContent?.substring(0, 25)}..."`
          });
        }
        prevLevel = level;
      });

      // 2. ARIA / Labels check
      const inputs = Array.from(document.querySelectorAll("input, select, textarea"));
      inputs.forEach(input => {
        const id = input.getAttribute("id");
        const ariaLabel = input.getAttribute("aria-label");
        const ariaLabelledBy = input.getAttribute("aria-labelledby");
        
        let hasLabel = !!(ariaLabel || ariaLabelledBy);
        if (id) {
          const label = document.querySelector(`label[for="${id}"]`);
          if (label) hasLabel = true;
        }
        
        if (!hasLabel) {
          results.issues.push({
            category: "aria",
            type: "error",
            msg: `Input element missing descriptive label or identifier attribute. (Placeholder: "${input.getAttribute("placeholder") || "none"}")`
          });
        }
      });

      // 3. Landmark structures check
      const mainLandmark = document.querySelector("main");
      const navLandmark = document.querySelector("nav");
      const headerLandmark = document.querySelector("header");
      const footerLandmark = document.querySelector("footer");

      if (!mainLandmark) results.issues.push({ category: "landmarks", type: "error", msg: "Semantic <main> landmark missing. Screen readers rely on this to locate primary content." });
      if (!navLandmark) results.issues.push({ category: "landmarks", type: "warning", msg: "Semantic <nav> landmark missing. Screen readers use this for navigating pages." });
      if (!headerLandmark) results.issues.push({ category: "landmarks", type: "warning", msg: "Semantic <header> landmark missing." });
      if (!footerLandmark) results.issues.push({ category: "landmarks", type: "warning", msg: "Semantic <footer> landmark missing." });

      // 4. Missing Alt attributes
      const imgs = Array.from(document.querySelectorAll("img"));
      imgs.forEach(img => {
        if (!img.hasAttribute("alt")) {
          results.issues.push({
            category: "labels",
            type: "error",
            msg: `Image is missing an alt attribute: "${img.getAttribute("src")?.substring(0, 30)}..."`
          });
        }
      });

      // 5. Skip links check
      const skipLink = document.querySelector('a[href^="#"]');
      if (!skipLink) {
        results.issues.push({ category: "focus", type: "warning", msg: "No skip link detected. A skip link is highly recommended for keyboard users." });
      }

      setAuditResults(results);
      setIsAuditing(false);
    }, 800);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page Header */}
      <PageHeader
        title={t("admin.title")}
        description={t("admin.subtitle")}
        breadcrumbs={[{ label: t("admin.title") }]}
        actions={
          <div className="flex gap-2">
            <Button
              variant={activeTab === "overview" ? "primary" : "outline"}
              onClick={() => setActiveTab("overview")}
              size="sm"
            >
              {"Overview"}
            </Button>
            <Button
              variant={activeTab === "audit" ? "primary" : "outline"}
              onClick={() => setActiveTab("audit")}
              size="sm"
            >
              {"A11y Audit"}
            </Button>
            <Link href="/admin/pending-requests">
              <Button
                variant="outline"
                size="sm"
              >
                 {"Pending Requests"}
              </Button>
            </Link>
            <Link href="/admin/registered-members">
              <Button
                variant="outline"
                size="sm"
              >
                [GRP] {"Registered Members"}
              </Button>
            </Link>
            <Button
              variant={activeTab === "settings" ? "primary" : "outline"}
              onClick={() => setActiveTab("settings")}
              size="sm"
            >
              {"General Settings"}
            </Button>
            {(user?.role === "super_admin" || user?.role === "owner") && (
              <Button
                variant={activeTab === "super_admin" ? "primary" : "outline"}
                onClick={() => setActiveTab("super_admin")}
                size="sm"
              >
                Owner Controls & Member Onboarding
              </Button>
            )}
            {isOwner && (
              <Button
                variant={activeTab === "currency" ? "primary" : "outline"}
                onClick={() => {
                  setActiveTab("currency");
                  loadOwnerLedger();
                }}
                size="sm"
              >
                Currency Management
              </Button>
            )}
            {(user?.role === "admin" || user?.role === "super_admin" || user?.role === "owner") && (
              <>
                <Button
                  variant={activeTab === "teams" ? "primary" : "outline"}
                  onClick={() => setActiveTab("teams")}
                  size="sm"
                >
                  {"Teams Management"}
                </Button>
                <Button
                  variant={activeTab === "services" ? "primary" : "outline"}
                  onClick={() => setActiveTab("services")}
                  size="sm"
                >
                  {"Services Management"}
                </Button>
                <Button
                  variant={activeTab === "export" ? "primary" : "outline"}
                  onClick={() => setActiveTab("export")}
                  size="sm"
                >
                  {"Data Export"}
                </Button>
                <Button
                  variant={activeTab === "system-audit" ? "primary" : "outline"}
                  onClick={() => setActiveTab("system-audit")}
                  size="sm"
                >
                  {"System Integrity"}
                </Button>
                <Button
                  variant={activeTab === "learning" ? "primary" : "outline"}
                  onClick={() => setActiveTab("learning")}
                  size="sm"
                >
                  {"Learning Management"}
                </Button>
                <Button
                  variant={activeTab === "moderation" ? "primary" : "outline"}
                  onClick={() => setActiveTab("moderation")}
                  size="sm"
                >
                  {"Content Moderation"}
                </Button>
                <Link href="/admin/ai-assistant">
                  <Button variant="secondary" size="sm" className="bg-brand/10 text-brand border-brand/20 shadow-sm shadow-brand/10 font-bold flex items-center gap-2">
                    <span className="text-lg">🤖</span> {"AI Assistant"}
                  </Button>
                </Link>
              </>
            )}
          </div>
        }
      />

      {/* Toast Notification Banner */}
      {toastMsg && (
        <div
          className="p-4 rounded-xl border flex items-center justify-between transition-all bg-brand/10 border-brand/20 text-brand"
          role="alert"
        >
          <span className="font-semibold text-xs">{toastMsg}</span>
          <button
            onClick={() => setToastMsg(null)}
            className="text-[10px] uppercase font-bold hover:underline focus:outline-none"
          >
            {"Dismiss"}
          </button>
        </div>
      )}

      {/* TAB: Overview */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ADMIN_SECTIONS.map((section) => (
              <Card key={section.key}>
                <CardBody className="flex items-center gap-3">
                  <span className="text-3xl" aria-hidden="true">
                    {section.icon}
                  </span>
                  <div className="min-w-0 flex-1 text-start">
                    <p className="font-semibold text-ink">
                      {t(`admin.${section.key}`) || section.key.toUpperCase()}
                    </p>
                    {section.count !== null && (
                      <p className="text-xs text-ink-muted">
                        {section.count} {"records available"}
                      </p>
                    )}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>

          {/* AI Assistant Prominent Banner */}
          <Card className="border-brand/40 shadow-sm shadow-brand/10 bg-brand/5">
            <CardBody className="flex flex-col sm:flex-row items-center justify-between p-6 gap-6">
              <div className="flex items-center gap-4 text-start">
                <div className="text-4xl">🤖</div>
                <div>
                  <h3 className="font-bold text-lg text-ink">Smart AI Assistant</h3>
                  <p className="text-sm text-ink-muted">Manage the platform, send notifications, distribute rewards, and moderate courses via natural language.</p>
                </div>
              </div>
              <Link href="/admin/ai-assistant" className="shrink-0">
                <Button variant="primary" className="shadow-md shadow-brand/20 font-bold px-6">
                  Launch AI Assistant ✨
                </Button>
              </Link>
            </CardBody>
          </Card>

          {/* Members & Applications Quick Links Cards */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="hover:border-brand/40 transition-all">
              <CardBody className="flex flex-col justify-between h-full p-6 text-start space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl"></span>
                    <div>
                      <h3 className="font-bold text-ink text-base">
                        {"Pending Membership Requests"}
                      </h3>
                      <p className="text-xs text-ink-subtle">
                        {"Review and approve pending applications"}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {"New membership applications are waiting for admin review. Accounts remain inactive until approved."}
                  </p>
                </div>
                <div className="pt-2">
                  <Link href="/admin/pending-requests">
                    <Button variant="primary" size="sm">
                      [SCH] {"Go to Pending Requests"}
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>

            <Card className="hover:border-brand/40 transition-all">
              <CardBody className="flex flex-col justify-between h-full p-6 text-start space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">[GRP]</span>
                    <div>
                      <h3 className="font-bold text-ink text-base">
                        {"Registered Members Management"}
                      </h3>
                      <p className="text-xs text-ink-subtle">
                        {"Control profiles, balances, and badges"}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {"View all approved platform members, adjust coins/XP, assign contribution badges, and freeze/suspend accounts."}
                  </p>
                </div>
                <div className="pt-2">
                  <Link href="/admin/registered-members">
                    <Button variant="outline" size="sm">
                      [SCH] {"Go to Member Management"}
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Pending Course Proposals Card */}
          <Card>
            <CardHeader
              title={"Proposed Course Submissions Pending Review [NOTE]"}
              description={"Review member-submitted courses and approve them for public access."}
            />
            <CardBody>
              <div className="py-8 text-center space-y-4">
                <p className="text-ink-subtle text-sm">
                  Course moderation has been moved to the new AI-Assisted Dashboard.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <Link href="/admin/courses">
                    <Button variant="primary">
                      [AI] {"Go to Course Review Dashboard"}
                    </Button>
                  </Link>
                  <Link href="/admin/reports">
                    <Button variant="secondary" className="bg-brand/10 text-brand">
                      [REPORTS] {"Student Course Reports"}
                    </Button>
                  </Link>
                  <Link href="/admin/ai-assistant">
                    <Button variant="outline" className="border-brand/20 text-brand">
                      [AI] {"Smart Admin Assistant"}
                    </Button>
                  </Link>
                </div>
              </div>
              {/* Approved/Published Courses Table */}
              <div className="mt-8 pt-6 border-t border-surface-border">
                <h4 className="font-bold text-ink text-sm mb-3">
                  [EDU] {"Currently Published Courses"}
                </h4>
                {existingCourses.filter(c => c.status === "approved").length === 0 ? (
                  <p className="text-xs text-ink-subtle italic py-2">
                    {"No published courses yet."}
                  </p>
                ) : (
                  <div className="rounded-xl border border-surface-border overflow-hidden">
                    <table className="w-full text-xs text-ink-muted">
                      <thead>
                        <tr className="border-b border-surface-border bg-surface-subtle">
                          <th className="py-2.5 px-4 text-start">{"Title"}</th>
                          <th className="py-2.5 px-4 text-start">{"Category"}</th>
                          <th className="py-2.5 px-4 text-center">{"Level"}</th>
                          <th className="py-2.5 px-4 text-end">{"Actions"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {existingCourses.filter(c => c.status === "approved").map((c) => (
                          <tr key={c.id} className="border-b border-surface-border/50 hover:bg-surface-subtle/10">
                            <td className="py-2.5 px-4 text-start font-medium text-ink truncate max-w-[200px]">
                              {c.title}
                            </td>
                            <td className="py-2.5 px-4 text-start">{c.category}</td>
                            <td className="py-2.5 px-4 text-center capitalize">{c.difficulty || c.skill_level}</td>
                            <td className="py-2.5 px-4 text-end">
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm("Are you sure you want to delete this course permanently?")) {
                                    handleDeleteCourse(c.id, c.title);
                                  }
                                }}
                                className="text-danger hover:underline font-semibold"
                              >
                                {"Delete"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* TAB: General Settings (Google Drive & Task Storage Settings) */}
      {activeTab === "settings" && (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={"Google Drive & Task Storage Settings [SAVE]"}
              description={"Configure default target storage destinations for task uploads and manage Google Drive integration."}
            />
            <CardBody className="space-y-6 text-start">
              {loadingDriveConfig ? (
                <p className="text-center py-6 text-ink-muted">{"Loading storage settings..."}</p>
              ) : (
                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-3 uppercase tracking-wide">
                      {"Active Storage Destination"}
                    </label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => handleSaveDriveConfig(driveEnabled, "r2")}
                        className={`p-4 rounded-xl border text-center space-y-2 focus:outline-none transition-all ${
                          storageDest === "r2" ? "bg-brand/10 border-brand text-brand ring-2 ring-brand/20 shadow-sm" : "bg-surface-subtle/50 border-surface-border text-ink-muted hover:bg-surface-subtle/80"
                        }`}
                      >
                        <span className="block text-2xl">[PKG]</span>
                        <span className="block font-bold text-xs">{"Cloudflare R2 (Direct)"}</span>
                        <span className="block text-[10px] text-ink-subtle">{"Uploads files directly to R2 bucket"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveDriveConfig(driveEnabled, "google_drive")}
                        className={`p-4 rounded-xl border text-center space-y-2 focus:outline-none transition-all ${
                          storageDest === "google_drive" ? "bg-brand/10 border-brand text-brand ring-2 ring-brand/20 shadow-sm" : "bg-surface-subtle/50 border-surface-border text-ink-muted hover:bg-surface-subtle/80"
                        }`}
                      >
                        <span className="block text-2xl">[DIR]</span>
                        <span className="block font-bold text-xs">{"Google Drive (Team folders)"}</span>
                        <span className="block text-[10px] text-ink-subtle">{"Redirects members to team folders and link submission"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl border border-surface-border bg-surface-subtle/30">
                    <div>
                      <h4 className="text-sm font-semibold text-ink">{"Google Drive Integration Status"}</h4>
                      <p className="text-[10px] text-ink-subtle">{"Globally enable or disable Google Drive feature flags"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveDriveConfig(!driveEnabled, storageDest)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        driveEnabled
                          ? "bg-success/15 hover:bg-success/20 text-success border border-success/30"
                          : "bg-danger/15 hover:bg-danger/20 text-danger border border-danger/30"
                      }`}
                    >
                      {driveEnabled ? ("Active (Enabled)") : ("Disabled")}
                    </button>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={"Team Google Drive Folders Settings [DIR]"}
              description={"Configure and update Google Drive folder links for each active team."}
            />
            <CardBody className="space-y-4 text-start">
              {teams.length === 0 ? (
                <p className="text-center py-6 text-xs text-ink-muted">{"No teams available."}</p>
              ) : (
                <div className="divide-y divide-surface-border">
                  {teams.map((team) => {
                    return (
                      <div key={team.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <h4 className="text-sm font-bold text-ink">{team.name}</h4>
                          <p className="text-[10px] text-ink-subtle">
                            {`Team ID: ${team.id}`}
                          </p>
                        </div>
                        <div className="flex-1 max-w-md">
                          <TeamDriveConfigInput
                            teamId={team.id}
                            initialUrl={team.drive_folder_url || ""}
                            triggerToast={triggerToast}
                            refreshStore={refreshStore}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* TAB: Accessibility Audit Mode */}
      {activeTab === "audit" && (
        <div className="space-y-6 text-start">
          <Card>
            <CardHeader
              title={"Accessibility Audit Mode"}
              description={"Scans the active DOM of the application to evaluate ARIA landmarks, heading structures, missing labels, and focus indicators."}
            />
            <CardBody className="flex flex-col items-center py-6 gap-3">
              <Button onClick={handleRunAudit} loading={isAuditing} className="px-6">
                {"Run Accessibility Scan"}
              </Button>

              {isAuditing && (
                <p className="text-xs text-ink-subtle animate-pulse">
                  {"Crawling current page DOM structure..."}
                </p>
              )}
            </CardBody>
          </Card>

          {/* Audit Results Panel */}
          {auditResults && (
            <div className="grid gap-6 md:grid-cols-3">
              {/* Heading hierarchy */}
              <Card className="md:col-span-1">
                <CardHeader
                  title={"Heading Hierarchy Map"}
                  className="py-3 border-b border-surface-border"
                />
                <CardBody className="p-3">
                  {auditResults.headings.length === 0 ? (
                    <p className="text-xs text-ink-subtle italic">{"No headings found."}</p>
                  ) : (
                    <ul className="space-y-1.5 font-mono text-[10px]" role="list">
                      {auditResults.headings.map((h, hIdx) => (
                        <li key={hIdx} className="flex gap-2 p-1.5 rounded bg-surface-subtle/50">
                          <span className="font-bold text-brand uppercase">{h.tag}</span>
                          <span className="truncate text-ink-muted">"{h.text.substring(0, 20)}"</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>

              {/* Detected issues list */}
              <Card className="md:col-span-2">
                <CardHeader
                  title={"Issues & Warnings Details"}
                  action={
                    <Badge tone={auditResults.issues.filter(i => i.type === "error").length > 0 ? "danger" : "success"} className="text-[10px]">
                      {auditResults.issues.length} {"warnings"}
                    </Badge>
                  }
                  className="py-3 border-b border-surface-border"
                />
                <CardBody className="p-3">
                  {auditResults.issues.length === 0 ? (
                    <div className="text-center py-6 space-y-1">
                      <span className="block text-3xl"></span>
                      <p className="text-xs font-bold text-success">{"No accessibility violations detected!"}</p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-surface-border" role="list">
                      {auditResults.issues.map((issue, idx) => (
                        <li key={idx} className="py-2.5 flex items-start gap-2.5 text-xs text-start">
                          <Badge tone={issue.type === "error" ? "danger" : "warning"} className="text-[8px] uppercase tracking-wide py-0 px-1 shrink-0 mt-0.5">
                            {issue.type}
                          </Badge>
                          <div className="min-w-0 flex-1 leading-relaxed">
                            <span className="block font-semibold text-ink-muted text-[10px] uppercase tracking-wider mb-0.5">{issue.category}</span>
                            <p className="text-ink font-medium">{issue.msg}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>
            </div>
          )}

          {/* Community Post Edits History Card */}
          <Card className="mt-6">
            <CardHeader
              title={"Community Post Edit History"}
              description={"Archived original and modified content of edited posts for moderation audit."}
            />
            <CardBody className="overflow-x-auto">
              {loadingEdits ? (
                <div className="text-center py-6 text-xs text-ink-subtle animate-pulse">
                  {"Loading edit history..."}
                </div>
              ) : postEdits.length === 0 ? (
                <div className="text-center py-6 text-xs text-ink-subtle italic">
                  {"No edit history recorded yet."}
                </div>
              ) : (
                <table className="min-w-full divide-y divide-surface-border text-xs text-start">
                  <thead>
                    <tr className="text-ink-subtle border-b border-surface-border">
                      <th className="py-2.5 font-semibold text-start">{"Editor"}</th>
                      <th className="py-2.5 font-semibold text-start">{"Original Body"}</th>
                      <th className="py-2.5 font-semibold text-start">{"Edited Body"}</th>
                      <th className="py-2.5 font-semibold text-start">{"Edited At"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border/50">
                    {postEdits.map((edit) => (
                      <tr key={edit.id} className="hover:bg-surface-subtle/30">
                        <td className="py-2.5 font-medium text-ink">{edit.editor_name}</td>
                        <td className="py-2.5 text-ink-muted whitespace-pre-wrap max-w-xs truncate">{edit.original_body}</td>
                        <td className="py-2.5 text-success whitespace-pre-wrap max-w-xs truncate">{edit.edited_body}</td>
                        <td className="py-2.5 text-ink-subtle">
                          {new Date(edit.edited_at).toLocaleString("en-US")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* TAB: Super Admin Controls */}
      {activeTab === "super_admin" && (user?.role === "super_admin" || user?.role === "owner") && (
        <div className="space-y-6 text-start">
          {/* Pre-authorized Member Registration Section */}
          <Card className="border-2 border-brand/30 shadow-lg bg-surface/90">
            <CardHeader
              title="Pre-Authorized Member Registration (Direct Onboarding)"
              description="Add an authorized email, full name, role, and assigned team to the database. Once registered, the user can visit the login wizard, select their team, and create their own password securely."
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
                        ...teams.map((t) => ({ value: t.id, label: `${(t as any).name_en || t.name} (${t.recruitment_status === "closed" ? "Closed" : "Open"})` }))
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
                      onChange={(val) => setNewRole(val as Role)}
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

          {/* User Management Section */}
          <Card>
            <CardHeader
              title={"User & Role Management"}
              description={"Change system permissions (RBAC) and reset authentication passwords."}
            />
            <CardBody className="overflow-x-auto">
              <table className="min-w-full divide-y divide-surface-border text-xs">
                <thead>
                  <tr className="text-ink-subtle border-b border-surface-border">
                    <th className="py-3 text-start font-semibold">{"User"}</th>
                    <th className="py-3 text-center font-semibold">{"Current Role"}</th>
                    <th className="py-3 text-center font-semibold">{"Coins Balance"}</th>
                    <th className="py-3 text-center font-semibold">{"Reliability"}</th>
                    <th className="py-3 text-center font-semibold">{"Change Role"}</th>
                    <th className="py-3 text-end font-semibold">{"Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-surface-subtle/30 text-ink animate-fade-in">
                      <td className="py-3 font-medium flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-brand/10 text-brand flex items-center justify-center font-bold">
                          {u.avatar_url ? (
                            <img src={u.avatar_url} alt={u.full_name || "User Avatar"} className="h-full w-full rounded-full object-cover" />
                          ) : (
                            u.full_name[0]
                          )}
                        </div>
                        <div>
                          <p className="font-semibold">{u.full_name}</p>
                          <p className="text-[10px] text-ink-subtle">{u.email}</p>
                        </div>
                      </td>
                      <td className="py-3 text-center">
                        <Badge tone={u.role === "super_admin" ? "danger" : u.role === "admin" ? "warning" : u.role === "team_lead" ? "info" : "success"} className="text-[10px]">
                          {u.role === "super_admin" ? ("Owner") : u.role === "admin" ? ("Admin") : u.role === "team_lead" ? ("Team Lead") : ("Member")}
                        </Badge>
                      </td>
                      <td className="py-3 text-center font-bold text-success">
                        🪙 {u.coins_balance}
                      </td>
                      <td className="py-3 text-center font-semibold">
                        {u.reliability_score}%
                      </td>
                      <td className="py-3 text-center">
                        <AccessibleSelect
                          aria-label="Change Role"
                          value={u.role}
                          onChange={(val) => handleUpdateRole(u.id, val as Role)}
                          disabled={u.id === user.id}
                          className="min-w-[120px]"
                          options={[
                            { value: "super_admin", label: "Super Admin" },
                            { value: "admin", label: "Admin" },
                            { value: "team_lead", label: "Team Lead" },
                            { value: "member", label: "Member" }
                          ]}
                        />
                      </td>
                      <td className="py-3 text-end flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setMgmtUser(u);
                            setEditFullName(u.full_name || "");
                            setEditBio(u.bio || "");
                            setEditTeamId(u.team_id || "");
                            setEditSecondaryTeams((u as any).secondary_teams || []);
                            setEditRole(u.role || "member");
                          }}
                        >
                          [CFG] {"Manage Member"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResetPassword(u.id, u.full_name)}
                        >
                          {"Reset Password"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>

          {/* Unified Database Status Control Center */}
          <Card>
            <CardHeader
              title={"Unified Database Control Center"}
              description={"Monitor, synchronize, and reset all three cloud databases (Supabase, Neon, CockroachDB) in real time."}
            />
            <CardBody className="space-y-4 text-start">
              <div className="grid gap-4 sm:grid-cols-3">
                {/* Supabase Status */}
                <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-ink-subtle">Supabase (Auth)</span>
                    <span className={`h-2.5 w-2.5 rounded-full ${dbReport?.supabase?.connected ? 'bg-success' : 'bg-danger'}`} />
                  </div>
                  <p className="text-xl font-bold text-ink">{dbReport?.supabase?.connected ? ('Connected [OK]') : ('Disconnected [X]')}</p>
                  <p className="text-[10px] text-ink-subtle">{'Registered profiles:'} {dbReport?.supabase?.profilesCount || 0}</p>
                  {dbReport?.supabase?.error && <p className="text-[9px] text-danger truncate">{dbReport.supabase.error}</p>}
                </div>

                {/* Neon Status */}
                <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-ink-subtle">Neon.tech (Tasks)</span>
                    <span className={`h-2.5 w-2.5 rounded-full ${dbReport?.neon?.connected ? 'bg-success' : 'bg-danger'}`} />
                  </div>
                  <p className="text-xl font-bold text-ink">{dbReport?.neon?.connected ? ('Connected [OK]') : ('Disconnected [X]')}</p>
                  <p className="text-[10px] text-ink-subtle">{`Tasks: ${dbReport?.neon?.tasksCount || 0} | Profiles: ${dbReport?.neon?.profilesCount || 0}`}</p>
                  {dbReport?.neon?.error && <p className="text-[9px] text-danger truncate">{dbReport.neon.error}</p>}
                </div>

                {/* CockroachDB Status */}
                <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-ink-subtle">CockroachDB (Coins & Learning)</span>
                    <span className={`h-2.5 w-2.5 rounded-full ${dbReport?.cockroach?.connected ? 'bg-success' : 'bg-danger'}`} />
                  </div>
                  <p className="text-xl font-bold text-ink">{dbReport?.cockroach?.connected ? ('Connected [OK]') : ('Disconnected [X]')}</p>
                  <p className="text-[10px] text-ink-subtle">{`Ledger: ${dbReport?.cockroach?.ledgerCount || 0} | Notifications: ${dbReport?.cockroach?.notificationsCount || 0}`}</p>
                  {dbReport?.cockroach?.error && <p className="text-[9px] text-danger truncate">{dbReport.cockroach.error}</p>}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-surface-border">
                <Button onClick={loadDbReport} variant="outline" size="sm" loading={loadingReport}>
                  [SYNC] {"Refresh Status"}
                </Button>
                <Button onClick={handleSyncAllDbs} variant="primary" size="sm" loading={syncingDbs}>
                  [LINK] {"Sync Profiles Everywhere"}
                </Button>
                <Button onClick={handleResetAllCloudDbs} variant="danger" size="sm" loading={resettingDbs}>
                  [!]️ {"Reset Cloud Tables"}
                </Button>
              </div>
            </CardBody>
          </Card>

          {/* Broadcaster & Course Manager Forms */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Broadcast Notification Form */}
            <Card>
              <CardHeader
                title={"Broadcast Notification"}
                description={"Send an instant inbox notification to all registered user accounts."}
              />
              <CardBody>
                <form onSubmit={handleBroadcastNotification} className="space-y-4">
                  <Input
                    label={"Notification Title (Arabic)"}
                    required
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder={"e.g. Important Announcement"}
                  />
                  <Input
                    label={"Notification Title (English)"}
                    value={notifTitleEn}
                    onChange={(e) => setNotifTitleEn(e.target.value)}
                    placeholder="e.g. Urgent Meeting Today"
                  />
                  <Input
                    label={"Notification Body (Arabic)"}
                    required
                    value={notifBody}
                    onChange={(e) => setNotifBody(e.target.value)}
                    placeholder={"Type detail content..."}
                  />
                  <Input
                    label={"Notification Body (English)"}
                    value={notifBodyEn}
                    onChange={(e) => setNotifBodyEn(e.target.value)}
                    placeholder="e.g. Please join the main room at 8 PM..."
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5 text-start">
                      <label className="text-sm font-medium text-ink">
                        {"Category"}
                      </label>
                      <AccessibleSelect
                        aria-label="Category"
                        value={notifCategory}
                        onChange={setNotifCategory}
                        options={[
                          { value: "system", label: "System / General" },
                          { value: "tasks", label: "Tasks" },
                          { value: "learning", label: "Learning" }
                        ]}
                      />
                    </div>
                    <Input
                      label={"Redirect Link (Optional)"}
                      value={notifLink}
                      onChange={(e) => setNotifLink(e.target.value)}
                      placeholder="/tasks or /learning"
                    />
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="submit" loading={sendingNotif}>
                      [ANN] {"Broadcast Now"}
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>

            {/* Add New Course Form */}
            <Card>
              <CardHeader
                title="Add New Course"
                description="Create and publish a new course card inside the Learning Hub."
              />
              <CardBody>
                <form onSubmit={handleAddCourse} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Course Title"
                      required
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      placeholder="e.g. Leadership 101"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Description"
                      required
                      value={courseDesc}
                      onChange={(e) => setCourseDesc(e.target.value)}
                      placeholder="Brief summary..."
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Input
                      label={"Category"}
                      value={courseCategory}
                      onChange={(e) => setCourseCategory(e.target.value)}
                      placeholder="e.g. management or english"
                    />
                    <div className="flex flex-col gap-1.5 text-start">
                      <label className="text-sm font-medium text-ink">
                        {"Difficulty"}
                      </label>
                      <AccessibleSelect
                        aria-label="Difficulty"
                        value={courseDifficulty}
                        onChange={(val) => setCourseDifficulty(val as any)}
                        options={[
                          { value: "beginner", label: "Beginner" },
                          { value: "intermediate", label: "Intermediate" },
                          { value: "advanced", label: "Advanced" }
                        ]}
                      />
                    </div>
                    <Input
                      label={"Duration (minutes)"}
                      type="number"
                      value={courseDuration}
                      onChange={(e) => setCourseDuration(Number(e.target.value))}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 items-center">
                    <Input
                      label={"Lessons Count"}
                      type="number"
                      value={courseLessonsCount}
                      onChange={(e) => setCourseLessonsCount(Number(e.target.value))}
                    />

                  </div>

                  {/* Targeted Visibility & Scope */}
                  <div className="border-t border-surface-border pt-4 space-y-4">
                    <h4 className="text-sm font-semibold text-ink text-start">
                      {"Course Targeting & Visibility"}
                    </h4>
                    
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5 text-start">
                        <label className="text-sm font-medium text-ink">
                          {"Visibility Scope"}
                        </label>
                        <AccessibleSelect
                          aria-label="Visibility Scope"
                          value={courseVisibility}
                          onChange={(val) => {
                            setCourseVisibility(val as any);
                            setCourseTargetId("");
                          }}
                          options={[
                            { value: "all", label: "All Employees" },
                            { value: "team", label: "Specific Team" },
                            { value: "employee", label: "Specific Employee" }
                          ]}
                        />
                      </div>

                      {courseVisibility !== "all" && (
                        <div className="flex flex-col gap-1.5 text-start">
                          <label className="text-sm font-medium text-ink">
                            {courseVisibility === "team" 
                              ? ("Select Team")
                              : ("Select Employee")}
                          </label>
                          <AccessibleSelect
                            aria-label={courseVisibility === "team" ? "Select Team" : "Select Employee"}
                            value={courseTargetId}
                            onChange={setCourseTargetId}
                            required
                            options={[
                              { value: "", label: "-- Select --" },
                              ...(courseVisibility === "team" 
                                ? teams.map((t: any) => ({ value: t.id, label: t.name }))
                                : users.map((u: any) => ({ value: u.id, label: `${u.full_name} (${u.email})` })))
                            ]}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Prerequisites selection */}
                  <div className="border-t border-surface-border pt-4 space-y-2 text-start">
                    <label className="text-sm font-semibold text-ink">
                      {"Prerequisite Courses (Optional)"}
                    </label>
                    <p className="text-xs text-ink-muted">
                      {"Select courses the member must complete before unlocking this course."}
                    </p>
                    {existingCourses.length === 0 ? (
                      <p className="text-sm text-ink-subtle italic">
                        {"No existing courses published yet."}
                      </p>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2 max-h-36 overflow-y-auto p-2 border border-surface-border rounded bg-surface">
                        {existingCourses.map((c: any) => (
                          <label key={c.id} className="flex items-center gap-2 text-sm font-medium text-ink cursor-pointer hover:bg-surface-hover p-1.5 rounded">
                            <input
                              type="checkbox"
                              checked={coursePrereqs.includes(c.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setCoursePrereqs([...coursePrereqs, c.id]);
                                } else {
                                  setCoursePrereqs(coursePrereqs.filter(id => id !== c.id));
                                }
                              }}
                              className="rounded border-surface-border text-brand focus:ring-brand h-4 w-4"
                            />
                            <span>{c.title}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Course Rewards */}
                  <div className="border-t border-surface-border pt-4 space-y-4">
                    <h4 className="text-sm font-semibold text-ink text-start">
                      {"Course Rewards"}
                    </h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label={"Coins Reward (🪙)"}
                        type="number"
                        min="0"
                        value={courseRewardCoins}
                        onChange={(e) => setCourseRewardCoins(Number(e.target.value))}
                      />
                      <Input
                        label={"Reliability Points ()"}
                        type="number"
                        min="0"
                        max="100"
                        value={courseRewardReliability}
                        onChange={(e) => setCourseRewardReliability(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="submit" loading={addingCourse}>
                      [LIB] {"Publish Course"}
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          </div>

          {/* Database & Economy Section */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Database & Backups */}
            <Card>
              <CardHeader
                title={"Database & Backups"}
                description={"Manage and download local database state."}
              />
              <CardBody className="space-y-4">
                <div className="flex flex-col gap-2">
                  <Button onClick={handleExportBackup} variant="outline" className="w-full justify-center">
                    [IN] {"Export Backup (JSON)"}
                  </Button>
                  <Button onClick={handleRestoreDefaults} variant="danger" className="w-full justify-center">
                    [SYNC] {"Restore System Defaults"}
                  </Button>
                </div>
              </CardBody>
            </Card>

            {/* Economy Control */}
            <Card>
              <CardHeader
                title={"Platform Economy Settings"}
                description={"Adjust season goals and reset total coins ledger."}
              />
              <CardBody className="space-y-4">
                <div className="space-y-3">
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Input
                        label={"Current Season Coins Goal"}
                        type="number"
                        value={seasonGoal}
                        onChange={(e) => setSeasonGoal(Number(e.target.value))}
                      />
                    </div>
                    <Button onClick={handleUpdateSeasonGoal} variant="primary">
                      {"Update"}
                    </Button>
                  </div>
                  <Button onClick={handleResetEconomy} variant="outline" className="w-full justify-center text-danger hover:bg-danger/5">
                    🪙 {"Reset Season Progress & Coins"}
                  </Button>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {/* TAB: Currency Management (Owner Only) */}
      {activeTab === "currency" && isOwner && (
        <div className="space-y-6 text-start">
          <Card>
            <CardHeader
              title={"Member Balance Management (Owner Only)"}
              description={"Search for a member to add coins, deduct coins, or set exact balances. All adjustments are logged."}
            />
            <CardBody className="space-y-4">
              <div className="flex gap-2">
                <Input
                  label={"Search Member"}
                  placeholder={"Search by name or email..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1"
                />
              </div>

              {/* Matched Users Table */}
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-surface-border text-xs">
                  <thead>
                    <tr className="text-ink-subtle border-b border-surface-border">
                      <th className="py-2.5 text-start font-semibold">{"Name"}</th>
                      <th className="py-2.5 text-start font-semibold">{"Email"}</th>
                      <th className="py-2.5 text-center font-semibold">{"Current Balance"}</th>
                      <th className="py-2.5 text-end font-semibold">{"Action"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border/50 text-ink">
                    {(hasSupabase ? dbUsers : users)
                      .filter((u: any) => {
                        const query = searchQuery.trim().toLowerCase();
                        if (!query) return true;
                        return (
                          u.full_name?.toLowerCase().includes(query) ||
                          u.email?.toLowerCase().includes(query)
                        );
                      })
                      .map((u: any) => (
                        <tr key={u.id} className="hover:bg-surface-subtle/30">
                          <td className="py-3 font-semibold">{u.full_name}</td>
                          <td className="py-3">{u.email}</td>
                          <td className="py-3 text-center font-bold text-success">🪙 {u.coins_balance || 0}</td>
                          <td className="py-3 text-end">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedUser(u);
                                setAdjActionType("add");
                                setAdjAmount("");
                                setAdjReason("");
                              }}
                            >
                              [CFG]️ {"Adjust"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>

          {/* Adjustment form/modal */}
          {selectedUser && (
            <Card className="border-brand/40">
              <CardHeader
                title={`Adjust Balance for: ${selectedUser.full_name}`}
                description={`Current Balance: 🪙 ${selectedUser.coins_balance || 0}`}
              />
              <CardBody>
                <form onSubmit={handleAdjustBalance} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5 text-start">
                      <label className="text-sm font-medium text-ink">
                        {"Action Type"}
                      </label>
                      <AccessibleSelect
                        aria-label="Action Type"
                        value={adjActionType}
                        onChange={(val) => setAdjActionType(val as any)}
                        options={[
                          { value: "add", label: "Add Coins" },
                          { value: "deduct", label: "Deduct Coins" },
                          { value: "set", label: "Set Exact Balance" }
                        ]}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <Input
                        label={
                          adjActionType === "set"
                            ? ("New Target Balance")
                            : ("Amount of Coins")
                        }
                        type="number"
                        min="0"
                        required
                        value={adjAmount}
                        onChange={(e) => setAdjAmount(e.target.value)}
                        placeholder="e.g. 50"
                      />
                    </div>
                  </div>

                  <Input
                    label={"Adjustment Reason (Optional)"}
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value)}
                    placeholder={"Describe the reason..."}
                  />

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setSelectedUser(null)}
                    >
                      {"Cancel"}
                    </Button>
                    <Button type="submit" loading={adjLoading} variant="primary">
                      [SAVE] {"Save Adjustment"}
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          )}

          {/* Audit log list */}
          <Card>
            <CardHeader
              title={"Immutable Balance Audit Log History"}
              description={"A historical log of manual coin adjustments for regulatory compliance and transparency."}
            />
            <CardBody className="overflow-x-auto">
              {loadingLedger ? (
                <div className="text-center py-6 text-xs text-ink-subtle animate-pulse">
                  {"Loading audit history..."}
                </div>
              ) : ownerLedger.length === 0 ? (
                <div className="text-center py-6 text-xs text-ink-subtle italic">
                  {"No manual adjustments recorded yet."}
                </div>
              ) : (
                <table className="min-w-full divide-y divide-surface-border text-xs text-start">
                  <thead>
                    <tr className="text-ink-subtle border-b border-surface-border">
                      <th className="py-2.5 font-semibold text-start">{"Affected Member"}</th>
                      <th className="py-2.5 font-semibold text-center">{"Adjustment"}</th>
                      <th className="py-2.5 font-semibold text-center">{"Balance: From -> To"}</th>
                      <th className="py-2.5 font-semibold text-start">{"Reason"}</th>
                      <th className="py-2.5 font-semibold text-start">{"Performed By"}</th>
                      <th className="py-2.5 font-semibold text-start">{"Date & Time"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border/50 text-ink">
                    {ownerLedger.map((log: any) => {
                      let prevBal = "-";
                      let newBal = "-";
                      let reasonText = log.note || "No reason provided";
                      let ownerEmailStr = "Owner";

                      if (log.note && log.note.startsWith("{")) {
                        try {
                          const parsed = JSON.parse(log.note);
                          prevBal = parsed.previous_balance;
                          newBal = parsed.new_balance;
                          reasonText = parsed.reason;
                          ownerEmailStr = parsed.performed_by || "Owner";
                        } catch (e: any) {}
                      }

                      return (
                        <tr key={log.id} className="hover:bg-surface-subtle/30">
                          <td className="py-3">
                            <span className="font-semibold block">{log.member_name || "Unknown User"}</span>
                            <span className="text-[10px] text-ink-subtle block">{log.member_email || log.user_id}</span>
                          </td>
                          <td className="py-3 text-center">
                            <span className={`font-mono font-bold px-2 py-0.5 rounded ${log.amount > 0 ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
                              {log.amount > 0 ? `+${log.amount}` : log.amount}
                            </span>
                          </td>
                          <td className="py-3 text-center font-mono text-ink-muted">
                            {prevBal} &rarr; {newBal}
                          </td>
                          <td className="py-3 text-ink-muted whitespace-pre-wrap max-w-xs">{reasonText}</td>
                          <td className="py-3 text-ink-subtle font-mono">{ownerEmailStr}</td>
                          <td className="py-3 text-ink-subtle">
                            {new Date(log.created_at).toLocaleString("en-US")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardBody>
          </Card>
        </div>
      )}


      {/* TAB: Teams Management */}
      {activeTab === "teams" && (
        <div className="space-y-6 text-start animate-fade-in">
          {/* Add Team Card */}
          <Card>
            <CardHeader
              title="Add New Official Team"
              description="Enter organizational details to register and spawn a new team."
            />
            <CardBody>
              <form onSubmit={handleAddTeam} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Team Name"
                    required
                    value={newTeamNameAr}
                    onChange={(e) => setNewTeamNameAr(e.target.value)}
                    placeholder="e.g. Management & HR"
                  />
                  <div className="flex gap-2">
                    <div className="w-20">
                      <Input
                        label={"Icon"}
                        value={newTeamIcon}
                        onChange={(e) => setNewTeamIcon(e.target.value)}
                        placeholder="[DIR]"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs font-semibold text-ink mb-1.5">{"Color Theme"}</label>
                      <input
                        type="color"
                        value={newTeamColor}
                        onChange={(e) => setNewTeamColor(e.target.value)}
                        className="h-11 w-full rounded-lg border bg-surface p-1 border-surface-border cursor-pointer focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <Input
                      label={"Arabic Description"}
                      value={newTeamDescAr}
                      onChange={(e) => setNewTeamDescAr(e.target.value)}
                      placeholder="Describe the tasks and responsibilities of this department..."
                    />
                  </div>
                  <div className="grid gap-2 grid-cols-2">
                    <Input
                      label={"Capacity"}
                      type="number"
                      value={newTeamCapacity}
                      onChange={(e) => setNewTeamCapacity(e.target.value)}
                    />
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-semibold text-ink-subtle">{"Visibility"}</label>
                      <AccessibleSelect
                        aria-label="Visibility"
                        value={newTeamVisibility}
                        onChange={setNewTeamVisibility}
                        options={[
                          { value: "public", label: "Public" },
                          { value: "private", label: "Private" }
                        ]}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setBulkMoveSourceId("");
                        setBulkMoveTargetId("");
                        // open bulk move helper or similar trigger
                      }}
                      size="sm"
                    >
                      [SHFL] {"Bulk Move Members"}
                    </Button>
                  </div>
                  <Button type="submit" variant="primary" size="sm">
                    + {"Create Team"}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          {/* Bulk Move Members Panel (conditional show) */}
          {(bulkMoveSourceId || teams.length > 0) && (
            <Card className="border-brand/20 bg-brand/5">
              <CardHeader
                title={"Bulk Members Transfer Tool [SHFL]"}
                description={"Move all assigned profiles from one team to another instantly."}
              />
              <CardBody>
                <form onSubmit={handleBulkMoveMembersSubmit} className="flex flex-wrap items-end gap-4 text-xs font-semibold">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-ink mb-1.5">{"Source Team"}</label>
                    <AccessibleSelect
                      aria-label="Source Team"
                      value={bulkMoveSourceId}
                      onChange={setBulkMoveSourceId}
                      options={[
                        { value: "", label: "-- Select Source Team --" },
                        ...teams.map((t) => ({ value: t.id, label: t.name }))
                      ]}
                    />
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-ink mb-1.5">{"Target Team"}</label>
                    <AccessibleSelect
                      aria-label="Target Team"
                      value={bulkMoveTargetId}
                      onChange={setBulkMoveTargetId}
                      options={[
                        { value: "", label: "-- Select Target Team --" },
                        ...teams.map((t) => ({ value: t.id, label: t.name }))
                      ]}
                    />
                  </div>
                  <Button type="submit" loading={bulkMoveLoading} disabled={!bulkMoveSourceId || !bulkMoveTargetId} variant="primary" className="h-10">
                     {"Transfer Members"}
                  </Button>
                </form>
              </CardBody>
            </Card>
          )}

          {/* Teams Grid */}
          <Card>
            <CardHeader
              title={"Official Way Makers Teams Dashboard"}
              description={"Manage goals, leaders, KPIs, and perform merge, archive, and export actions across the official teams."}
            />
            <CardBody>
              {teams.length === 0 ? (
                <div className="py-12 text-center text-ink-subtle italic">
                  {"No active teams found. Use repairs to seed defaults."}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {teams.map((t) => {
                    const teamMembers = users.filter((u) => u.team_id === t.id);
                    const memberCount = teamMembers.length;
                    const capacityLimit = t.capacity || 10;
                    const fillPercentage = Math.min(100, (memberCount / capacityLimit) * 100);
                    const isArchived = t.status === "archived";

                    return (
                      <div
                        key={t.id}
                        style={{ borderLeftColor: t.color || "#3B82F6" }}
                        className={`flex flex-col justify-between rounded-xl border border-surface-border border-l-4 bg-surface p-4 hover:shadow-lg transition-all ${
                          isArchived ? "opacity-60 bg-surface-subtle" : ""
                        }`}
                      >
                        <div className="space-y-3 text-start">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="text-2xl" role="img" aria-label="team icon">
                                {t.icon || "[DIR]"}
                              </span>
                              <div>
                                <h3 className="font-bold text-ink text-sm flex items-center gap-1.5">
                                  {t.name}
                                  {isArchived && (
                                    <Badge tone="danger" className="text-[8px] uppercase">{"Archived"}</Badge>
                                  )}
                                </h3>
                                <span className="block text-[9px] text-ink-subtle font-mono">ID: {t.id}</span>
                              </div>
                            </div>

                            <Badge tone={t.recruitment_status === "closed" ? "danger" : "success"} className="text-[8px]">
                              {t.recruitment_status === "closed" ? ("Closed") : ("Open")}
                            </Badge>
                          </div>

                          {/* Member capacity bar */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] text-ink-muted">
                              <span>[GRP] {memberCount} / {capacityLimit} {"members"}</span>
                              <span>{Math.round(fillPercentage)}%</span>
                            </div>
                            <div className="w-full bg-surface-subtle h-1.5 rounded-full overflow-hidden">
                              <div
                                style={{ width: `${fillPercentage}%`, backgroundColor: t.color || "#3B82F6" }}
                                className="h-full rounded-full transition-all"
                              />
                            </div>
                          </div>

                          {/* Goals & Projects Stats */}
                          <div className="grid grid-cols-3 gap-2 text-center text-[10px] bg-surface-subtle/50 p-2 rounded-lg text-ink-muted">
                            <div>
                              <span className="block font-bold text-ink">{t.weekly_goals?.length || 0}</span>
                              <span>{"Weekly"}</span>
                            </div>
                            <div>
                              <span className="block font-bold text-ink">{t.monthly_goals?.length || 0}</span>
                              <span>{"Monthly"}</span>
                            </div>
                            <div>
                              <span className="block font-bold text-ink">{t.active_projects?.length || 0}</span>
                              <span>{"Projects"}</span>
                            </div>
                          </div>
                        </div>

                        {/* Actions Toolbar */}
                        <div className="flex flex-wrap gap-1.5 justify-end pt-3 border-t border-surface-border/50 mt-4 text-[10px]">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setViewingStatsTeam(t);
                            }}
                          >
                            [STAT] {"Stats"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setMergingTeam(t);
                              setTargetMergeTeamId("");
                            }}
                          >
                            [SHFL] {"Merge"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingTeam(t);
                              setEditTeamName(t.name || "");
                              setEditTeamDesc(t.description || "");
                              setEditTeamIcon(t.icon || "[DIR]");
                              setEditTeamColor(t.color || "#3B82F6");
                              setEditTeamLeadId(t.lead_id || "");
                              setEditTeamAssistantId(t.assistant_lead_id || "");
                              setEditTeamCapacity(String(t.capacity || 10));
                              setEditTeamWeeklyGoals(t.weekly_goals || []);
                              setEditTeamMonthlyGoals(t.monthly_goals || []);
                              setEditTeamActiveProjects(t.active_projects || []);
                              setEditTeamKpis(t.kpis || []);
                              setEditTeamInternalNotes(t.internal_notes || "");
                              setEditTeamVisibility(t.visibility || "public");
                              setEditTeamRecruitment(t.recruitment_status || "open");
                              setEditTeamStatus(t.status || "active");
                            }}
                          >
                            [CFG]️ {"Manage"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-danger border-danger/20 hover:bg-danger/5"
                            onClick={() => handleDeleteTeam(t.id)}
                          >
                            [DEL]️
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Modal 1: Edit Team Modal */}
          {editingTeam && (
            <Modal
              open={!!editingTeam}
              onClose={() => setEditingTeam(null)}
              title={`Manage Team: ${editingTeam.name}`}
              size="lg"
            >
              <form onSubmit={handleUpdateTeamDetails} className="space-y-6 text-start text-xs font-semibold">
                {/* Section A: Identity */}
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <Input
                      label={"Team Name (AR)"}
                      required
                      value={editTeamName}
                      onChange={(e) => setEditTeamName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Input
                      label={"Icon"}
                      value={editTeamIcon}
                      onChange={(e) => setEditTeamIcon(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-ink mb-1.5">{"Color"}</label>
                    <input
                      type="color"
                      value={editTeamColor}
                      onChange={(e) => setEditTeamColor(e.target.value)}
                      className="h-11 w-full rounded-lg border bg-surface p-1 border-surface-border"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Textarea
                    label="Description"
                    value={editTeamDesc}
                    onChange={(e) => setEditTeamDesc(e.target.value)}
                  />
                </div>

                {/* Section B: Leadership & Capacity */}
                <div className="grid gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-ink mb-1.5">{"Team Leader"}</label>
                    <AccessibleSelect
                      aria-label="Team Leader"
                      value={editTeamLeadId}
                      onChange={setEditTeamLeadId}
                      options={[
                        { value: "", label: "-- No Leader --" },
                        ...users.map((u) => ({ value: u.id, label: `${u.full_name} (${u.email})` }))
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-ink mb-1.5">{"Assistant Leader"}</label>
                    <AccessibleSelect
                      aria-label="Assistant Leader"
                      value={editTeamAssistantId}
                      onChange={setEditTeamAssistantId}
                      options={[
                        { value: "", label: "-- No Assistant --" },
                        ...users.map((u) => ({ value: u.id, label: u.full_name }))
                      ]}
                    />
                  </div>
                  <div>
                    <Input
                      label={"Capacity"}
                      type="number"
                      value={editTeamCapacity}
                      onChange={(e) => setEditTeamCapacity(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <div>
                      <label className="block text-[10px] text-ink-subtle mb-1.5">{"Visibility"}</label>
                      <AccessibleSelect
                        aria-label="Visibility"
                        value={editTeamVisibility}
                        onChange={setEditTeamVisibility}
                        options={[
                          { value: "public", label: "Public" },
                          { value: "private", label: "Private" }
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-ink-subtle mb-1.5">{"Recruit"}</label>
                      <AccessibleSelect
                        aria-label="Recruit"
                        value={editTeamRecruitment}
                        onChange={setEditTeamRecruitment}
                        options={[
                          { value: "open", label: "Open" },
                          { value: "closed", label: "Closed" }
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-ink-subtle mb-1.5">{"Status"}</label>
                      <AccessibleSelect
                        aria-label="Status"
                        value={editTeamStatus}
                        onChange={setEditTeamStatus}
                        options={[
                          { value: "active", label: "Active" },
                          { value: "archived", label: "Archived" }
                        ]}
                      />
                    </div>
                  </div>
                </div>

                {/* Section C: Goals, Projects, KPIs Lists */}
                <div className="border-t border-surface-border pt-4 grid gap-4 sm:grid-cols-2">
                  {/* Weekly goals list */}
                  <div className="space-y-2">
                    <span className="font-bold text-ink text-xs block">{"Weekly Team Goals"}</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        id="newWeeklyGoalInput"
                        placeholder="e.g. Complete 5 designs"
                        className="h-10 flex-1 rounded-lg border bg-surface px-3 border-surface-border text-xs text-ink focus:outline-none"
                      />
                      <Button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById("newWeeklyGoalInput") as HTMLInputElement;
                          if (el && el.value.trim()) {
                            setEditTeamWeeklyGoals([...editTeamWeeklyGoals, el.value.trim()]);
                            el.value = "";
                          }
                        }}
                      >
                        +
                      </Button>
                    </div>
                    <div className="border border-surface-border rounded-lg max-h-32 overflow-y-auto bg-surface-subtle/50 p-2 space-y-1">
                      {editTeamWeeklyGoals.length === 0 ? (
                        <p className="italic text-ink-subtle text-[10px]">{"No goals listed."}</p>
                      ) : (
                        editTeamWeeklyGoals.map((g, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[10px] bg-surface p-1.5 rounded border border-surface-border/50">
                            <span>{g}</span>
                            <button type="button" className="text-danger hover:underline" onClick={() => setEditTeamWeeklyGoals(editTeamWeeklyGoals.filter((_, i) => i !== idx))}>[X]</button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Active Projects list */}
                  <div className="space-y-2">
                    <span className="font-bold text-ink text-xs block">{"Active Projects"}</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        id="newProjInput"
                        placeholder="e.g. Redesign Dashboard UI"
                        className="h-10 flex-1 rounded-lg border bg-surface px-3 border-surface-border text-xs text-ink focus:outline-none"
                      />
                      <Button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById("newProjInput") as HTMLInputElement;
                          if (el && el.value.trim()) {
                            setEditTeamActiveProjects([...editTeamActiveProjects, el.value.trim()]);
                            el.value = "";
                          }
                        }}
                      >
                        +
                      </Button>
                    </div>
                    <div className="border border-surface-border rounded-lg max-h-32 overflow-y-auto bg-surface-subtle/50 p-2 space-y-1">
                      {editTeamActiveProjects.length === 0 ? (
                        <p className="italic text-ink-subtle text-[10px]">{"No projects active."}</p>
                      ) : (
                        editTeamActiveProjects.map((p, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[10px] bg-surface p-1.5 rounded border border-surface-border/50">
                            <span>{p}</span>
                            <button type="button" className="text-danger hover:underline" onClick={() => setEditTeamActiveProjects(editTeamActiveProjects.filter((_, i) => i !== idx))}>[X]</button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Monthly goals */}
                  <div className="space-y-2">
                    <span className="font-bold text-ink text-xs block">{"Monthly Team Goals"}</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        id="newMonthlyGoalInput"
                        placeholder="e.g. Recruit 3 new developers"
                        className="h-10 flex-1 rounded-lg border bg-surface px-3 border-surface-border text-xs text-ink focus:outline-none"
                      />
                      <Button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById("newMonthlyGoalInput") as HTMLInputElement;
                          if (el && el.value.trim()) {
                            setEditTeamMonthlyGoals([...editTeamMonthlyGoals, el.value.trim()]);
                            el.value = "";
                          }
                        }}
                      >
                        +
                      </Button>
                    </div>
                    <div className="border border-surface-border rounded-lg max-h-32 overflow-y-auto bg-surface-subtle/50 p-2 space-y-1">
                      {editTeamMonthlyGoals.length === 0 ? (
                        <p className="italic text-ink-subtle text-[10px]">{"No monthly goals listed."}</p>
                      ) : (
                        editTeamMonthlyGoals.map((g, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[10px] bg-surface p-1.5 rounded border border-surface-border/50">
                            <span>{g}</span>
                            <button type="button" className="text-danger hover:underline" onClick={() => setEditTeamMonthlyGoals(editTeamMonthlyGoals.filter((_, i) => i !== idx))}>[X]</button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* KPIs */}
                  <div className="space-y-2">
                    <span className="font-bold text-ink text-xs block">{"Key Performance Indicators"}</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        id="newKpiInput"
                        placeholder="e.g. Task completion rate > 90%"
                        className="h-10 flex-1 rounded-lg border bg-surface px-3 border-surface-border text-xs text-ink focus:outline-none"
                      />
                      <Button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById("newKpiInput") as HTMLInputElement;
                          if (el && el.value.trim()) {
                            setEditTeamKpis([...editTeamKpis, el.value.trim()]);
                            el.value = "";
                          }
                        }}
                      >
                        +
                      </Button>
                    </div>
                    <div className="border border-surface-border rounded-lg max-h-32 overflow-y-auto bg-surface-subtle/50 p-2 space-y-1">
                      {editTeamKpis.length === 0 ? (
                        <p className="italic text-ink-subtle text-[10px]">{"No KPIs listed."}</p>
                      ) : (
                        editTeamKpis.map((k, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[10px] bg-surface p-1.5 rounded border border-surface-border/50">
                            <span>{k}</span>
                            <button type="button" className="text-danger hover:underline" onClick={() => setEditTeamKpis(editTeamKpis.filter((_, i) => i !== idx))}>[X]</button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <Textarea
                  label={"Internal Administrative Notes"}
                  value={editTeamInternalNotes}
                  onChange={(e) => setEditTeamInternalNotes(e.target.value)}
                  placeholder="Confidential for administrative use only..."
                />

                {/* Google Drive Folder Configuration */}
                <div className="border border-surface-border rounded-xl p-4 space-y-3 bg-surface-subtle/40">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">[DIR]</span>
                    <div>
                      <span className="block text-sm font-bold text-ink">
                        {"Google Drive Folder for Task Submissions"}
                      </span>
                      <span className="text-[10px] text-ink-subtle">
                        {"Set a shared Drive folder for this team. Members will see this link when submitting task files."}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-ink-muted uppercase">
                      {"Google Drive Folder URL (optional)"}
                    </label>
                    <input
                      id="teamDriveFolderUrl"
                      type="text"
                      placeholder="https://drive.google.com/drive/folders/..."
                      defaultValue={editingTeam?.drive_folder_url || ""}
                      className="w-full h-10 rounded-lg border border-surface-border bg-surface px-3 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-brand font-mono"
                      dir="ltr"
                      spellCheck={false}
                      onChange={async (e) => {
                        const url = e.target.value.trim();
                        if (!url || url.startsWith("https://")) {
                          // Save to the team via API (fire-and-forget)
                          try {
                            await fetch("/api/admin/teams/drive-config", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ teamId: editingTeam?.id, driveFolderUrl: url || null }),
                            });
                            // Also update local store for immediate reflection
                            const storeLib = await import("@/lib/data/store");
                            storeLib.updateStoreTeam(editingTeam!.id, { drive_folder_url: url || null });
                          } catch {}
                        }
                      }}
                    />
                    <p className="text-[10px] text-ink-subtle">
                        {"Must be a valid https:// URL. Leave empty to remove."}
                    </p>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-surface-border/60">
                  <Button type="button" variant="outline" onClick={() => handleExportTeamData(editingTeam)}>
                    [IN] {"Export Data"}
                  </Button>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={() => setEditingTeam(null)}>
                      {"Cancel"}
                    </Button>
                    <Button type="submit" variant="primary">
                      [SAVE] {"Save Changes"}
                    </Button>
                  </div>
                </div>
              </form>
            </Modal>
          )}

          {/* Modal 2: Merge Teams Modal */}
          {mergingTeam && (
            <Modal
              open={!!mergingTeam}
              onClose={() => setMergingTeam(null)}
              title={`Merge Team: ${mergingTeam.name}`}
              size="md"
            >
              <form onSubmit={handleMergeTeamsSubmit} className="space-y-4 text-start text-xs font-semibold">
                <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg text-ink-muted">
                  [!]️ {`Warning: This action will transfer all active members of ${mergingTeam.name} to the target team, then delete/archive the source team.`}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-ink">{"Target Team to Receive Members"}</label>
                  <AccessibleSelect
                    aria-label="Target Team to Receive Members"
                    value={targetMergeTeamId}
                    onChange={setTargetMergeTeamId}
                    required
                    options={[
                      { value: "", label: "-- Select Target Team --" },
                      ...teams.filter((t) => t.id !== mergingTeam.id).map((t) => ({ value: t.id, label: t.name }))
                    ]}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setMergingTeam(null)}>
                    {"Cancel"}
                  </Button>
                  <Button type="submit" variant="primary">
                    [SHFL] {"Execute Merge"}
                  </Button>
                </div>
              </form>
            </Modal>
          )}

          {/* Modal 3: Team Stats / Details Modal */}
          {viewingStatsTeam && (
            <Modal
              open={!!viewingStatsTeam}
              onClose={() => setViewingStatsTeam(null)}
              title={`Statistics Report: ${viewingStatsTeam.name}`}
              size="md"
            >
              <div className="space-y-6 text-start text-xs">
                {/* Stats summary */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-surface-subtle border border-surface-border rounded-lg">
                    <span className="text-ink-subtle uppercase block text-[9px]">{"Active Assigned Members"}</span>
                    <span className="text-xl font-bold text-ink">{users.filter((u) => u.team_id === viewingStatsTeam.id).length}</span>
                  </div>
                  <div className="p-3 bg-surface-subtle border border-surface-border rounded-lg">
                    <span className="text-ink-subtle uppercase block text-[9px]">{"Capacity Utilization"}</span>
                    <span className="text-xl font-bold text-ink">
                      {Math.round((users.filter((u) => u.team_id === viewingStatsTeam.id).length / (viewingStatsTeam.capacity || 10)) * 100)}%
                    </span>
                  </div>
                </div>

                {/* Team Members List */}
                <div className="space-y-2">
                  <span className="font-bold text-ink block">{"Assigned Team Members"}</span>
                  <div className="border border-surface-border rounded-lg max-h-36 overflow-y-auto bg-surface-subtle/50 p-2 space-y-1 font-mono">
                    {users.filter((u) => u.team_id === viewingStatsTeam.id).length === 0 ? (
                      <p className="italic text-ink-subtle text-[10px] text-center py-2">{"No assigned members."}</p>
                    ) : (
                      users.filter((u) => u.team_id === viewingStatsTeam.id).map((u) => (
                        <div key={u.id} className="flex justify-between items-center p-1 border-b border-surface-border/30 text-[10px]">
                          <span>[USR] {u.full_name}</span>
                          <span>{u.role}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Weekly goals */}
                <div className="space-y-2">
                  <span className="font-bold text-ink block">{"Weekly Team Goals"}</span>
                  <ul className="list-disc list-inside space-y-1 text-ink-muted">
                    {(viewingStatsTeam.weekly_goals || []).length === 0 ? (
                      <li className="italic text-ink-subtle">{"No weekly goals active."}</li>
                    ) : (
                      viewingStatsTeam.weekly_goals.map((g: string, idx: number) => <li key={idx}>{g}</li>)
                    )}
                  </ul>
                </div>

                {/* KPIs */}
                <div className="space-y-2">
                  <span className="font-bold text-ink block">{"Key Performance Indicators"}</span>
                  <ul className="list-disc list-inside space-y-1 text-ink-muted">
                    {(viewingStatsTeam.kpis || []).length === 0 ? (
                      <li className="italic text-ink-subtle">{"No KPIs set."}</li>
                    ) : (
                      viewingStatsTeam.kpis.map((k: string, idx: number) => <li key={idx}>{k}</li>)
                    )}
                  </ul>
                </div>

                <div className="flex justify-end pt-2">
                  <Button onClick={() => setViewingStatsTeam(null)}>
                    {"Close"}
                  </Button>
                </div>
              </div>
            </Modal>
          )}
        </div>
      )}

      {/* TAB: Services Management */}
      {activeTab === "services" && (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={"Services Integration Management Center [WEB]"}
              description={"Administrative interface to view, toggle and debug platform services."}
            />
            <CardBody>
              {loadingServices ? (
                <p className="text-center py-6 text-ink-muted">{"Loading services status..."}</p>
              ) : servicesReport ? (
                <div className="space-y-6">


                  {/* Grid of Service Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Object.keys(servicesReport).filter(key => key !== "meeting_provider").map((key) => {
                      const service = servicesReport[key];
                      const category = service.category || "General";
                      const isConfigured = service.configured;
                      const isEnabled = service.enabled;
                      const status = service.status;
                      const health = service.health;
                      const errorMsg = service.error;

                      return (
                        <div key={key} className="rounded-xl border border-surface-border bg-surface p-4 flex flex-col justify-between space-y-4 shadow-sm hover:shadow-md transition-all">
                          <div className="space-y-2">
                            <div className="flex justify-between items-start">
                              <Badge tone={category === "Database" ? "info" : category === "Communication" ? "success" : category === "Email" ? "warning" : "neutral"} className="text-[9px]">
                                {category}
                              </Badge>
                              <div className="flex items-center gap-1.5">
                                <span className={`h-2.5 w-2.5 rounded-full ${health === "Healthy" ? "bg-success" : isEnabled ? "bg-danger animate-pulse" : "bg-ink-muted"}`} />
                                <span className="text-[10px] font-bold text-ink-muted uppercase">{status}</span>
                              </div>
                            </div>
                            <h4 className="font-semibold text-ink text-sm">{service.name}</h4>
                            <div className="text-[10px] text-ink-subtle space-y-1">
                              <p>[KEY] Credentials: <span className={isConfigured ? "text-success font-semibold" : "text-warning"}>{isConfigured ? "Configured" : "Missing / Not Found"}</span></p>
                              {errorMsg && <p className="text-danger italic truncate" title={errorMsg}>[!]️ {errorMsg}</p>}
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-3 border-t border-surface-border/50">
                            <span className="text-xs text-ink-muted font-medium">{isEnabled ? "Service Active" : "Service Disabled"}</span>
                            <button
                              onClick={() => handleToggleService(key, !isEnabled)}
                              disabled={savingService}
                              className={`px-3 py-1 text-xs rounded-md font-semibold transition-all ${
                                isEnabled 
                                  ? "bg-danger/10 hover:bg-danger/20 text-danger border border-danger/20" 
                                  : "bg-success/10 hover:bg-success/20 text-success border border-success/20"
                              }`}
                            >
                              {isEnabled ? ("Disable") : ("Enable")}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-center py-6 text-ink-muted">{"No services data retrieved."}</p>
              )}
            </CardBody>
          </Card>

          {/* Cloudflare D1 SQL Archiving & Storage Owner Controller */}
          <Card className="border-2 border-brand/30 bg-gradient-to-br from-surface to-brand/5 shadow-lg">
            <CardHeader
              title={"[GOV]️ Cloudflare D1 SQL Database & Archiving Owner Controller"}
              description={"Full administrative control over D1 database, system archiving, and direct dataset/file uploads."}
              action={
                <button
                  onClick={handleArchiveToD1}
                  disabled={archivingD1 || loadingD1}
                  className="px-4 py-2 bg-brand text-white text-xs font-bold rounded-lg shadow hover:bg-brand-hover transition-all flex items-center gap-2"
                >
                  {archivingD1 ? (
                    <span className="animate-spin">[SYNC]</span>
                  ) : (
                    <span>[PKG]</span>
                  )}
                  {"Instant System Archive to D1"}
                </button>
              }
            />
            <CardBody className="space-y-6">
              {loadingD1 ? (
                <p className="text-center py-6 text-ink-muted">{"Loading D1 storage metrics..."}</p>
              ) : d1Info ? (
                <div className="space-y-6">
                  {/* D1 Metrics Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="p-3 bg-surface rounded-xl border border-surface-border flex flex-col justify-between">
                      <span className="text-[11px] text-ink-muted font-semibold">{"D1 Engine Status"}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="h-3 w-3 rounded-full bg-success animate-pulse" />
                        <span className="text-sm font-bold text-success">{d1Info.status}</span>
                      </div>
                    </div>
                    <div className="p-3 bg-surface rounded-xl border border-surface-border flex flex-col justify-between">
                      <span className="text-[11px] text-ink-muted font-semibold">{"Indexed Tables"}</span>
                      <span className="text-lg font-black text-ink mt-1">{d1Info.metrics?.tablesCount || 0} {"Tables"}</span>
                    </div>
                    <div className="p-3 bg-surface rounded-xl border border-surface-border flex flex-col justify-between">
                      <span className="text-[11px] text-ink-muted font-semibold">{"Total SQL Records"}</span>
                      <span className="text-lg font-black text-brand mt-1">{d1Info.metrics?.totalRecords || 0} {"Records"}</span>
                    </div>
                    <div className="p-3 bg-surface rounded-xl border border-surface-border flex flex-col justify-between">
                      <span className="text-[11px] text-ink-muted font-semibold">{"Storage Footprint"}</span>
                      <span className="text-sm font-bold text-ink mt-1">{d1Info.metrics?.storageUsedMb || 0} MB / {d1Info.metrics?.storageLimitMb || 5000} MB</span>
                    </div>
                  </div>

                  {/* Direct Upload / Custom Data Insertion to D1 Box */}
                  <div className="p-4 rounded-xl bg-surface/80 border border-surface-border space-y-4">
                    <h5 className="font-bold text-sm text-ink flex items-center gap-2">
                      <span>[OUT]</span>
                      {"Upload & Insert Custom Dataset / File Directly to D1"}
                    </h5>
                    <form onSubmit={handleUploadToD1} className="grid gap-3 sm:grid-cols-1 md:grid-cols-3 items-end">
                      <div>
                        <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                          {"Table / File Name"}
                        </label>
                        <input
                          type="text"
                          value={d1UploadTable}
                          onChange={(e) => setD1UploadTable(e.target.value)}
                          placeholder={"e.g., custom_users_backup"}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-surface-border bg-surface text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                          {"Archive Description / Note"}
                        </label>
                        <input
                          type="text"
                          value={d1UploadDesc}
                          onChange={(e) => setD1UploadDesc(e.target.value)}
                          placeholder={"Brief note about this dataset"}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-surface-border bg-surface text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer px-3 py-1.5 bg-surface-hover border border-surface-border rounded-lg text-xs font-semibold text-ink hover:bg-surface-border/50 transition-all truncate max-w-[150px]">
                          {d1UploadFile ? d1UploadFile.name : ("[DIR] Choose File")}
                          <input
                            type="file"
                            onChange={(e) => setD1UploadFile(e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={uploadingD1 || !d1UploadTable.trim()}
                          className="flex-1 px-4 py-1.5 bg-success text-white text-xs font-bold rounded-lg shadow hover:bg-success/90 transition-all disabled:opacity-50"
                        >
                          {uploadingD1 ? "..." : (" Upload & Archive")}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* D1 Archives Table */}
                  <div className="space-y-3">
                    <h5 className="font-bold text-sm text-ink">
                      {"D1 Archived Storage Tables & Records"}
                    </h5>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-surface-border text-ink-muted bg-surface/50">
                            <th className="py-2 px-3">{"ID / Table Name"}</th>
                            <th className="py-2 px-3">{"Description"}</th>
                            <th className="py-2 px-3">{"Records"}</th>
                            <th className="py-2 px-3">{"Size"}</th>
                            <th className="py-2 px-3">{"Date"}</th>
                            <th className="py-2 px-3 text-right">{"Actions"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-border">
                          {(d1Info.archives || []).map((arch: any) => (
                            <tr key={arch.id} className="hover:bg-surface/50 transition-colors">
                              <td className="py-2.5 px-3 font-semibold text-ink">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-brand">[ARCH]️</span>
                                  <span>{arch.tableName}</span>
                                </div>
                                <span className="text-[9px] text-ink-subtle">{arch.id}</span>
                              </td>
                              <td className="py-2.5 px-3 text-ink-muted max-w-[200px] truncate">{arch.description}</td>
                              <td className="py-2.5 px-3 font-bold text-ink">{arch.recordsCount}</td>
                              <td className="py-2.5 px-3 text-ink-muted">{arch.sizeKb} KB</td>
                              <td className="py-2.5 px-3 text-ink-subtle">{new Date(arch.created_at).toLocaleDateString()}</td>
                              <td className="py-2.5 px-3 text-right space-x-2 space-x-reverse">
                                <button
                                  onClick={() => {
                                    const blob = new Blob([JSON.stringify(arch, null, 2)], { type: "application/json" });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement("a");
                                    a.href = url;
                                    a.download = `${arch.tableName}_d1_archive.json`;
                                    a.click();
                                  }}
                                  className="text-brand hover:underline font-semibold"
                                >
                                  {"Download"}
                                </button>
                                <button
                                  onClick={() => handleDeleteD1Archive(arch.id)}
                                  className="text-danger hover:underline font-semibold"
                                >
                                  {"Delete"}
                                </button>
                              </td>
                            </tr>
                          ))}
                          {(d1Info.archives || []).length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-6 text-center text-ink-muted">
                                {"No archived tables in D1 currently."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-center py-6 text-ink-muted">{"Unable to connect to D1 database."}</p>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* TAB: Database Export Center */}
      {activeTab === "export" && (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={"Database Export & Backup Center [SAVE]"}
              description={"Export complete backups of production databases for analysis and safety."}
            />
            <CardBody className="space-y-6">
              <div className="rounded-xl border border-surface-border bg-surface-subtle p-4 space-y-4 text-start">
                <h3 className="font-bold text-ink text-sm">[LIST] {"Select Datasets to Export"}</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { id: "profiles", name: "User Profiles (profiles)" },
                    { id: "teams", name: "Management Teams (teams)" },
                    { id: "tasks", name: "Task Center (tasks)" },

                    { id: "courses", name: "Learning Courses (courses)" },
                    { id: "ledger", name: "Coins Ledger (ledger)" },
                    { id: "notifications", name: "Notifications History (notifications)" }
                  ].map((col) => (
                    <label key={col.id} className="flex items-center gap-2 text-xs text-ink cursor-pointer hover:text-brand transition-colors">
                      <input
                        type="checkbox"
                        checked={exportSel.includes(col.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setExportSel(prev => [...prev, col.id]);
                          } else {
                            setExportSel(prev => prev.filter(x => x !== col.id));
                          }
                        }}
                        className="rounded border-surface-border text-brand focus:ring-brand size-4"
                      />
                      <span>{col.name}</span>
                    </label>
                  ))}
                </div>

                <div className="pt-4 border-t border-surface-border/50 flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <Button
                    onClick={handleExecuteExport}
                    disabled={exporting || exportSel.length === 0}
                    variant="primary"
                  >
                     {exporting ? ("Exporting...") : ("Generate Export Data")}
                  </Button>
                  
                  {exporting && (
                    <div className="w-full sm:w-1/2 bg-surface-border rounded-full h-2.5 overflow-hidden">
                      <div className="bg-brand h-full transition-all duration-300" style={{ width: `${exportProgress}%` }} />
                    </div>
                  )}
                </div>
              </div>

              {exportResult && (
                <div className="rounded-xl border border-surface-border bg-surface p-4 space-y-4 text-start">
                  <div className="flex justify-between items-center border-b border-surface-border pb-2">
                    <h3 className="font-bold text-ink text-sm">[PKG] {"Export Output Summary"}</h3>
                    <Badge tone={exportResult.metadata.integrity.passed ? "success" : "danger"}>
                      {exportResult.metadata.integrity.passed ? "Integrity OK" : "Integrity Failure"}
                    </Badge>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3 text-xs">
                    <div className="bg-surface-subtle p-3 rounded-lg">
                      <span className="text-ink-subtle block mb-1">Time Generated</span>
                      <strong className="text-ink font-mono">{new Date(exportResult.metadata.timestamp).toLocaleString()}</strong>
                    </div>
                    <div className="bg-surface-subtle p-3 rounded-lg">
                      <span className="text-ink-subtle block mb-1">Total Records Exported</span>
                      <strong className="text-ink font-bold">
                        {Object.values(exportResult.metadata.counts).reduce((a: any, b: any) => a + b, 0) as any} rows
                      </strong>
                    </div>
                    <div className="bg-surface-subtle p-3 rounded-lg">
                      <span className="text-ink-subtle block mb-1">Status Verification</span>
                      <strong className="text-ink font-semibold">
                        {exportResult.metadata.integrity.passed ? "Data is fully consistent" : "Discrepancies found"}
                      </strong>
                    </div>
                  </div>

                  {exportResult.metadata.integrity.errors.length > 0 && (
                    <div className="p-3 bg-danger/5 rounded-lg border border-danger/10 text-xs text-danger space-y-1">
                      <span className="font-bold block">[!]️ Integrity Validation Details:</span>
                      <ul className="list-disc ps-4 space-y-0.5">
                        {exportResult.metadata.integrity.errors.map((err: string, i: number) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <a
                      href={`data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(exportResult.data, null, 2))}`}
                      download={`way_makers_backup_${new Date().toISOString().split("T")[0]}.json`}
                      className="inline-flex h-11 items-center justify-center rounded-lg bg-brand hover:bg-brand/90 px-4 text-sm font-semibold text-brand-fg transition-all shadow-sm shadow-brand/10"
                    >
                      ️ {"Download Backup File (.json)"}
                    </a>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* TAB: System Integrity Audit */}
      {activeTab === "system-audit" && (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={"System Integrity & Relationship Audit [SEC]️"}
              description={"Audit references and synchronization across Supabase, Neon and CockroachDB."}
            />
            <CardBody className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface-subtle p-4 rounded-xl border border-surface-border">
                <div className="text-start">
                  <h3 className="font-bold text-ink text-sm">[TOOL] {"Automated Relationship Realignment"}</h3>
                  <p className="text-xs text-ink-muted mt-1">
                    {"Sync missing profile tables and clean broken references across CockroachDB, Neon and Supabase."}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    onClick={() => handleRunSystemRepair("repair_sync")}
                    disabled={repairingAudit}
                    variant="primary"
                    size="sm"
                  >
                    [TOOL]️ {repairingAudit ? "..." : ("Sync Profiles & Teams")}
                  </Button>
                  <Button
                    onClick={() => handleRunSystemRepair("clean_orphaned_teams")}
                    disabled={repairingAudit}
                    variant="outline"
                    className="text-danger border-danger/20 hover:bg-danger/5"
                    size="sm"
                  >
                    [DEL]️ {"Clean Orphan References"}
                  </Button>
                </div>
              </div>

              {loadingSysAudit ? (
                <p className="text-center py-6 text-ink-muted">{"Running database validation scan..."}</p>
              ) : (
                <div className="space-y-6">
                  {/* Status counts summary */}
                  {sysAuditReport && (
                    <div className="grid gap-4 sm:grid-cols-3 text-xs text-start">
                      <div className="bg-surface p-3 rounded-lg border border-surface-border">
                        <span className="text-ink-subtle block mb-1">Supabase profiles</span>
                        <strong className="text-ink text-lg">{sysAuditReport.supabaseProfilesCount}</strong>
                      </div>
                      <div className="bg-surface p-3 rounded-lg border border-surface-border">
                        <span className="text-ink-subtle block mb-1">Neon profiles sync</span>
                        <strong className="text-ink text-lg">{sysAuditReport.neonProfilesCount}</strong>
                      </div>
                      <div className="bg-surface p-3 rounded-lg border border-surface-border">
                        <span className="text-ink-subtle block mb-1">Cockroach profiles sync</span>
                        <strong className="text-ink text-lg">{sysAuditReport.cockroachProfilesCount}</strong>
                      </div>
                    </div>
                  )}

                  {/* Issues Table */}
                  <div className="rounded-xl border border-surface-border overflow-hidden">
                    <table className="w-full text-sm text-ink-muted">
                      <thead>
                        <tr className="border-b border-surface-border bg-surface-subtle">
                          <th className="py-3 px-4 text-start">{"Category"}</th>
                          <th className="py-3 px-4 text-center">{"Severity"}</th>
                          <th className="py-3 px-4 text-start">{"Description / Details"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sysAuditIssues.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="py-8 text-center text-success bg-success/5 font-semibold text-xs">
                               {"Congratulations! No broken references or data inconsistencies found."}
                            </td>
                          </tr>
                        ) : (
                          sysAuditIssues.map((issue, idx) => (
                            <tr key={idx} className="border-b border-surface-border/50 hover:bg-surface-subtle/10 text-xs">
                              <td className="py-3 px-4 text-start font-medium text-ink">{issue.category}</td>
                              <td className="py-3 px-4 text-center">
                                <Badge tone={issue.type === "error" ? "danger" : "warning"} className="text-[10px]">
                                  {issue.type.toUpperCase()}
                                </Badge>
                              </td>
                              <td className="py-3 px-4 text-start text-ink-muted leading-relaxed font-mono">{issue.msg}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* TAB: Learning Management */}
      {activeTab === "learning" && (
        <div className="space-y-6">
          {/* Learning Hub Statistics */}
          <div className="grid gap-4 sm:grid-cols-4">
            <Card>
              <CardBody className="text-center py-5 space-y-1">
                <span className="text-2xl">[MAP]️</span>
                <p className="text-xl font-extrabold text-ink">{roadmaps.length}</p>
                <p className="text-[10px] text-ink-subtle">{"Total Roadmaps"}</p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="text-center py-5 space-y-1">
                <span className="text-2xl">[GRP]</span>
                <p className="text-xl font-extrabold text-ink">{roadmapAssignments.length}</p>
                <p className="text-[10px] text-ink-subtle">{"Active Learners Assigned"}</p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="text-center py-5 space-y-1 text-warning">
                <span className="text-2xl">[SLEEP]</span>
                <p className="text-xl font-extrabold text-ink">
                  {users.filter(u => u.team_id && !roadmapAssignments.some(a => a.user_id === u.id && a.progress > 0)).length}
                </p>
                <p className="text-[10px] text-ink-subtle">{"Inactive Learners"}</p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="text-center py-5 space-y-1 text-success">
                <span className="text-2xl">[STAT]</span>
                <p className="text-xl font-extrabold text-ink">
                  {roadmapAssignments.length > 0
                    ? Math.round(roadmapAssignments.reduce((acc, curr) => acc + (curr.progress || 0), 0) / roadmapAssignments.length)
                    : 0}%
                </p>
                <p className="text-[10px] text-ink-subtle">{"Avg Roadmap Completion"}</p>
              </CardBody>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Roadmap Creator CRUD Form */}
            <Card>
              <CardHeader
                title="Create Learning Roadmap"
                description="Bundle courses sequentially as a roadmap."
              />
              <CardBody>
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!roadmapTitleAr || roadmapCoursesList.length === 0) return;
                    createRoadmap({
                      title: roadmapTitleAr,
                      description: roadmapDescAr,
                      course_ids: roadmapCoursesList
                    });
                    setRoadmapTitleAr("");
                    setRoadmapDescAr("");
                    setRoadmapCoursesList([]);
                    triggerToast("Learning roadmap created successfully");
                  }} 
                  className="space-y-4 text-start text-xs"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Roadmap Title *"
                      required
                      value={roadmapTitleAr}
                      onChange={(e) => setRoadmapTitleAr(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Textarea
                      label="Description"
                      value={roadmapDescAr}
                      onChange={(e) => setRoadmapDescAr(e.target.value)}
                      rows={2}
                    />
                  </div>

                  {/* Course list checklist */}
                  <div className="space-y-2">
                    <label className="font-bold text-ink-muted uppercase block">{"Select Roadmap Courses (in order) *"}</label>
                    <div className="max-h-[150px] overflow-y-auto border border-surface-border rounded-lg p-2.5 space-y-1.5 bg-surface/50">
                      {getStoreCourses().map((course) => {
                        const isChecked = roadmapCoursesList.includes(course.id);
                        return (
                          <label key={course.id} className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-surface-subtle">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setRoadmapCoursesList([...roadmapCoursesList, course.id]);
                                } else {
                                  setRoadmapCoursesList(roadmapCoursesList.filter(id => id !== course.id));
                                }
                              }}
                              className="w-4 h-4 rounded text-brand focus:ring-0"
                            />
                            <span className="text-ink-muted">
                              {course.title}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button type="submit" variant="primary">
                      + {"Create Roadmap"}
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>

            {/* Assignment & Mandatories forms */}
            <div className="space-y-6">
              {/* Assign Roadmap to User */}
              <Card>
                <CardHeader
                  title={"Assign Roadmap to Employee"}
                  description={"Set a roadmap for a specific member."}
                />
                <CardBody>
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!assignUserId) return;
                      assignRoadmapToUser(assignUserId, assignRoadmapId || null);
                      setAssignUserId("");
                      setAssignRoadmapId("");
                      triggerToast("Roadmap assigned successfully");
                    }} 
                    className="space-y-4 text-start text-xs"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-ink-muted uppercase">{"Employee *"}</label>
                        <AccessibleSelect
                          aria-label="Employee"
                          required
                          value={assignUserId}
                          onChange={setAssignUserId}
                          options={[
                            { value: "", label: "-- Select --" },
                            ...users.map(u => ({ value: u.id, label: `${u.full_name} (${u.email})` }))
                          ]}
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-ink-muted uppercase">{"Roadmap"}</label>
                        <AccessibleSelect
                          aria-label="Roadmap"
                          value={assignRoadmapId}
                          onChange={setAssignRoadmapId}
                          options={[
                            { value: "", label: "Unassign / No Roadmap" },
                            ...roadmaps.map(r => ({ value: r.id, label: r.title }))
                          ]}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end pt-1">
                      <Button type="submit" variant="primary">
                        [SAVE] {"Confirm Assignment"}
                      </Button>
                    </div>
                  </form>
                </CardBody>
              </Card>

              {/* Assign Mandatory Course to Team */}
              <Card>
                <CardHeader
                  title={"Assign Mandatory Course to Team"}
                  description={"Force a whole department team to finish a training course."}
                />
                <CardBody>
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const course = getStoreCourses().find(c => c.id === mandatoryCourseId);
                      if (!course || !mandatoryTeamId) return;

                      // Save mandatory list locally
                      const currentMand = localStorage.getItem("wm_db_mandatory_courses") 
                        ? JSON.parse(localStorage.getItem("wm_db_mandatory_courses")!) 
                        : [];
                      if (!currentMand.includes(mandatoryCourseId)) {
                        currentMand.push(mandatoryCourseId);
                        localStorage.setItem("wm_db_mandatory_courses", JSON.stringify(currentMand));
                      }

                      ScenarioEngine.trigger("mandatory_course_assigned", { 
                        courseTitle: course.title, 
                        teamId: mandatoryTeamId 
                      });

                      setMandatoryCourseId("");
                      setMandatoryTeamId("");
                      triggerToast("Mandatory course assigned to team successfully");
                      refreshStore();
                    }} 
                    className="space-y-4 text-start text-xs"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-ink-muted uppercase">{"Course *"}</label>
                        <AccessibleSelect
                          aria-label="Course"
                          required
                          value={mandatoryCourseId}
                          onChange={setMandatoryCourseId}
                          options={[
                            { value: "", label: "-- Select --" },
                            ...getStoreCourses().map(c => ({ value: c.id, label: c.title }))
                          ]}
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-ink-muted uppercase">{"Target Team *"}</label>
                        <AccessibleSelect
                          aria-label="Target Team"
                          required
                          value={mandatoryTeamId}
                          onChange={setMandatoryTeamId}
                          options={[
                            { value: "", label: "-- Select --" },
                            ...teams.map(t => ({ value: t.id, label: t.name }))
                          ]}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end pt-1">
                      <Button type="submit" variant="primary">
                        [!] {"Force Team & Notify"}
                      </Button>
                    </div>
                  </form>
                </CardBody>
              </Card>
            </div>
          </div>

          {/* Roadmaps List */}
          <Card>
            <CardHeader
              title={"Configured Learning Roadmaps"}
            />
            <CardBody className="overflow-x-auto text-xs text-ink-muted">
              <table className="w-full text-start">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-subtle">
                    <th className="py-2.5 px-3 font-semibold">{"Roadmap Title"}</th>
                    <th className="py-2.5 px-3 font-semibold">{"Description"}</th>
                    <th className="py-2.5 px-3 text-center font-semibold">{"Courses Count"}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{"Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  {roadmaps.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center italic text-ink-subtle">
                        {"No roadmaps configured."}
                      </td>
                    </tr>
                  ) : (
                    roadmaps.map((r) => (
                      <tr key={r.id} className="border-b border-surface-border/50 hover:bg-slate-50/5">
                        <td className="py-3 px-3 font-bold text-ink">{r.title}</td>
                        <td className="py-3 px-3 leading-relaxed text-ink-muted max-w-[250px] truncate" title={r.description}>
                          {r.description}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-ink">{(r.course_ids || []).length}</td>
                        <td className="py-3 px-3 text-end">
                          <Button size="sm" variant="outline" className="text-rose-500 border-rose-500 hover:bg-rose-500/5 h-8 px-2.5" onClick={() => {
                            if (confirm("Are you sure you want to delete this roadmap?")) {
                              deleteRoadmap(r.id);
                              triggerToast("Roadmap deleted");
                            }
                          }}>
                            [DEL]️ {"Delete"}
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardBody>
          </Card>

          {/* Active Learners Progress Tracking Panel */}
          <Card>
            <CardHeader
              title={"Active Learners Roadmap Tracking Grid"}
            />
            <CardBody className="overflow-x-auto text-xs text-ink-muted">
              <table className="w-full text-start">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-subtle">
                    <th className="py-2.5 px-3 font-semibold">{"Employee"}</th>
                    <th className="py-2.5 px-3 font-semibold">{"Assigned Roadmap"}</th>
                    <th className="py-2.5 px-3 text-center font-semibold">{"Completed Courses"}</th>
                    <th className="py-2.5 px-3 text-center font-semibold">{"Progress Rate"}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{"Status"}</th>
                  </tr>
                </thead>
                <tbody>
                  {roadmapAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center italic text-ink-subtle">
                        {"No active learning assignments found."}
                      </td>
                    </tr>
                  ) : (
                    roadmapAssignments.map((assign, idx) => {
                      const u = users.find(userObj => userObj.id === assign.user_id);
                      const roadmap = roadmaps.find(r => r.id === assign.roadmap_id);
                      if (!u || !roadmap) return null;

                      return (
                        <tr key={idx} className="border-b border-surface-border/50 hover:bg-slate-50/5">
                          <td className="py-3 px-3 font-bold text-ink">{u.full_name}</td>
                          <td className="py-3 px-3 font-medium text-ink-muted">{roadmap.title}</td>
                          <td className="py-3 px-3 text-center font-mono font-bold">{assign.completed_count || 0} / {(roadmap.course_ids || []).length}</td>
                          <td className="py-3 px-3 text-center">
                            <span className="font-mono font-bold text-brand">{assign.progress || 0}%</span>
                          </td>
                          <td className="py-3 px-3 text-end">
                            <Badge tone={assign.progress === 100 ? "success" : assign.progress > 0 ? "info" : "neutral"}>
                              {assign.progress === 100 ? ("Finished") : assign.progress > 0 ? ("In Progress") : ("Not Started")}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </div>
      )}

      {mgmtUser && (
        <Modal
          open={!!mgmtUser}
          onClose={() => setMgmtUser(null)}
          title={
            <div className="flex items-center gap-3">
              <span className="text-xl">[CFG]️</span>
              <div className="text-start">
                <span className="block font-bold text-base text-ink">
                  {`Manage Member: ${mgmtUser.full_name}`}
                </span>
                <span className="block text-[10px] font-mono text-ink-subtle">{mgmtUser.email}</span>
              </div>
            </div>
          }
          size="lg"
        >
          <div className="flex flex-col md:flex-row gap-6 min-h-[500px] text-start">
            {/* Modal Navigation Sidebar */}
            <div className="flex flex-wrap md:flex-col gap-1 shrink-0 md:w-48 border-b md:border-b-0 md:border-e border-surface-border pb-4 md:pb-0 md:pe-4 text-xs font-semibold">
              <button
                onClick={() => setModalTab("overview")}
                className={`w-full py-2.5 px-3 rounded-lg text-start transition-all ${
                  modalTab === "overview"
                    ? "bg-brand/10 text-brand"
                    : "text-ink-muted hover:bg-surface-subtle"
                }`}
              >
                [USR] {"Profile & Actions"}
              </button>
              <button
                onClick={() => setModalTab("economy")}
                className={`w-full py-2.5 px-3 rounded-lg text-start transition-all ${
                  modalTab === "economy"
                    ? "bg-brand/10 text-brand"
                    : "text-ink-muted hover:bg-surface-subtle"
                }`}
              >
                🪙 {"Coins, XP & Badges"}
              </button>
              <button
                onClick={() => setModalTab("work")}
                className={`w-full py-2.5 px-3 rounded-lg text-start transition-all ${
                  modalTab === "work"
                    ? "bg-brand/10 text-brand"
                    : "text-ink-muted hover:bg-surface-subtle"
                }`}
              >
                [MGMT] {"Tasks & Activity"}
              </button>
              <button
                onClick={() => setModalTab("notes")}
                className={`w-full py-2.5 px-3 rounded-lg text-start transition-all ${
                  modalTab === "notes"
                    ? "bg-brand/10 text-brand"
                    : "text-ink-muted hover:bg-surface-subtle"
                }`}
              >
                [NOTE] {"Notes & Notifications"}
              </button>
            </div>

            {/* Modal Tab Content Area */}
            <div className="flex-1 space-y-6 max-h-[550px] overflow-y-auto pe-1">
              {/* TAB 1: OVERVIEW & ACTIONS */}
              {modalTab === "overview" && (
                <div className="space-y-6 animate-fade-in">
                  {/* Identity Box */}
                  <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl border border-surface-border bg-surface-subtle/50">
                    <div className="h-16 w-16 rounded-full bg-brand/10 text-brand flex items-center justify-center font-bold text-xl shrink-0">
                      {mgmtUser.full_name?.charAt(0) || "U"}
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-ink text-base">{mgmtUser.full_name}</h4>
                      <p className="text-xs text-ink-muted font-mono">{mgmtUser.email}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="inline-flex items-center rounded-full bg-brand/10 text-brand text-[10px] font-bold px-2 py-0.5 border border-brand/20">
                          {"Reliability: "} {mgmtUser.reliability_score || 100}%
                        </span>
                        <span className="inline-flex items-center rounded-full bg-success/10 text-success text-[10px] font-bold px-2 py-0.5 border border-success/20">
                          🪙 {mgmtUser.coins_balance || 0} {"coins"}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-warning/10 text-warning text-[10px] font-bold px-2 py-0.5 border border-warning/20">
                          XP {mgmtUser.xp || 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Profile Edit Form */}
                  <div className="space-y-4 border-t border-surface-border pt-4">
                    <h4 className="font-bold text-ink text-sm">{"Edit Basic Information"}</h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label={"Full Name"}
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                      />
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-ink">
                          {"Assigned Team"}
                        </label>
                        <AccessibleSelect
                          aria-label="Assigned Team"
                          value={editTeamId}
                          onChange={setEditTeamId}
                          options={[
                            { value: "", label: "No Team" },
                            ...teams.map((t) => ({ value: t.id, label: t.name }))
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
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-32 overflow-y-auto p-2 border border-surface-border rounded-lg bg-surface-subtle/30">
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
                                  className={`flex items-center justify-between px-2 py-1.5 rounded text-start text-[11px] font-medium transition-all ${
                                    isPrimary
                                      ? "bg-brand/10 text-brand border border-brand/30 opacity-70 cursor-not-allowed"
                                      : isSelected
                                      ? "bg-success/15 text-success border border-success/40 font-bold"
                                      : "bg-surface text-ink-muted border border-surface-border hover:border-ink-subtle"
                                  }`}
                                >
                                  <span className="truncate">{t.name}</span>
                                  <span className="shrink-0 ms-1 text-[10px]">
                                    {isPrimary ? "[PRIMARY]" : isSelected ? "[x]" : "[ ]"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-ink">
                          {"Role"}
                        </label>
                        <AccessibleSelect
                          aria-label="Role"
                          value={editRole}
                          onChange={(val) => setEditRole(val as Role)}
                          options={[
                            { value: "member", label: "Member" },
                            { value: "team_lead", label: "Team Lead" },
                            { value: "admin", label: "Admin" },
                            { value: "owner", label: "Owner" }
                          ]}
                        />
                      </div>
                      <div className="flex items-end pb-1 gap-2">
                        <Button onClick={() => { setEditRole("admin"); }} variant="outline" size="sm" className="text-xs flex-1 justify-center">
                          [FAST] {"Promote Admin"}
                        </Button>
                        <Button onClick={() => { setEditRole("member"); }} variant="outline" size="sm" className="text-xs flex-1 justify-center">
                          [STAT] {"Demote Member"}
                        </Button>
                      </div>
                    </div>
                    <Textarea
                      label={"Bio"}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder={"Short bio about the member..."}
                      rows={2}
                    />
                    <div className="flex justify-end pt-2">
                      <Button onClick={handleSaveMgmtProfile} variant="primary" size="sm">
                        [SAVE] {"Save Changes"}
                      </Button>
                    </div>
                  </div>

                  {/* Account Action Section */}
                  <div className="space-y-4 border-t border-surface-border pt-4">
                    <h4 className="font-bold text-danger text-sm">{"Critical Account Actions"}</h4>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {/* Freeze Button */}
                      <button
                        onClick={handleToggleFreeze}
                        className={`p-3 rounded-lg border text-center transition-all text-xs font-semibold ${
                          mgmtUser.frozen
                            ? "bg-success/10 border-success text-success hover:bg-success/20"
                            : "bg-danger/5 border-danger/20 text-danger hover:bg-danger/10"
                        }`}
                      >
                        [!]️ {mgmtUser.frozen ? ("Unfreeze Account") : ("Freeze Account")}
                      </button>

                      {/* Reset Password */}
                      <button
                        onClick={() => handleResetPassword(mgmtUser.id, mgmtUser.full_name)}
                        className="p-3 rounded-lg border border-surface-border bg-surface text-ink hover:bg-surface-subtle text-center text-xs font-semibold transition-all"
                      >
                        [KEY] {"Password Reset"}
                      </button>

                      {/* Delete Account */}
                      <button
                        onClick={() => handleDeleteUser(mgmtUser.id, mgmtUser.email)}
                        disabled={mgmtUser.id === user?.id}
                        className="p-3 rounded-lg border border-danger/20 bg-danger/5 text-danger hover:bg-danger/10 text-center text-xs font-semibold transition-all disabled:opacity-50"
                      >
                        [!] {"Delete Account"}
                      </button>
                    </div>

                    {/* Suspension Bar */}
                    <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle/40 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-ink">
                           {"Suspend Account Temporarily"}
                        </span>
                        {mgmtUser.suspended_until && new Date(mgmtUser.suspended_until).getTime() > Date.now() && (
                          <span className="text-[10px] bg-danger/10 text-danger px-2 py-0.5 rounded font-bold">
                            {"Currently Suspended"}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => handleSetSuspension(3)} className="px-3 py-1.5 rounded bg-surface border border-surface-border hover:bg-surface-subtle text-[11px] text-ink font-semibold transition-all">
                          3 {"days"}
                        </button>
                        <button onClick={() => handleSetSuspension(7)} className="px-3 py-1.5 rounded bg-surface border border-surface-border hover:bg-surface-subtle text-[11px] text-ink font-semibold transition-all">
                          7 {"days"}
                        </button>
                        <button onClick={() => handleSetSuspension(30)} className="px-3 py-1.5 rounded bg-surface border border-surface-border hover:bg-surface-subtle text-[11px] text-ink font-semibold transition-all">
                          30 {"days"}
                        </button>
                        {mgmtUser.suspended_until && (
                          <button onClick={() => handleSetSuspension(null)} className="px-3 py-1.5 rounded bg-success/10 border border-success/20 text-success text-[11px] font-semibold hover:bg-success/20 transition-all">
                            [UNLK] {"Reactivate Now"}
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2 items-center">
                        <input
                          type="date"
                          value={suspendDate}
                          onChange={(e) => setSuspendDate(e.target.value)}
                          className="rounded border border-surface-border bg-surface px-2 py-1.5 text-xs text-ink focus:outline-none"
                        />
                        <Button onClick={() => handleSetSuspension(null)} size="sm" variant="outline" className="text-xs">
                          {"Set Custom Date"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ECONOMY & BADGES */}
              {modalTab === "economy" && (
                <div className="space-y-6 animate-fade-in">
                  {/* Stats Reset Bar */}
                  <div className="flex justify-between items-center p-3 rounded-lg bg-warning/5 border border-warning/20">
                    <div className="text-start">
                      <h4 className="font-bold text-ink text-xs">{"Reset Account Statistics"}</h4>
                      <p className="text-[10px] text-ink-subtle">{"Clear coins, XP, and reset reliability back to 100%."}</p>
                    </div>
                    <Button onClick={handleResetMgmtStats} size="sm" className="text-xs text-warning border-warning/20 hover:bg-warning/10" variant="outline">
                      [SYNC] {"Reset Statistics"}
                    </Button>
                  </div>

                  {/* Coins Adjustment Box */}
                  <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle/30 space-y-3">
                    <h4 className="font-bold text-ink text-xs">🪙 {"Adjust Coins Balance"}</h4>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={coinAdj}
                        onChange={(e) => setCoinAdj(e.target.value)}
                        placeholder={"Amount..."}
                        className="w-full max-w-[120px] rounded border border-surface-border bg-surface px-2 py-1.5 text-xs text-ink focus:outline-none"
                      />
                      <Button onClick={() => handleMgmtAdjustEconomy("coins", "add")} size="sm" variant="primary" className="text-xs">
                        + {"Add Coins"}
                      </Button>
                      <Button onClick={() => handleMgmtAdjustEconomy("coins", "deduct")} size="sm" variant="outline" className="text-xs text-danger border-danger/20 hover:bg-danger/5">
                        - {"Deduct"}
                      </Button>
                    </div>
                  </div>

                  {/* XP Adjustment Box */}
                  <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle/30 space-y-3">
                    <h4 className="font-bold text-ink text-xs"> {"Adjust XP Points"}</h4>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={xpAdj}
                        onChange={(e) => setXpAdj(e.target.value)}
                        placeholder={"Points..."}
                        className="w-full max-w-[120px] rounded border border-surface-border bg-surface px-2 py-1.5 text-xs text-ink focus:outline-none"
                      />
                      <Button onClick={() => handleMgmtAdjustEconomy("xp", "add")} size="sm" variant="primary" className="text-xs">
                        + {"Add XP"}
                      </Button>
                      <Button onClick={() => handleMgmtAdjustEconomy("xp", "deduct")} size="sm" variant="outline" className="text-xs text-danger border-danger/20 hover:bg-danger/5">
                        - {"Deduct"}
                      </Button>
                    </div>
                  </div>

                  {/* Badges Assignment Checklist */}
                  <div className="space-y-3 border-t border-surface-border pt-4 text-start">
                    <h4 className="font-bold text-ink text-sm font-semibold">[BDG] {"Assign / Revoke Badges"}</h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        { code: "innovator", label: "[TIPS] Innovator Badge" },
                        { code: "solver", label: "[TOOL]️ Problem Solver" },
                        { code: "master", label: "[EDU] Master Expert" },
                        { code: "champion", label: "[WIN] Champion Badge" },
                        { code: "collaborator", label: "[PR] Team Collaborator" }
                      ].map((badge) => {
                        const hasBadge = (mgmtUser.badges || []).includes(badge.code);
                        return (
                          <div
                            key={badge.code}
                            onClick={() => handleToggleBadge(badge.code)}
                            className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                              hasBadge
                                ? "bg-brand/5 border-brand text-brand font-bold"
                                : "bg-surface border-surface-border text-ink-muted hover:bg-surface-subtle"
                            }`}
                          >
                            <span className="text-xs">{badge.label}</span>
                            <input
                              type="checkbox"
                              checked={hasBadge}
                              readOnly
                              className="h-4 w-4 rounded text-brand focus:ring-0"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: TASKS & WORK HISTORY */}
              {modalTab === "work" && (
                <div className="space-y-6 animate-fade-in">
                  {/* Task Summary Counts */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="bg-surface p-3 rounded-lg border border-surface-border text-center">
                      <span className="text-ink-subtle text-[10px] block mb-0.5">{"Total Tasks"}</span>
                      <strong className="text-ink text-base font-mono">
                        {tasks.filter(t => t.assignee_id === mgmtUser.id).length}
                      </strong>
                    </div>
                    <div className="bg-surface p-3 rounded-lg border border-surface-border text-center">
                      <span className="text-success text-[10px] block mb-0.5">{"Completed"}</span>
                      <strong className="text-success text-base font-mono">
                        {tasks.filter(t => t.assignee_id === mgmtUser.id && t.status === "accepted").length}
                      </strong>
                    </div>
                    <div className="bg-surface p-3 rounded-lg border border-surface-border text-center">
                      <span className="text-warning text-[10px] block mb-0.5">{"Under Review"}</span>
                      <strong className="text-warning text-base font-mono">
                        {tasks.filter(t => t.assignee_id === mgmtUser.id && t.status === "submitted").length}
                      </strong>
                    </div>
                  </div>

                  {/* Tasks List */}
                  <div className="space-y-2 border-t border-surface-border pt-4">
                    <h4 className="font-bold text-ink text-xs">{"Assigned Task List"}</h4>
                    {tasks.filter(t => t.assignee_id === mgmtUser.id).length === 0 ? (
                      <p className="text-xs text-ink-subtle italic">{"No tasks assigned to this member."}</p>
                    ) : (
                      <div className="space-y-2">
                        {tasks
                          .filter(t => t.assignee_id === mgmtUser.id)
                          .map((t) => (
                            <div key={t.id} className="flex justify-between items-center p-2 rounded border border-surface-border bg-surface text-xs text-ink-muted">
                              <span className="font-medium truncate max-w-[200px]" title={t.title}>
                                {t.title}
                              </span>
                              <Badge tone={t.status === "accepted" ? "success" : t.status === "submitted" ? "warning" : t.status === "in_progress" ? "info" : "neutral"} className="text-[8px] uppercase">
                                {t.status}
                              </Badge>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  {/* Learning Courses History */}
                  <div className="space-y-2 border-t border-surface-border pt-4">
                    <h4 className="font-bold text-ink text-xs">[EDU] {"Learning Progress & Courses"}</h4>
                    <div className="space-y-2 text-xs">
                      {[
                        { title: "Basic Video Editing & Post Production", status: "completed", date: "2026-05-10" },
                        { title: "Project Quality & Delivery Guidelines", status: "completed", date: "2026-06-01" },
                        { title: "Advanced Audio Engineering & Performance", status: "active", date: "2026-06-15" }
                      ].map((c, i) => (
                        <div key={i} className="flex justify-between items-center p-2 rounded border border-surface-border bg-surface">
                          <span className="font-medium text-ink-muted">{c.title}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${c.status === "completed" ? "bg-success/10 text-success" : "bg-info/10 text-info"}`}>
                            {c.status === "completed" ? ("Completed") : ("Active")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Meetings Attendance Logs */}
                  <div className="space-y-2 border-t border-surface-border pt-4">
                    <h4 className="font-bold text-ink text-xs">[DATE] {"Meetings & Attendance History"}</h4>
                    <div className="space-y-2 text-xs">
                      {[
                        { topic: "Weekly Department Review Meeting", attendance: "present", time: "2026-06-25" },
                        { topic: "Monthly Goals & KPIs Align Session", attendance: "present", time: "2026-06-20" },
                        { topic: "Content Quality Improvement Workshop", attendance: "absent", time: "2026-06-12" }
                      ].map((m, i) => (
                        <div key={i} className="flex justify-between items-center p-2 rounded border border-surface-border bg-surface">
                          <div className="text-start">
                            <span className="font-medium text-ink-muted block">{m.topic}</span>
                            <span className="text-[9px] text-ink-subtle block mt-0.5 font-mono">{m.time}</span>
                          </div>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${m.attendance === "present" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
                            {m.attendance === "present" ? ("Present") : ("Absent")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: BROADCAST & NOTES */}
              {modalTab === "notes" && (
                <div className="space-y-6 animate-fade-in">
                  {/* Private Admin Notes */}
                  <div className="space-y-3 text-start">
                    <h4 className="font-bold text-ink text-sm">[NOTE] {"Private Administrative Notes"}</h4>
                    <p className="text-xs text-ink-subtle leading-relaxed">
                      {"These internal comments are private and only visible to administrators for reviewing performance."}
                    </p>
                    <Textarea
                      label={"Comments Ledger"}
                      value={internalNoteText}
                      onChange={(e) => setInternalNoteText(e.target.value)}
                      placeholder={"Type evaluation notes, warnings, or feedback..."}
                      rows={5}
                    />
                    <div className="flex justify-end pt-1">
                      <Button onClick={handleSaveInternalNote} variant="primary" size="sm">
                        [SAVE] {"Save Internal Note"}
                      </Button>
                    </div>
                  </div>

                  {/* Send Direct Inbox Notification */}
                  <div className="space-y-3 border-t border-surface-border pt-4 text-start">
                    <h4 className="font-bold text-ink text-sm">[BELL] {"Broadcast Direct Notification"}</h4>
                    <p className="text-xs text-ink-subtle">
                      {"Send a custom notification details specifically targeting this member."}
                    </p>
                    <div className="space-y-3">
                      <Input
                        label={"Notification Title"}
                        value={directTitle}
                        onChange={(e) => setDirectTitle(e.target.value)}
                        placeholder={"e.g. Action Required: Revise Script..."}
                      />
                      <Textarea
                        label={"Message Body"}
                        value={directBody}
                        onChange={(e) => setDirectBody(e.target.value)}
                        placeholder={"Enter details for the notification inbox..."}
                        rows={3}
                      />
                      <div className="flex justify-end">
                        <Button onClick={handleSendDirectNotif} variant="primary" size="sm">
                          [FLY]️ {"Send Direct Inbox"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function TeamDriveConfigInput({
  teamId,
  initialUrl,
  triggerToast,
  refreshStore,
}: {
  teamId: string;
  initialUrl: string;
  triggerToast: (msg: string, tone?: "success" | "error" | "warning" | "info") => void;
  refreshStore: () => void;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/teams/drive-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId, url })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const storeLib = await import("@/lib/data/store");
        storeLib.updateStoreTeam(teamId, { drive_folder_url: url || null });
        triggerToast(
          "Team drive folder link updated successfully"
        );
        refreshStore();
      } else {
        throw new Error(data.error || "Failed to update link");
      }
    } catch (err: unknown) {
      console.error(err);
      triggerToast((err as Error).message || "Failed to save link", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex gap-2">
      <input
        type="text"
        placeholder="https://drive.google.com/drive/folders/..."
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        className="flex-1 h-9 rounded-lg border border-surface-border bg-surface px-3 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-brand font-mono"
        dir="ltr"
      />
      <button
        onClick={handleSave}
        disabled={saving}
        className="px-3 h-9 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-all disabled:opacity-50 flex items-center justify-center min-w-[60px]"
      >
        {saving ? ("Saving...") : ("Save")}
      </button>
    </div>
  );
}
