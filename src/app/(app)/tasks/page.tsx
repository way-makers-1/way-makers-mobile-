"use client";

import { useState, useEffect, useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea, Select } from "@/components/ui/Input";
import { AccessibleSelect } from "@/components/ui/AccessibleSelect";
import { CalendarIcon, CoinIcon, DashboardIcon, LearningIcon, ClockIcon, SearchIcon } from "@/components/ui/Icon";
import { useStore } from "@/components/providers/StoreProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import type { Task, TaskStatus, TaskPriority, User, Team, TaskSubmission } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

type Tab = "my" | "team" | "completed";
type ViewMode = "list" | "kanban";

const STATUS_BADGE_TONE: Record<TaskStatus, "info" | "warning" | "success" | "danger"> = {
  assigned: "info",
  in_progress: "warning",
  submitted: "warning",
  accepted: "success",
  revision: "danger",
};

export default function TasksPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("my");
  const [viewMode, setViewMode] = useState<ViewMode>("kanban");

  // State integration
  const {
    tasks,
    users,
    comments,
    attachments,
    createTask,
    updateTaskStatus,
    deleteTask,
    editTask,
    addTaskComment,
    addTaskAttachment,
    recordSubmission,
    fetchSubmissions,
    reviewSubmission,
    deleteSubmission,
    teams,
  } = useStore();

  const userId = user?.id ?? "user-ahmed";
  const teamId = user?.team_id ?? "";
  const userRole = user?.role ?? "member";
  const isAdminOrOwner = ["owner", "admin", "super_admin"].includes(userRole);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterAssignee, setFilterAssignee] = useState<string>("all");
  const [filterTeam, setFilterTeam] = useState<string>("all");

  // Productivity widgets states
  // 1. Pomodoro Timer
  const [pomodoroMinutes, setPomodoroMinutes] = useState(25);
  const [pomodoroSeconds, setPomodoroSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // 2. Personal Quick Notes
  const [quickNotes, setQuickNotes] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedNotes = window.localStorage.getItem(`wm_quick_notes_${userId}`);
      if (savedNotes) setQuickNotes(savedNotes);
    }
  }, [userId]);

  const handleNotesChange = (val: string) => {
    setQuickNotes(val);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(`wm_quick_notes_${userId}`, val);
    }
  };

  // Pomodoro timer ticker
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        if (pomodoroSeconds > 0) {
          setPomodoroSeconds(prev => prev - 1);
        } else if (pomodoroMinutes > 0) {
          setPomodoroMinutes(prev => prev - 1);
          setPomodoroSeconds(59);
        } else {
          // Timer ended
          setIsTimerRunning(false);
          if (timerRef.current) clearInterval(timerRef.current);
          alert("Focus session finished! Take a break.");
          setPomodoroMinutes(25);
          setPomodoroSeconds(0);
        }
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning, pomodoroMinutes, pomodoroSeconds]);

  const handleToggleTimer = () => {
    setIsTimerRunning(!isTimerRunning);
  };

  const handleResetTimer = () => {
    setIsTimerRunning(false);
    setPomodoroMinutes(25);
    setPomodoroSeconds(0);
  };

  // Derived tasks lists matching context criteria
  const visibleTasks = tasks.filter((task) => {
    // 1. Role boundaries: Team lead sees only their team. Members see own or team tasks. Admins/owners see all.
    if (!isAdminOrOwner) {
      const isMyTask = task.assignee_id === userId || task.creator_id === userId;
      const isSameTeam = task.team_id && task.team_id === teamId;
      if (!isMyTask && !isSameTeam) {
        return false;
      }
    }

    // 2. Tab filter logic
    if (activeTab === "my") {
      return task.assignee_id === userId && task.status !== "accepted";
    }
    if (activeTab === "team") {
      if (isAdminOrOwner) {
        // Admins see other team tasks (filtered by team selection if chosen)
        return task.status !== "accepted";
      }
      return task.team_id === teamId && task.assignee_id !== userId && task.status !== "accepted";
    }
    // Completed
    if (isAdminOrOwner) {
      return task.status === "accepted";
    }
    if (userRole === "team_lead") {
      return task.team_id === teamId && task.status === "accepted";
    }
    return task.assignee_id === userId && task.status === "accepted";
  });

  // Apply Search query & filters
  const filteredTasks = visibleTasks.filter((task) => {
    const titleText = task.title.toLowerCase();
    const descText = task.description.toLowerCase();
    const searchMatch = titleText.includes(searchQuery.toLowerCase()) || descText.includes(searchQuery.toLowerCase());
    
    const priorityMatch = filterPriority === "all" || task.priority === filterPriority;
    const statusMatch = filterStatus === "all" || task.status === filterStatus;
    const assigneeMatch = filterAssignee === "all" || task.assignee_id === filterAssignee;
    const teamMatch = filterTeam === "all" || task.team_id === filterTeam;

    return searchMatch && priorityMatch && statusMatch && assigneeMatch && teamMatch;
  });

  // Stats calculation
  const totalMyCompleted = tasks.filter(t => t.assignee_id === userId && t.status === "accepted").length;
  const totalTeamCompleted = tasks.filter(t => t.team_id === teamId && t.status === "accepted").length;
  const coinsEarned = tasks
    .filter(t => t.assignee_id === userId && t.status === "accepted")
    .reduce((sum, t) => sum + t.coins_reward, 0);

  const myTasksCount = tasks.filter(t => t.assignee_id === userId).length;
  const myCompletedOnTime = tasks.filter(t => {
    if (t.assignee_id !== userId || t.status !== "accepted") return false;
    if (!t.due_date || !t.completed_at) return true;
    return new Date(t.completed_at) <= new Date(t.due_date);
  }).length;
  const reliabilityRate = myTasksCount > 0 ? Math.round((totalMyCompleted / myTasksCount) * 100) : 100;

  // Form Modals states
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditingTask, setIsEditingTask] = useState(false);

  // Edit/Reassign form states
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<TaskPriority>("medium");
  const [editDueDate, setEditDueDate] = useState("");
  const [editCoinsReward, setEditCoinsReward] = useState("");
  const [editXpReward, setEditXpReward] = useState("");
  const [editAssigneeId, setEditAssigneeId] = useState("");
  const [editTeamId, setEditTeamId] = useState("");

  // Create form states
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskCoinsReward, setTaskCoinsReward] = useState("100");
  const [taskXpReward, setTaskXpReward] = useState("100");

  // Intelligent Assignment engine state
  type AssignmentType = "single" | "multiple-same" | "multiple-diff" | "entire-team" | "multiple-teams" | "entire-org" | "role" | "custom";
  const [assignmentType, setAssignmentType] = useState<AssignmentType>("single");

  // Selection stores for different scenarios
  const [singleAssigneeId, setSingleAssigneeId] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("");
  const [multipleSameMembers, setMultipleSameMembers] = useState<string[]>([]);
  const [multipleDiffMembers, setMultipleDiffMembers] = useState<string[]>([]);
  const [multipleTeams, setMultipleTeams] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState(""); // Maps to teams
  const [customTeams, setCustomTeams] = useState<string[]>([]);
  const [customRole, setCustomRole] = useState(""); // Admin roles filter

  // Comments / attachments states
  const [commentText, setCommentText] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");

  const [submissionFileName, setSubmissionFileName] = useState("");
  const [submissionUrl, setSubmissionUrl] = useState("");
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmissionId, setReviewSubmissionId] = useState<string | null>(null);

  // Redesigned task submission states
  const [submissionType, setSubmissionType] = useState<"upload" | "link">("upload");
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Storage Integration configurations
  const [storageConfig, setStorageConfig] = useState({
    googleDriveEnabled: false,
    storageDestination: "r2"
  });

  useEffect(() => {
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        const config = {
          googleDriveEnabled: !!data.google_drive_enabled,
          storageDestination: data.storage_destination || "r2"
        };
        setStorageConfig(config);
        if (config.googleDriveEnabled && config.storageDestination === "google_drive") {
          setSubmissionType("link");
        }
      })
      .catch((err) => console.error("Error loading config:", err));
  }, []);

  // Resolve users options based on permissions
  const eligibleMembers = users.filter(u => isAdminOrOwner || u.team_id === teamId);

  // Initialize Edit form when selecting task edit
  const handleStartEdit = () => {
    if (!selectedTask) return;
    setEditTitle(selectedTask.title);
    setEditDescription(selectedTask.description);
    setEditPriority(selectedTask.priority);
    setEditDueDate(selectedTask.due_date ? selectedTask.due_date.substring(0, 10) : "");
    setEditCoinsReward(String(selectedTask.coins_reward));
    setEditXpReward(String(selectedTask.xp_reward || 100));
    setEditAssigneeId(selectedTask.assignee_id);
    setEditTeamId(selectedTask.team_id || "");
    setIsEditingTask(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;

    await editTask(selectedTask.id, {
      title: editTitle.trim(),
      description: editDescription.trim(),
      priority: editPriority,
      due_date: editDueDate || null,
      coins_reward: parseInt(editCoinsReward) || 100,
      xp_reward: parseInt(editXpReward) || 100,
      assignee_id: editAssigneeId,
      team_id: editTeamId,
    });

    const updatedTask = tasks.find(t => t.id === selectedTask.id);
    setSelectedTask(updatedTask || null);
    setIsEditingTask(false);
  };

  const handleDeleteTask = async () => {
    if (!selectedTask) return;
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task permanently?"
    );
    if (!confirmDelete) return;

    await deleteTask(selectedTask.id);
    setSelectedTask(null);
  };

  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    // Resolve assignees based on selected scenario
    let targetAssignees: string[] = [];

    if (assignmentType === "single") {
      if (singleAssigneeId) targetAssignees = [singleAssigneeId];
    } else if (assignmentType === "multiple-same") {
      targetAssignees = multipleSameMembers;
    } else if (assignmentType === "multiple-diff") {
      targetAssignees = multipleDiffMembers;
    } else if (assignmentType === "entire-team") {
      const activeT = selectedTeam || teamId;
      targetAssignees = users.filter((u) => u.team_id === activeT).map((u) => u.id);
    } else if (assignmentType === "multiple-teams") {
      targetAssignees = users
        .filter((u) => u.team_id && multipleTeams.includes(u.team_id))
        .map((u) => u.id);
    } else if (assignmentType === "entire-org") {
      targetAssignees = users.map((u) => u.id);
    } else if (assignmentType === "role") {
      // HR, Graphic Design, Video Editing, Research, Marketing, Administration
      let mappedTeam = "";
      if (selectedRole === "HR") mappedTeam = "team-hr";
      else if (selectedRole === "Graphic Design") mappedTeam = "team-graphic-design";
      else if (selectedRole === "Video Editing") mappedTeam = "team-video-editing";
      else if (selectedRole === "Research") mappedTeam = "team-research";
      else if (selectedRole === "Marketing") mappedTeam = "team-marketing";
      else if (selectedRole === "Administration") mappedTeam = "team-management";
      else if (selectedRole === "Audio Recording") mappedTeam = "team-audio-editing";

      targetAssignees = users.filter((u) => u.team_id === mappedTeam).map((u) => u.id);
    } else if (assignmentType === "custom") {
      targetAssignees = users
        .filter((u) => {
          const matchTeam = customTeams.length === 0 || (u.team_id && customTeams.includes(u.team_id));
          const matchRole = !customRole || u.role === customRole;
          return matchTeam && matchRole;
        })
        .map((u) => u.id);
    }

    if (targetAssignees.length === 0) {
      alert("Please select at least one assignee for the task");
      return;
    }

    setIsCreatingTask(true);
    try {
      await createTask({
        title: taskTitle.trim(),
        description: taskDescription.trim(),
        assignee_ids: targetAssignees,
        creator_id: userId,
        team_id: selectedTeam || teamId,
        workspace_id: "ws-general",
        due_date: taskDueDate || null,
        coins_reward: parseInt(taskCoinsReward) || 100,
        xp_reward: parseInt(taskXpReward) || 100,
        priority: taskPriority,
      });

      // Reset Form
      setTaskTitle("");
      setTaskDescription("");
      setTaskPriority("medium");
      setTaskDueDate("");
      setTaskCoinsReward("100");
      setTaskXpReward("100");
      setAssignmentType("single");
      setSingleAssigneeId("");
      setSelectedTeam("");
      setMultipleSameMembers([]);
      setMultipleDiffMembers([]);
      setMultipleTeams([]);
      setSelectedRole("");
      setCustomTeams([]);
      setCustomRole("");
      setIsCreateOpen(false);
    } catch {
      alert(
        "Couldn't create the task. Please try again.",
      );
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !commentText.trim()) return;
    addTaskComment(selectedTask.id, commentText.trim());
    setCommentText("");
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;

    setIsSubmittingTask(true);
    try {
      if (submissionType === "upload") {
        if (!submissionFile) {
          alert("Please select a file first.");
          setIsSubmittingTask(false);
          return;
        }

        // 1. Get pre-signed upload URL from Cloudflare R2 API
        const uploadRes = await fetch("/api/tasks/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            taskId: selectedTask.id,
            fileName: submissionFile.name,
            fileType: submissionFile.type,
            fileSize: submissionFile.size,
          }),
        });

        if (!uploadRes.ok) {
          const errData = await uploadRes.json();
          throw new Error(errData.error || "Failed to generate upload URL");
        }

        const { uploadUrl, publicUrl } = await uploadRes.json();

        // 2. Perform direct PUT upload to R2
        setUploadProgress(10);
        const putRes = await fetch(uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": submissionFile.type,
          },
          body: submissionFile,
        });

        if (!putRes.ok) {
          throw new Error("Direct upload to R2 storage failed.");
        }
        setUploadProgress(100);

        // 3. Record submission metadata in database
        const sub = await recordSubmission(
          selectedTask.id,
          submissionFile.name,
          publicUrl,
          "direct_upload",
          "cloudflare_r2",
        );

        if (sub) {
          setSubmissions(prev => [sub, ...prev]);
          setSubmissionFile(null);
          setUploadProgress(0);
          
          // Refresh selected task status
          const updatedTask = tasks.find(t => t.id === selectedTask.id);
          setSelectedTask(updatedTask || null);
          alert("File uploaded and submitted successfully!");
        } else {
          throw new Error("Failed to record submission metadata in database.");
        }
      } else {
        if (!submissionFileName.trim() || !submissionUrl.trim()) return;

        // Detect provider from URL
        const urlLower = submissionUrl.trim().toLowerCase();
        let provider: string | undefined;
        if (urlLower.includes("drive.google.com")) provider = "google_drive";
        else if (urlLower.includes("onedrive.live.com") || urlLower.includes("1drv.ms")) provider = "onedrive";
        else if (urlLower.includes("dropbox.com")) provider = "dropbox";
        else if (urlLower.includes("box.com")) provider = "box";

        const sub = await recordSubmission(
          selectedTask.id,
          submissionFileName.trim(),
          submissionUrl.trim(),
          "cloud_drive",
          provider,
        );

        if (sub) {
          setSubmissions(prev => [sub, ...prev]);
          setSubmissionFileName("");
          setSubmissionUrl("");

          // Refresh selected task status
          const updatedTask = tasks.find(t => t.id === selectedTask.id);
          setSelectedTask(updatedTask || null);
          alert("Drive link submitted successfully!");
        } else {
          alert("Failed to record submission. Please try again.");
        }
      }
    } catch (err: unknown) {
      alert("Error: " + (err as Error).message);
    } finally {
      setIsSubmittingTask(false);
    }
  };

  // Fetch submissions when a task is selected
  useEffect(() => {
    if (selectedTask?.id) {
      setSubmissions([]);
      fetchSubmissions(selectedTask.id).then(setSubmissions);
    }
  }, [selectedTask?.id, fetchSubmissions]);

  const handleAddAttachment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !uploadedFileName.trim()) return;

    const fileSize = Math.floor(Math.random() * 4900000) + 100000;
    addTaskAttachment(selectedTask.id, uploadedFileName.trim(), fileSize, "#");
    setUploadedFileName("");
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const kanbanColumns: { status: TaskStatus; labelEn: string; color: string }[] = [
    { status: "assigned", labelEn: "To Do", color: "border-t-info" },
    { status: "in_progress", labelEn: "In Progress", color: "border-t-warning" },
    { status: "submitted", labelEn: "Submitted", color: "border-t-purple-500" },
    { status: "revision", labelEn: "Revision", color: "border-t-danger" },
    { status: "accepted", labelEn: "Accepted", color: "border-t-success" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page Header */}
      <PageHeader
        title={"Operations & Action Items"}
        description={"Manage departmental objectives, task execution, and operational workflows."}
        breadcrumbs={[{ label: "Operations" }]}
        actions={
          <div className="flex gap-2 items-center">
            {/* View Mode */}
            <div className="inline-flex rounded-lg border border-surface-border bg-surface-subtle p-0.5" role="group">
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  viewMode === "kanban" ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink"
                )}
              >
                {"Kanban Board"}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  viewMode === "list" ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink"
                )}
              >
                {"List View"}
              </button>
            </div>
            {/* Create Trigger */}
            {(userRole === "team_lead" || isAdminOrOwner) && (
              <Button onClick={() => setIsCreateOpen(true)}>{t("tasks.create")}</Button>
            )}
          </div>
        }
      />

      {/* Main Grid Area containing Tasks stats, List, Timer & Scratchpad */}
      <div className="grid gap-6 lg:grid-cols-4">
        
        {/* Left/Top Area: Stats & Tasks content (span 3 on desktop) */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Stats Widgets */}
          <div className="grid gap-4 sm:grid-cols-4">
            <Card className="bg-surface/60 backdrop-blur-md border-surface-border/50">
              <CardBody className="py-4 text-center space-y-1">
                <span className="text-brand font-bold text-lg">{myTasksCount}</span>
                <p className="text-[10px] text-ink-muted uppercase">{"My Action Items"}</p>
              </CardBody>
            </Card>
            <Card className="bg-surface/60 backdrop-blur-md border-surface-border/50">
              <CardBody className="py-4 text-center space-y-1">
                <span className="text-success font-bold text-lg">{totalMyCompleted}</span>
                <p className="text-[10px] text-ink-muted uppercase">{"Completed Actions"}</p>
              </CardBody>
            </Card>
            <Card className="bg-surface/60 backdrop-blur-md border-surface-border/50">
              <CardBody className="py-4 text-center space-y-1">
                <span className="text-warning font-bold text-lg">{coinsEarned} (KPI Impact)</span>
                <p className="text-[10px] text-ink-muted uppercase">{"Total Impact"}</p>
              </CardBody>
            </Card>
            <Card className="bg-surface/60 backdrop-blur-md border-surface-border/50">
              <CardBody className="py-4 text-center space-y-1">
                <span className="text-info font-bold text-lg">{reliabilityRate}%</span>
                <p className="text-[10px] text-ink-muted uppercase">{"Commitment Score"}</p>
              </CardBody>
            </Card>
          </div>

          {/* Search, Filter and Actions Toolbar */}
          <Card className="bg-surface/40 backdrop-blur-sm border-surface-border/40">
            <CardBody className="p-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              
              {/* Search input */}
              <div className="relative flex-1 max-w-sm">
                <div className="absolute inset-y-0 start-0 flex items-center ps-3 pointer-events-none text-ink-subtle">
                  <SearchIcon size={16} />
                </div>
                <input
                  type="text"
                  placeholder={"Search task..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-surface-border bg-surface/50 ps-10 pe-3 py-1.5 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>

              {/* Filtering sets */}
              <div className="flex flex-wrap gap-2 items-center">
                
                {/* Priority */}
                <AccessibleSelect
                  aria-label="Filter Priority"
                  value={filterPriority}
                  onChange={setFilterPriority}
                  className="w-full sm:w-auto"
                  options={[
                    { value: "all", label: "All Priorities" },
                    { value: "low", label: "Low" },
                    { value: "medium", label: "Medium" },
                    { value: "high", label: "High" }
                  ]}
                />

                {/* Status Filter */}
                <AccessibleSelect
                  aria-label="Filter Status"
                  value={filterStatus}
                  onChange={setFilterStatus}
                  className="w-full sm:w-auto"
                  options={[
                    { value: "all", label: "All Statuses" },
                    ...kanbanColumns.map(col => ({ value: col.status, label: col.labelEn }))
                  ]}
                />

                {/* Team Filter (Admin only) */}
                {isAdminOrOwner && (
                  <AccessibleSelect
                    aria-label="Filter Team"
                    value={filterTeam}
                    onChange={setFilterTeam}
                    className="w-full sm:w-auto"
                    options={[
                      { value: "all", label: "All Teams" },
                      ...teams.map(team => ({ value: team.id, label: team.name }))
                    ]}
                  />
                )}

              </div>
            </CardBody>
          </Card>

          {/* ── View: List View ── */}
          {viewMode === "list" && (
            <div className="space-y-4">
              <div className="flex gap-1 rounded-lg border border-surface-border bg-surface-subtle/50 p-1" role="tablist" aria-label={t("tasks.title")}>
                <button
                  role="tab"
                  aria-selected={activeTab === "my"}
                  onClick={() => { setActiveTab("my"); setFilterStatus("all"); }}
                  className={cn(
                    "flex-1 rounded-md px-4 py-2 text-xs font-semibold transition-colors",
                    activeTab === "my" ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {t("tasks.tabs.myTasks")}
                </button>
                <button
                  role="tab"
                  aria-selected={activeTab === "team"}
                  onClick={() => { setActiveTab("team"); setFilterStatus("all"); }}
                  className={cn(
                    "flex-1 rounded-md px-4 py-2 text-xs font-semibold transition-colors",
                    activeTab === "team" ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {isAdminOrOwner ? ("Active Organization Tasks") : t("tasks.tabs.teamTasks")}
                </button>
                <button
                  role="tab"
                  aria-selected={activeTab === "completed"}
                  onClick={() => { setActiveTab("completed"); setFilterStatus("all"); }}
                  className={cn(
                    "flex-1 rounded-md px-4 py-2 text-xs font-semibold transition-colors",
                    activeTab === "completed" ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {t("tasks.tabs.completed")}
                </button>
              </div>

              {filteredTasks.length === 0 ? (
                <EmptyState
                  message={
                    activeTab === "my"
                      ? t("tasks.empty.myTasks")
                      : activeTab === "team"
                        ? t("tasks.empty.teamTasks")
                        : t("tasks.empty.completed")
                  }
                />
              ) : (
                <ul className="space-y-3" role="list">
                  {filteredTasks.map((task) => {
                    const assignee = users.find(u => u.id === task.assignee_id);
                    const assigneeName = assignee
                      ? assignee.full_name
                      : "—";

                    return (
                      <li key={task.id}>
                        <Card className="hover:border-brand/40 transition-colors">
                          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0 flex-1 space-y-1 text-start">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-semibold text-ink">{task.title}</h3>
                                <Badge tone={STATUS_BADGE_TONE[task.status]}>
                                  {kanbanColumns.find(c => c.status === task.status)?.labelEn}
                                </Badge>
                                <Badge tone={task.priority === "high" ? "danger" : task.priority === "medium" ? "warning" : "info"}>
                                  {t(`tasks.priority.${task.priority}`)}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-4 text-xs text-ink-subtle">
                                {task.due_date && (
                                  <span className="flex items-center gap-1">
                                    <CalendarIcon size={14} />
                                    {new Date(task.due_date).toLocaleDateString("en-US")}
                                  </span>
                                )}
                                <span>
                                  {`Assignee: ${assigneeName}`}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="flex items-center gap-1 text-sm font-medium text-warning">
                                
                                `${task.coins_reward} KPI Weight`
                              </span>
                              <Button size="sm" variant="secondary" onClick={() => { setSelectedTask(task); setIsEditingTask(false); }}>
                                {task.status === "assigned" && task.assignee_id === userId
                                  ? t("tasks.actions.start")
                                  : t("tasks.actions.open")}
                              </Button>
                            </div>
                          </CardBody>
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* ── View: Kanban Board ── */}
          {viewMode === "kanban" && (
            <div className="overflow-x-auto pb-4">
              <div className="flex gap-4 min-w-[1000px]">
                {kanbanColumns.map((col) => {
                  const colTasks = filteredTasks.filter((task) => task.status === col.status);

                  return (
                    <div key={col.status} className="flex-1 bg-surface-subtle/40 rounded-xl p-3 border border-surface-border/40 flex flex-col min-h-[450px]">
                      <div className={cn("border-t-4 pt-2 pb-3 px-1 flex justify-between items-center", col.color)}>
                        <h3 className="font-bold text-sm text-ink truncate">
                          {col.labelEn}
                        </h3>
                        <Badge tone={STATUS_BADGE_TONE[col.status]} className="h-5 w-5 justify-center rounded-full text-[10px]">
                          {colTasks.length}
                        </Badge>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3 max-h-[500px] pr-1">
                        {colTasks.length === 0 ? (
                          <div className="h-28 rounded-lg border border-dashed border-surface-border bg-surface/10 flex items-center justify-center text-xs text-ink-subtle italic">
                            {"No tasks"}
                          </div>
                        ) : (
                          colTasks.map((task) => {
                            const assignee = users.find(u => u.id === task.assignee_id);
                            const assigneeName = assignee
                              ? assignee.full_name
                              : "—";

                            return (
                              <div
                                key={task.id}
                                onClick={() => { setSelectedTask(task); setIsEditingTask(false); }}
                                className="bg-surface/80 p-3 rounded-lg border border-surface-border/60 shadow-card hover:border-brand/60 transition-colors cursor-pointer space-y-2.5 text-xs text-start"
                              >
                                <div className="flex justify-between items-start gap-1">
                                  <h4 className="font-semibold text-ink leading-snug line-clamp-2">{task.title}</h4>
                                  <Badge tone={task.priority === "high" ? "danger" : task.priority === "medium" ? "warning" : "info"} className="text-[9px] px-1 shrink-0">
                                    {t(`tasks.priority.${task.priority}`)}
                                  </Badge>
                                </div>

                                <div className="flex items-center justify-between text-[10px] text-ink-subtle">
                                  <span>
                                    {`Assignee: ${assigneeName}`}
                                  </span>
                                  <span className="flex items-center gap-0.5 text-warning font-medium">
                                    
                                    {task.coins_reward} (Weight)
                                  </span>
                                </div>

                                {task.due_date && (
                                  <div className="flex items-center gap-1 text-[10px] text-ink-subtle border-t border-surface-border/30 pt-2">
                                    <CalendarIcon size={12} />
                                    <span>
                                      {new Date(task.due_date).toLocaleDateString("en-US")}
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* Right Area: Productivity Tools Sidebar */}
        <div className="space-y-6">
          
          {/* Pomodoro Timer */}
          <Card className="bg-gradient-to-br from-surface to-surface-subtle border-surface-border/50">
            <CardHeader
              title={"Focus Session"}
              description={"Organize and boost productivity"}
            />
            <CardBody className="py-6 flex flex-col items-center space-y-4">
              {/* Clock face representation */}
              <div className="relative h-32 w-32 rounded-full border-4 border-brand/20 flex items-center justify-center bg-surface-subtle">
                <div className="text-2xl font-bold font-mono text-ink">
                  {String(pomodoroMinutes).padStart(2, "0")}:{String(pomodoroSeconds).padStart(2, "0")}
                </div>
                <div className="absolute bottom-4 text-[9px] text-ink-muted flex items-center gap-1">
                  <ClockIcon size={10} />
                  <span>{isTimerRunning ? ("Focusing") : ("Idle")}</span>
                </div>
              </div>
              
              {/* Controls */}
              <div className="flex gap-2 w-full">
                <Button size="sm" className="flex-1" onClick={handleToggleTimer} variant={isTimerRunning ? "secondary" : "primary"}>
                  {isTimerRunning ? ("Pause") : ("Start")}
                </Button>
                <Button size="sm" variant="outline" onClick={handleResetTimer}>
                  {"Reset"}
                </Button>
              </div>
            </CardBody>
          </Card>

          {/* Quick Notes Scratchpad */}
          <Card className="bg-surface/50 backdrop-blur-sm border-surface-border/50">
            <CardHeader
              title={"Quick Task Notes"}
              description={"Write down thoughts & side notes"}
            />
            <CardBody className="p-3">
              <textarea
                value={quickNotes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder={"Write here... Notes auto-save locally"}
                className="w-full h-36 rounded-md border border-surface-border bg-surface/50 p-2.5 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-1 focus:ring-brand resize-none leading-relaxed"
              />
            </CardBody>
          </Card>

        </div>

      </div>

      {/* ── Detail & Editing Modal ── */}
      {selectedTask && (() => {
        const taskComments = comments(selectedTask.id);
        const taskAttachments = attachments(selectedTask.id);
        const assignee = users.find(u => u.id === selectedTask.assignee_id);
        const assigneeName = assignee
          ? assignee.full_name
          : "—";

        const isTaskCreator = selectedTask.creator_id === userId;
        const canManageTask = isTaskCreator || isAdminOrOwner;
        const isAssignee = selectedTask.assignee_id === userId;
        const associatedTeam = selectedTask.team_id ? teams.find(t => t.id === selectedTask.team_id) : null;
        const driveUrl = associatedTeam?.drive_folder_url || associatedTeam?.internal_notes;

        return (
          <Modal
            open={!!selectedTask}
            onClose={() => { setSelectedTask(null); setIsEditingTask(false); }}
            title={isEditingTask ? ("Edit Task Details") : selectedTask.title}
          >
            {isEditingTask ? (
              /* --- Editing Mode Layout --- */
              <form onSubmit={handleSaveEdit} className="space-y-4 text-start">
                <Input
                  required
                  label={"Task Title"}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
                
                <Textarea
                  required
                  label={"Task Description"}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    required
                    label={"Assignee"}
                    value={editAssigneeId}
                    onChange={(e) => setEditAssigneeId(e.target.value)}
                    options={eligibleMembers.map(u => ({
                      value: u.id,
                      label: u.full_name
                    }))}
                  />
                  <Select
                    required
                    label={"Responsible Team"}
                    value={editTeamId}
                    onChange={(e) => setEditTeamId(e.target.value)}
                    options={teams.map(t => ({
                      value: t.id,
                      label: t.name
                    }))}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Select
                    required
                    label={"Priority"}
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                    options={[
                      { value: "low", label: t("tasks.priority.low") },
                      { value: "medium", label: t("tasks.priority.medium") },
                      { value: "high", label: t("tasks.priority.high") },
                    ]}
                  />
                  <Input
                    type="date"
                    label={"Due Date"}
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                  />
                  <Input
                    type="number"
                    required
                    label={"KPI Weight"}
                    value={editCoinsReward}
                    onChange={(e) => setEditCoinsReward(e.target.value)}
                  />
                  <Input
                    type="number"
                    required
                    label={"Impact Score"}
                    value={editXpReward}
                    onChange={(e) => setEditXpReward(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-surface-border pt-4">
                  <Button variant="outline" type="button" onClick={() => setIsEditingTask(false)}>
                    {"Cancel"}
                  </Button>
                  <Button type="submit">
                    {"Save Changes"}
                  </Button>
                </div>
              </form>
            ) : (
              /* --- Details & Lifecycle View --- */
              <div className="space-y-6 text-start">
                
                {/* Badges / Detail header */}
                <div className="flex flex-wrap gap-2 items-center justify-between border-b border-surface-border pb-3">
                  <div className="flex gap-2">
                    <Badge tone={STATUS_BADGE_TONE[selectedTask.status]}>
                      {kanbanColumns.find(c => c.status === selectedTask.status)?.labelEn}
                    </Badge>
                    <Badge tone={selectedTask.priority === "high" ? "danger" : selectedTask.priority === "medium" ? "warning" : "info"}>
                      {t(`tasks.priority.${selectedTask.priority}`)}
                    </Badge>
                  </div>
                  <div className="text-xs text-ink-muted">
                    {selectedTask.due_date && (
                      <span className="me-3">
                        {t("common.due")}: {new Date(selectedTask.due_date).toLocaleDateString()}
                      </span>
                    )}
                    <span>
                      {`Assignee: ${assigneeName}`}
                    </span>
                  </div>
                </div>

                {/* Rewards View */}
                <div className="flex gap-4 text-xs font-semibold text-ink bg-surface-subtle/30 p-2.5 rounded border border-surface-border/50">
                  <div className="flex items-center gap-1.5">
                    
                    <span>{selectedTask.coins_reward} KPI Weight</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-bold text-brand">
                    <LearningIcon className="h-4 w-4" />
                    <span>{selectedTask.xp_reward || 100} Impact Score</span>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">
                    {"Task Description"}
                  </h4>
                  <p className="text-sm text-ink-muted bg-surface-subtle/40 p-3 rounded border border-surface-border/50 whitespace-pre-line leading-relaxed">
                    {selectedTask.description}
                  </p>
                </div>

                {/* Status Transitions Controls */}
                <div className="flex flex-wrap gap-2 border-t border-b border-surface-border py-4 justify-between items-center">
                  
                  {/* Actions for Task Assignee */}
                  {/* Actions for Task Assignee */}
                  <div className="flex gap-2">
                    {selectedTask.assignee_id === userId && (
                      <>
                        {selectedTask.status === "assigned" && (
                          <Button
                            onClick={() => {
                              updateTaskStatus(selectedTask.id, "in_progress");
                              setSelectedTask(tasks.find(t => t.id === selectedTask.id) || null);
                            }}
                          >
                            {t("tasks.actions.start")}
                          </Button>
                        )}
                      </>
                    )}
                  </div>

                  {/* Actions for Team Leads / Admins / Owners */}
                  {(userRole === "team_lead" || isAdminOrOwner) && selectedTask.status === "submitted" && (
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          updateTaskStatus(selectedTask.id, "accepted");
                          setSelectedTask(tasks.find(t => t.id === selectedTask.id) || null);
                        }}
                        className="bg-success hover:bg-success/90"
                      >
                        {t("tasks.actions.accept")}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const reason = prompt("Enter revision request feedback:");
                          if (reason === null) return; // cancelled
                          if (reason.trim()) {
                            addTaskComment(selectedTask.id, `[Revision Feedback]: ${reason.trim()}`);
                          }
                          updateTaskStatus(selectedTask.id, "revision");
                          setSelectedTask(tasks.find(t => t.id === selectedTask.id) || null);
                        }}
                        className="text-danger border-danger hover:bg-danger/5"
                      >
                        {t("tasks.actions.requestRevision")}
                      </Button>
                    </div>
                  )}

                  {/* Task Management tools (Edit/Delete) for Owners/Creators */}
                  {canManageTask && (
                    <div className="flex gap-2">
                      <Button variant="secondary" size="sm" onClick={handleStartEdit}>
                        {"Edit"}
                      </Button>
                      <Button variant="outline" size="sm" className="text-danger border-danger hover:bg-danger/5" onClick={handleDeleteTask}>
                        {"Delete"}
                      </Button>
                    </div>
                  )}

                </div>

                {/* Attachments Section */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">
                    {"Attachments & Files"}
                  </h4>
                  {taskAttachments.length === 0 ? (
                    <p className="text-xs text-ink-subtle italic">
                      {"No attachments uploaded."}
                    </p>
                  ) : (
                    <ul className="space-y-1.5" role="list">
                      {[...taskAttachments]
                        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
                        .map((att, idx) => (
                          <li
                            key={att.id}
                            className="flex items-center justify-between rounded border border-surface-border px-3 py-1.5 text-xs text-ink bg-surface-subtle/10"
                          >
                            <div className="flex flex-col text-start">
                              <span className="font-semibold text-ink font-mono">{att.file_name}</span>
                              <span className="text-[10px] text-ink-subtle">
                                {`Version ${idx + 1}`} • {new Date(att.created_at).toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-ink-subtle shrink-0">
                              {att.file_url && att.file_url !== "#" ? (
                                <a
                                  href={att.file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-brand hover:underline font-semibold"
                                >
                                  {"View File"}
                                </a>
                              ) : (
                                <span>({formatBytes(att.file_size)})</span>
                              )}
                            </div>
                          </li>
                        ))}
                    </ul>
                  )}

                  {/* Submissions History */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">
                      {"Submissions History"}
                    </h4>
                    {submissions.length === 0 ? (
                      <p className="text-xs text-ink-subtle italic">
                        {"No submissions yet."}
                      </p>
                    ) : (
                      <ul className="space-y-2" role="list">
                        {submissions.map((sub) => {
                          const submitterName = sub.profiles?.full_name || (
                            users.find(u => u.id === sub.submitter_id)?.full_name || "—"
                          );
                          const reviewerName = sub.reviewer?.full_name || "";
                          const statusTone: Record<string, "info" | "warning" | "success" | "danger"> = {
                            pending: "warning",
                            accepted: "success",
                            revision: "danger",
                          };
                          const statusLabel: Record<string, string> = {
                            pending: "Pending",
                            accepted: "Accepted",
                            revision: "Revision",
                          };

                          return (
                            <li
                              key={sub.id}
                              className="rounded-lg border border-surface-border p-3 text-xs space-y-2 bg-surface-subtle/10"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-ink">{sub.file_name}</span>
                                  <Badge tone={statusTone[sub.status] || "info"} className="text-[9px]">
                                    {statusLabel[sub.status] || sub.status}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-1 text-[10px] text-ink-muted">
                                  <span className="font-mono">
                                    v{sub.version}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-[10px] text-ink-muted">
                                <span>
                                  {`By: ${submitterName}`}
                                  {" · "}
                                  {new Date(sub.created_at).toLocaleString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                                <div className="flex items-center gap-2">
                                  {sub.file_url && (
                                    <a
                                      href={sub.file_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-brand hover:underline font-semibold"
                                    >
                                      {"Preview"}
                                    </a>
                                  )}
                                </div>
                              </div>

                              {sub.reviewer_comment && (
                                <div className="bg-surface-subtle/40 rounded p-2 text-[10px] text-ink-muted border border-surface-border/30">
                                  <span className="font-semibold text-ink">
                                    {"Review feedback"}
                                    {reviewerName ? ` (${reviewerName})` : ""}:
                                  </span>{" "}
                                  {sub.reviewer_comment}
                                </div>
                              )}

                              {/* Review actions for leads/admins */}
                              {(isAdminOrOwner || userRole === "team_lead") && sub.status === "pending" && (
                                <div className="flex items-center gap-2 pt-1 border-t border-surface-border/30">
                                  {reviewSubmissionId === sub.id ? (
                                    <div className="flex items-center gap-2 w-full">
                                      <input
                                        type="text"
                                        className="flex-1 rounded border border-surface-border bg-surface px-2 py-1 text-[10px] text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                                        placeholder={"Comment..."}
                                        value={reviewComment}
                                        onChange={(e) => setReviewComment(e.target.value)}
                                      />
                                      <button
                                        onClick={async () => {
                                          await reviewSubmission(sub.id, "accepted", reviewComment || undefined);
                                          setSubmissions(prev => prev.map(s => s.id === sub.id ? { ...s, status: "accepted", reviewer_comment: reviewComment || null } : s));
                                          setReviewSubmissionId(null);
                                          setReviewComment("");
                                          const updatedTask = tasks.find(t => t.id === selectedTask?.id);
                                          setSelectedTask(updatedTask || null);
                                        }}
                                        className="rounded bg-success px-2 py-1 text-[10px] font-semibold text-white hover:bg-success/90"
                                      >
                                        {"Accept"}
                                      </button>
                                      <button
                                        onClick={async () => {
                                          await reviewSubmission(sub.id, "revision", reviewComment || undefined);
                                          setSubmissions(prev => prev.map(s => s.id === sub.id ? { ...s, status: "revision", reviewer_comment: reviewComment || null } : s));
                                          setReviewSubmissionId(null);
                                          setReviewComment("");
                                          const updatedTask = tasks.find(t => t.id === selectedTask?.id);
                                          setSelectedTask(updatedTask || null);
                                        }}
                                        className="rounded bg-danger px-2 py-1 text-[10px] font-semibold text-white hover:bg-danger/90"
                                      >
                                        {"Revise"}
                                      </button>
                                      <button
                                        onClick={() => { setReviewSubmissionId(null); setReviewComment(""); }}
                                        className="text-[10px] text-ink-muted hover:text-ink"
                                      >
                                        {"Cancel"}
                                      </button>
                                    </div>
                                  ) : (
                                    <>
                                      <button
                                        onClick={() => { setReviewSubmissionId(sub.id); setReviewComment(""); }}
                                        className="rounded bg-brand/10 px-2 py-1 text-[10px] font-semibold text-brand hover:bg-brand/20"
                                      >
                                        {"Review"}
                                      </button>
                                      <button
                                        onClick={async () => {
                                          await deleteSubmission(sub.id);
                                          setSubmissions(prev => prev.filter(s => s.id !== sub.id));
                                        }}
                                        className="text-[10px] text-ink-muted hover:text-danger"
                                      >
                                        {"Delete"}
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Submission Form for Assignee */}
                  {(selectedTask.status === "in_progress" || selectedTask.status === "revision") && isAssignee && (
                    <div className="rounded-lg border border-brand/20 bg-brand/5 p-4 space-y-4">
                      <h5 className="text-xs font-semibold text-brand uppercase tracking-wider">
                        {"Submit Deliverable"}
                      </h5>

                      {/* Switch Tab between Direct Upload and Drive Link */}
                      {storageConfig.googleDriveEnabled && storageConfig.storageDestination === "google_drive" ? (
                        <div className="rounded-lg bg-surface-subtle/80 p-3 border border-surface-border text-xs text-ink-muted text-start mb-2">
                          [DIR] {"Google Drive integration is active. Please upload files to the team drive and paste the link."}
                        </div>
                      ) : (
                        <div className="flex rounded-md bg-surface-subtle/50 p-0.5 border border-surface-border mb-3">
                          <button
                            type="button"
                            onClick={() => setSubmissionType("upload")}
                            className={cn(
                              "flex-1 rounded py-1.5 text-center text-xs font-medium transition-all",
                              submissionType === "upload"
                                ? "bg-surface text-brand shadow-sm"
                                : "text-ink-muted hover:text-ink"
                            )}
                          >
                            [DIR] {"Direct Upload"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSubmissionType("link")}
                            className={cn(
                              "flex-1 rounded py-1.5 text-center text-xs font-medium transition-all",
                              submissionType === "link"
                                ? "bg-surface text-brand shadow-sm"
                                : "text-ink-muted hover:text-ink"
                            )}
                          >
                            [LINK] {"Shared Cloud Drive"}
                          </button>
                        </div>
                      )}

                      {(submissionType === "upload" && !(storageConfig.googleDriveEnabled && storageConfig.storageDestination === "google_drive")) ? (
                        /* Direct Upload Component */
                        <form onSubmit={handleTaskSubmit} className="space-y-3 text-start">
                          <div className="flex flex-col items-center justify-center border-2 border-dashed border-brand/30 rounded-xl p-6 bg-surface hover:border-brand/60 transition-colors cursor-pointer relative">
                            <input
                              type="file"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setSubmissionFile(file);
                              }}
                              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                            />
                            <div className="text-3xl mb-2">[OUT]</div>
                            <p className="text-xs text-ink font-semibold">
                              {submissionFile 
                                ? (`Selected: ${submissionFile.name}`)
                                : ("Click to select a file from your device")}
                            </p>
                            <p className="text-[10px] text-ink-muted mt-1">
                              {submissionFile 
                                ? `${(submissionFile.size / 1024 / 1024).toFixed(2)} MB`
                                : ("Maximum size 50 MB")}
                            </p>
                          </div>

                          {uploadProgress > 0 && (
                            <div className="w-full bg-surface-subtle/50 rounded-full h-1.5">
                              <div className="bg-brand h-1.5 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                            </div>
                          )}

                          <Button type="submit" size="sm" className="w-full mt-1" disabled={isSubmittingTask || !submissionFile}>
                            {isSubmittingTask
                              ? ("Uploading & Submitting...")
                              : ("Upload & Submit for Review")}
                          </Button>
                        </form>
                      ) : (
                        /* Shared Cloud Drive Link Component */
                        <div className="space-y-3 text-start">
                          {driveUrl ? (
                            <div className="flex flex-col gap-2">
                              <p className="text-[11px] text-ink-muted leading-relaxed">
                                {"Please upload your files to the team's shared cloud drive first, then paste the file URL below."}
                              </p>
                              <a
                                href={driveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center rounded-lg bg-brand/10 border border-brand/20 px-3 py-2 text-xs font-semibold text-brand hover:bg-brand/20 transition-colors"
                              >
                                [DIR] {"Open Team Shared Folder"}
                              </a>
                            </div>
                          ) : (
                            <p className="text-[11px] text-ink-subtle italic">
                              [!]️ {"The team lead has not configured the shared cloud drive link yet."}
                            </p>
                          )}

                          <form onSubmit={handleTaskSubmit} className="space-y-2 pt-2">
                            <Input
                              label={"File Name"}
                              required
                              placeholder={"e.g. task_v1.pdf"}
                              value={submissionFileName}
                              onChange={(e) => setSubmissionFileName(e.target.value)}
                              className="h-9"
                            />
                            <Input
                              label={"Shared File URL"}
                              type="url"
                              required
                              placeholder="https://drive.google.com/..."
                              value={submissionUrl}
                              onChange={(e) => setSubmissionUrl(e.target.value)}
                              className="h-9"
                            />
                            <Button type="submit" size="sm" className="w-full mt-1" disabled={isSubmittingTask || !submissionFileName.trim() || !submissionUrl.trim()}>
                              {isSubmittingTask
                                ? ("Submitting...")
                                : ("Submit for Review")}
                            </Button>
                          </form>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Standard Attachment Form for managers */}
                  {canManageTask && (
                    <form onSubmit={handleAddAttachment} className="flex gap-2">
                      <Input
                        label=""
                        placeholder={"Attachment file name (e.g. Draft_Plan.pdf)..."}
                        value={uploadedFileName}
                        onChange={(e) => setUploadedFileName(e.target.value)}
                        className="flex-1"
                      />
                      <Button type="submit" variant="outline" size="sm" className="mt-1 h-9">
                        {"Attach"}
                      </Button>
                    </form>
                  )}
                </div>

                {/* Comments Section */}
                <div className="space-y-3 border-t border-surface-border pt-4">
                  <h4 className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">{t("tasks.comments")}</h4>
                  {taskComments.length === 0 ? (
                    <p className="text-xs text-ink-subtle italic">
                      {"No comments yet."}
                    </p>
                  ) : (
                    <ul className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1" role="list">
                      {taskComments.map((comm) => {
                        const author = users.find(u => u.id === comm.author_id);
                        const authorName = author
                          ? author.full_name
                          : "—";

                        return (
                          <li key={comm.id} className="text-xs space-y-1 bg-surface-subtle/30 p-2.5 rounded border border-surface-border/30">
                            <div className="flex justify-between items-center text-ink-subtle font-semibold">
                              <span>{authorName}</span>
                              <span>{new Date(comm.created_at).toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <p className="text-ink whitespace-pre-line">{comm.body}</p>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <form onSubmit={handleAddComment} className="flex gap-2 items-start mt-2">
                    <textarea
                      rows={1}
                      className="flex-1 rounded-md border border-surface-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-1 focus:ring-brand min-h-[38px] max-h-[100px] resize-y"
                      placeholder={t("tasks.comments.placeholder")}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                    />
                    <Button type="submit" size="sm" className="h-9">
                      {t("tasks.comments.send")}
                    </Button>
                  </form>
                </div>

              </div>
            )}
          </Modal>
        );
      })()}

      {/* ── Create Modal (Assignment Engine Included) ── */}
      <Modal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={t("tasks.createTitle")}
      >
        <form onSubmit={handleCreateTask} className="space-y-4 text-start">
          
          {/* Title */}
          <Input
            required
            label={"Task Title"}
            placeholder={"Enter task title..."}
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />

          {/* Description */}
          <Textarea
            required
            label={"Task Description"}
            placeholder={"Describe the task details..."}
            value={taskDescription}
            onChange={(e) => setTaskDescription(e.target.value)}
          />

          {/* Assignment Scenarios Engine */}
          <div className="border border-surface-border/50 rounded-lg p-3.5 bg-surface-subtle/30 space-y-4">
            <h4 className="text-xs font-bold text-ink uppercase tracking-wide">
              {"Intelligent Assignment Engine"}
            </h4>

            {/* Assignment Scenario Type */}
            <Select
              required
              label={"Assignment Scenario"}
              value={assignmentType}
              onChange={(e) => setAssignmentType(e.target.value as AssignmentType)}
              options={[
                { value: "single", label: "Single Member" },
                { value: "multiple-same", label: "Multiple Members (Same Team)" },
                ...(isAdminOrOwner ? [
                  { value: "multiple-diff", label: "Multiple Members (Different Teams)" },
                ] : []),
                { value: "entire-team", label: "Entire Team" },
                ...(isAdminOrOwner ? [
                  { value: "multiple-teams", label: "Multiple Teams" },
                  { value: "entire-org", label: "Entire Organization" },
                ] : []),
                { value: "role", label: "Role-Based Assignment" },
                { value: "custom", label: "Custom Target Group" },
              ]}
            />

            {/* DYNAMIC SCENARIO INPUTS */}
            
            {/* Scenario 1: Single Member */}
            {assignmentType === "single" && (
              <Select
                required
                label={"Select Member"}
                value={singleAssigneeId}
                onChange={(e) => setSingleAssigneeId(e.target.value)}
                options={[
                  { value: "", label: "Choose..." },
                  ...eligibleMembers.map(u => ({
                    value: u.id,
                    label: `${u.full_name} (${u.role})`
                  }))
                ]}
              />
            )}

            {/* Scenario 2: Multiple Members (Same Team) */}
            {assignmentType === "multiple-same" && (
              <div className="space-y-2.5">
                {isAdminOrOwner && (
                  <Select
                    required
                    label={"Select Team First"}
                    value={selectedTeam}
                    onChange={(e) => {
                      setSelectedTeam(e.target.value);
                      setMultipleSameMembers([]);
                    }}
                    options={[
                      { value: "", label: "Choose team..." },
                      ...teams.map(t => ({ value: t.id, label: t.name }))
                    ]}
                  />
                )}
                
                {/* Checkboxes of members of the selected team */}
                {(() => {
                  const targetTeam = isAdminOrOwner ? selectedTeam : teamId;
                  const teamMembers = users.filter(u => u.team_id === targetTeam);
                  if (!targetTeam) return <p className="text-xs text-ink-subtle italic">{"Please select a team first"}</p>;
                  if (teamMembers.length === 0) return <p className="text-xs text-ink-subtle italic">{"No members in this team"}</p>;
                  
                  return (
                    <div className="space-y-1.5">
                      <p className="text-[10px] text-ink-subtle font-semibold uppercase">{"Select Members:"}</p>
                      <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto bg-surface/40 p-2 rounded border border-surface-border/50">
                        {teamMembers.map(u => (
                          <label key={u.id} className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                            <input
                              type="checkbox"
                              checked={multipleSameMembers.includes(u.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setMultipleSameMembers(prev => [...prev, u.id]);
                                } else {
                                  setMultipleSameMembers(prev => prev.filter(id => id !== u.id));
                                }
                              }}
                              className="rounded text-brand focus:ring-brand border-surface-border h-3.5 w-3.5"
                            />
                            <span>{u.full_name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Scenario 3: Multiple Members (Different Teams) */}
            {assignmentType === "multiple-diff" && (
              <div className="space-y-2">
                <p className="text-[10px] text-ink-subtle font-semibold uppercase">{"Select Members from any team:"}</p>
                <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto bg-surface/40 p-2 rounded border border-surface-border/50">
                  {users.map(u => {
                    const uTeam = teams.find(t => t.id === u.team_id);
                    const teamName = uTeam ? uTeam.name : "No Team";
                    return (
                      <label key={u.id} className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                        <input
                          type="checkbox"
                          checked={multipleDiffMembers.includes(u.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setMultipleDiffMembers(prev => [...prev, u.id]);
                            } else {
                              setMultipleDiffMembers(prev => prev.filter(id => id !== u.id));
                            }
                          }}
                          className="rounded text-brand focus:ring-brand border-surface-border h-3.5 w-3.5"
                        />
                        <div className="flex flex-col">
                          <span>{u.full_name}</span>
                          <span className="text-[9px] text-ink-muted">({teamName})</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Scenario 4: Entire Team */}
            {assignmentType === "entire-team" && (
              <Select
                required
                label={"Select Target Team"}
                value={selectedTeam || teamId}
                disabled={!isAdminOrOwner}
                onChange={(e) => setSelectedTeam(e.target.value)}
                options={teams.map(t => ({
                  value: t.id,
                  label: t.name
                }))}
              />
            )}

            {/* Scenario 5: Multiple Teams */}
            {assignmentType === "multiple-teams" && (
              <div className="space-y-2">
                <p className="text-[10px] text-ink-subtle font-semibold uppercase">{"Select Target Teams:"}</p>
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto bg-surface/40 p-2 rounded border border-surface-border/50">
                  {teams.map(t => (
                    <label key={t.id} className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={multipleTeams.includes(t.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setMultipleTeams(prev => [...prev, t.id]);
                          } else {
                            setMultipleTeams(prev => prev.filter(id => id !== t.id));
                          }
                        }}
                        className="rounded text-brand focus:ring-brand border-surface-border h-3.5 w-3.5"
                      />
                      <span>{t.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Scenario 6: Entire Org */}
            {assignmentType === "entire-org" && (
              <p className="text-xs text-info bg-info/10 p-2 rounded border border-info/20">
                [TIPS] {"This task will be assigned individually to all currently registered platform members."}
              </p>
            )}

            {/* Scenario 7: Role-Based */}
            {assignmentType === "role" && (
              <Select
                required
                label={"Select Functional Role"}
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                options={[
                  { value: "", label: "Choose role..." },
                  { value: "HR", label: "HR" },
                  { value: "Graphic Design", label: "Graphic Design" },
                  { value: "Video Editing", label: "Video Editing" },
                  { value: "Audio Recording", label: "Audio Recording" },
                  { value: "Research", label: "Research" },
                  { value: "Marketing", label: "Marketing & Social Media" },
                  { value: "Administration", label: "Administration" },
                ]}
              />
            )}

            {/* Scenario 8: Custom Target Group */}
            {assignmentType === "custom" && (
              <div className="space-y-3">
                {/* 1. Teams Filter */}
                <div className="space-y-1">
                  <p className="text-[9px] text-ink-subtle font-semibold uppercase">{"Teams (leave blank for all):"}</p>
                  <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto bg-surface/30 p-1.5 rounded border border-surface-border/40">
                    {teams.map(t => (
                      <label key={t.id} className="flex items-center gap-2 text-[11px] text-ink cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customTeams.includes(t.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setCustomTeams(prev => [...prev, t.id]);
                            } else {
                              setCustomTeams(prev => prev.filter(id => id !== t.id));
                            }
                          }}
                          className="rounded text-brand focus:ring-brand border-surface-border h-3 w-3"
                        />
                        <span>{t.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* 2. Admin Roles Filter */}
                <Select
                  label={"Administrative Role (optional)"}
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  options={[
                    { value: "", label: "All Roles" },
                    { value: "member", label: "Member" },
                    { value: "team_lead", label: "Team Lead" },
                    { value: "admin", label: "Admin" },
                    { value: "owner", label: "Owner" },
                  ]}
                />
              </div>
            )}

          </div>

          {/* Form Metadata */}
          <div className="grid gap-4 sm:grid-cols-4">
            <Select
              required
              label={t("tasks.fields.priority")}
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              options={[
                { value: "low", label: t("tasks.priority.low") },
                { value: "medium", label: t("tasks.priority.medium") },
                { value: "high", label: t("tasks.priority.high") },
              ]}
            />
            <Input
              type="date"
              label={t("tasks.fields.dueDate")}
              value={taskDueDate}
              onChange={(e) => setTaskDueDate(e.target.value)}
            />
            <Input
              type="number"
              required
              label={"KPI Weight"}
              value={taskCoinsReward}
              onChange={(e) => setTaskCoinsReward(e.target.value)}
            />
            <Input
              type="number"
              required
              label={"Impact Score"}
              value={taskXpReward}
              onChange={(e) => setTaskXpReward(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-surface-border pt-4">
            <Button variant="outline" type="button" onClick={() => setIsCreateOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isCreatingTask}>
              {isCreatingTask ? t("common.saving") : t("common.create")}
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
