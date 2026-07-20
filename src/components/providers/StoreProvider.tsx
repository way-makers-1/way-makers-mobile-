"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { usePathname } from "next/navigation";
import { sound } from "@/lib/utils/sound";
import type {
  Task,
  TaskComment,
  TaskAttachment,
  TaskSubmission,
  AppNotification,
  CoinLedgerEntry,
  Season,
  User,
  TaskStatus,
  NotificationCategory,
  Team,
} from "@/lib/types";
import * as store from "@/lib/data/store";
import { useZustandStore } from "./zustandStore";
import { createClient } from "@/lib/supabase/client";
import { ScenarioEngine } from "@/lib/services/scenario-engine";

type StoreContextValue = {
  tasks: Task[];
  notifications: AppNotification[];
  season: Season | null;
  users: User[];
  comments: (taskId: string) => TaskComment[];
  attachments: (taskId: string) => TaskAttachment[];
  ledger: CoinLedgerEntry[];
  teams: Team[];
  posts: any[];
  meetings: any[];
  applications: any[];
  roadmaps: any[];
  roadmapAssignments: any[];
  mandatoryCourses: string[];
  courseProgress: any[];
  
  createTask: (task: Omit<Task, "id" | "created_at" | "updated_at" | "status" | "completed_at" | "assignee_id"> & { assignee_id?: string; assignee_ids?: string[] }) => Promise<Task>;
  updateTaskStatus: (taskId: string, status: TaskStatus) => Task | null;
  deleteTask: (taskId: string) => Promise<void>;
  editTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
  addTaskComment: (taskId: string, body: string) => TaskComment;
  addTaskAttachment: (taskId: string, fileName: string, fileSize: number, fileUrl?: string) => TaskAttachment;
  recordSubmission: (taskId: string, fileName: string, fileUrl: string, source?: string, provider?: string) => Promise<TaskSubmission | null>;
  fetchSubmissions: (taskId: string) => Promise<TaskSubmission[]>;
  reviewSubmission: (submissionId: string, status: "pending" | "accepted" | "revision", reviewerComment?: string) => Promise<TaskSubmission | null>;
  deleteSubmission: (submissionId: string) => Promise<boolean>;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  awardCoins: (userId: string, amount: number, sourceType: CoinLedgerEntry["source_type"], sourceId?: string | null, note?: string | null) => CoinLedgerEntry;
  updateUserBio: (userId: string, bio: string, bioEn?: string) => void;
  updateUserProfile: (userId: string, updates: { full_name?: string; bio?: string; team_id?: string | null; birth_date?: string; phone?: string; handbook_accepted_at?: string | null; commitment_score?: number }) => Promise<void>;
  updateUserGoals: (userId: string, goals: string[]) => void;
  getUserGoals: (userId: string) => string[];
  refreshStore: () => void;
  createTeam: (team: Omit<Team, "id" | "created_at">) => Team;
  deleteTeam: (teamId: string) => void;
  updateTeam: (teamId: string, updates: Partial<Team>) => Promise<Team | null>;
  createPost: (body: string, category: string) => void;
  editPost: (postId: string, body: string) => void;
  reactPost: (postId: string, reactionType: "like" | "love" | "support" | "dislike") => void;
  addComment: (postId: string, body: string) => void;
  addCommentReply: (postId: string, commentId: string, body: string) => void;
  createMeeting: (meeting: any) => void;
  approveApplication: (appId: string) => Promise<void>;
  rejectApplication: (appId: string) => Promise<void>;
  createRoadmap: (roadmap: any) => any;
  deleteRoadmap: (roadmapId: string) => void;
  assignRoadmapToUser: (userId: string, roadmapId: string | null) => void;
  removeRoadmapFromUser: (userId: string) => void;
  buyCourse: (courseId: string) => Promise<{ success: boolean; error?: string }>;
  updateCourseProgress: (courseId: string, lessonsCompleted: number, completed: boolean) => Promise<void>;
  toggleCourseFavorite: (courseId: string) => void;
  updateCourseStatus: (courseId: string, status: "not_started" | "in_progress" | "completed" | "paused") => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, refreshUser } = useAuth();
  const pathname = usePathname();
  const prevPath = useRef(pathname);

  useEffect(() => {
    if (prevPath.current !== pathname) {
      sound.playNavigation();
      prevPath.current = pathname;
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest("button, a, [role='button'], input[type='submit'], select");
      if (interactive) {
        // Exclude specific elements like mic toggle which play their own sound
        if (interactive.getAttribute("id") === "toggle-mic-btn" || interactive.classList.contains("mic-toggle")) {
          return;
        }
        sound.playClick();
      }
    };

    window.addEventListener("click", handleGlobalClick);
    return () => {
      window.removeEventListener("click", handleGlobalClick);
    };
  }, []);
  
  // Zustand state integration - select only what we need to render
  const notifications = useZustandStore((state) => state.notifications);
  const teams = useZustandStore((state) => state.teams);

  // React state mirroring localStorage data
  const [tasks, setTasks] = useState<Task[]>([]);
  const [season, setSeason] = useState<Season | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [ledger, setLedger] = useState<CoinLedgerEntry[]>([]);
  const [commentsState, setCommentsState] = useState<Record<string, TaskComment[]>>({});
  const [attachmentsState, setAttachmentsState] = useState<Record<string, TaskAttachment[]>>({});
  const [posts, setPosts] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [roadmaps, setRoadmaps] = useState<any[]>([]);
  const [roadmapAssignments, setRoadmapAssignments] = useState<any[]>([]);
  const [mandatoryCourses, setMandatoryCourses] = useState<string[]>([]);
  const [courseProgress, setCourseProgress] = useState<any[]>([]);

  const refreshStore = useCallback(() => {
    if (typeof window === "undefined") return;
    store.initializeStore();
    
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    if (!useMock) {
      fetch("/api/tasks")
        .then((res) => {
          if (!res.ok) throw new Error("Failed to fetch tasks");
          return res.json();
        })
        .then((data) => {
          if (data.tasks) {
            setTasks(data.tasks);
          }
        })
        .catch((err) => console.error("Error fetching tasks from API:", err));

      // Fetch task attachments
      fetch("/api/tasks/attachments")
        .then((res) => res.json())
        .then((data) => {
          if (data.attachments) {
            const attachmentsMap: Record<string, TaskAttachment[]> = {};
            data.attachments.forEach((att: any) => {
              if (!attachmentsMap[att.task_id]) {
                attachmentsMap[att.task_id] = [];
              }
              attachmentsMap[att.task_id].push(att);
            });
            setAttachmentsState(attachmentsMap);
          }
        })
        .catch((err) => console.error("Error fetching task attachments:", err));

      // Fetch task comments
      fetch("/api/tasks/comments")
        .then((res) => res.json())
        .then((data) => {
          if (data.comments) {
            const commentsMap: Record<string, TaskComment[]> = {};
            data.comments.forEach((c: any) => {
              if (!commentsMap[c.task_id]) {
                commentsMap[c.task_id] = [];
              }
              commentsMap[c.task_id].push(c);
            });
            setCommentsState(commentsMap);
          }
        })
        .catch((err) => console.error("Error fetching task comments:", err));
    } else {
      setTasks(store.getStoreTasks());
    }

    setSeason(store.getStoreSeason());
    setUsers(store.getStoreUsers());

    // 1. Fetch posts from Supabase API
    fetch("/api/community/posts")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.posts) {
          // Sync database posts with local cache directly to avoid displaying legacy deleted posts
          localStorage.setItem("wm_db_posts", JSON.stringify(data.posts));
          setPosts(data.posts);
        } else {
          setPosts([]);
        }
      })
      .catch((err) => {
        console.warn("API GET posts error, falling back:", err);
        setPosts([]);
      });

    const supabase = createClient();
    if (supabase) {
      // 2. Fetch meetings
      supabase.from("meetings").select("*").order("scheduled_at", { ascending: true }).then(({ data, error }) => {
        if (error) {
          console.warn("Supabase meetings query error, falling back to local store:", (error as Error).message);
          setMeetings([]);
        } else if (data) {
          const mapped = data.map((d: any) => ({
            id: d.id,
            title: d.title,
            title_en: d.title_en,
            description: d.description,
            meeting_type: d.meeting_type,
            team_id: d.team_id,
            scheduled_at: d.scheduled_at,
            provider: d.livekit_room_id === "GenSet" ? "GenSet" as const : "LiveCloud" as const,
            created_by: d.created_by,
            created_at: d.created_at
          }));
          
          // Merge with local meetings
          const localMeetings: any[] = [];
          const merged = [...mapped];
          localMeetings.forEach((lm) => {
            if (!merged.some(mm => mm.id === lm.id)) {
              merged.push(lm);
            }
          });
          merged.sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());
          setMeetings(merged);
        }
      });
    } else {
      setPosts([]);
      setMeetings([]);
    }

    setApplications(store.getStoreApplications());
    
    const zState = useZustandStore.getState();
    if (supabase && !useMock) {
      supabase.from("teams").select("*").then(({ data, error }) => {
        if (error) {
          console.warn("Supabase teams query error, falling back to local store:", (error as Error).message);
          zState.setTeams(store.getStoreTeams());
        } else if (data) {
          zState.setTeams(data);
          localStorage.setItem("wm_db_teams", JSON.stringify(data));
        }
      });

      supabase.from("profiles").select("*").then(({ data, error }) => {
        if (error || !data) {
          console.warn("Supabase profiles query error/fallback:", error?.message);
          setUsers(store.getStoreUsers());
        } else {
          const localUsers = store.getStoreUsers();
          const merged = [...data];
          localUsers.forEach((lu) => {
            if (!merged.some((mu: any) => mu.id === lu.id || (mu.email && lu.email && mu.email.toLowerCase() === lu.email.toLowerCase()))) {
              merged.push(lu);
            }
          });
          setUsers(merged);
          localStorage.setItem("wm_db_users", JSON.stringify(merged));
        }
      });
    } else {
      zState.setTeams(store.getStoreTeams());
      setUsers(store.getStoreUsers());
    }
    
    if (user) {
      zState.setNotifications(store.getStoreNotifications(user.id));
      zState.setCoins(user.coins_balance || 0);
      zState.setReliability(user.reliability_score || 0);
      if (!useMock) {
        fetch("/api/coins")
          .then((res) => res.json())
          .then((data) => {
            if (data.ledger) {
              setLedger(data.ledger);
            }
          })
          .catch((err) => console.error("Error fetching ledger via API:", err));
      } else {
        setLedger(store.getStoreLedger(user.id));
      }
      
      if (useMock) {
        // Load comments and attachments for all loaded tasks
        const allTasks = store.getStoreTasks();
        const commentsMap: Record<string, TaskComment[]> = {};
        const attachmentsMap: Record<string, TaskAttachment[]> = {};
        
        allTasks.forEach((t) => {
          commentsMap[t.id] = store.getStoreComments(t.id);
          attachmentsMap[t.id] = store.getStoreAttachments(t.id);
        });
        
        setCommentsState(commentsMap);
        setAttachmentsState(attachmentsMap);
      }
    }

    // Load Learning & Roadmap configurations
    const rMaps = store.getStorageItem<any[]>("wm_db_roadmaps", [
      {
        id: "roadmap-english",
        title: "Professional English Academy",
        title_en: "Professional English Academy",
        description: "Learn essential skills for speaking and communicating fluently in professional English.",
        course_ids: ["course-english-a1"],
        created_at: new Date().toISOString()
      },
      {
        id: "roadmap-leadership",
        title: "Leadership & Enterprise Roadmap",
        title_en: "Leadership & Enterprise Roadmap",
        description: "A comprehensive roadmap for new team leaders to develop supervisory and project management techniques.",
        course_ids: ["course-leadership-101", "course-marketing"],
        created_at: new Date().toISOString()
      }
    ]);
    if (!localStorage.getItem("wm_db_roadmaps")) {
      store.setStorageItem("wm_db_roadmaps", rMaps);
    }
    setRoadmaps(rMaps);

    const rAssigns = store.getStorageItem<any[]>("wm_db_roadmap_assignments", []);
    setRoadmapAssignments(rAssigns);

    const mandCourses = store.getStorageItem<string[]>("wm_db_mandatory_courses", []);
    setMandatoryCourses(mandCourses);

    const allProgress = store.getStorageItem<any[]>("wm_db_course_progress", []);
    setCourseProgress(allProgress);
  }, [user]);

  // Synchronize on mount and when active user changes
  useEffect(() => {
    refreshStore();
  }, [user, refreshStore]);

  // Supabase Real-time Subscriptions for Meetings, Notifications, and Community
  useEffect(() => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    if (useMock || !user) return;

    const supabase = createClient();
    if (!supabase) return;

    // 2. Subscribe to notifications table for the active user
    const notificationsChannel = supabase
      .channel(`realtime-notifications-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        (payload) => {

          sound.playNotification();
          refreshStore();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notificationsChannel);
    };
  }, [user, refreshStore]);

  const createTask = useCallback(async (taskData: Omit<Task, "id" | "created_at" | "updated_at" | "status" | "completed_at" | "assignee_id"> & { assignee_id?: string; assignee_ids?: string[] }) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    const targetIds = taskData.assignee_ids || (taskData.assignee_id ? [taskData.assignee_id] : []);

    if (!useMock) {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...taskData, assignee_ids: targetIds }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => null);
        throw new Error(errorBody?.error || "Failed to create task");
      }

      const data = await res.json();
      refreshStore();

      return {
        ...taskData,
        ...data,
        assignee_id: data?.assignee_id ?? targetIds[0] ?? "",
        id: data?.id ?? `temp-${Date.now()}`,
        status: data?.status ?? "assigned",
        completed_at: data?.completed_at ?? null,
        created_at: data?.created_at ?? new Date().toISOString(),
        updated_at: data?.updated_at ?? new Date().toISOString(),
      } as Task;
    }

    let firstCreated: Task | null = null;
    for (const assigneeId of targetIds) {
      let finalTeamId = taskData.team_id;
      if (!finalTeamId) {
        const u = store.getStoreUsers().find(user => user.id === assigneeId);
        finalTeamId = u?.team_id || "";
      }
      if (!finalTeamId) {
        const defaultTeam = store.getStoreTeams()[0];
        finalTeamId = defaultTeam?.id || "";
      }

      const newTask = store.createStoreTask({
        title: taskData.title,
        description: taskData.description,
        assignee_id: assigneeId,
        creator_id: taskData.creator_id,
        team_id: finalTeamId,
        workspace_id: taskData.workspace_id || "ws-general",
        due_date: taskData.due_date || null,
        coins_reward: taskData.coins_reward || 100,
        xp_reward: taskData.xp_reward || 100,
        priority: taskData.priority,
      });

      if (!firstCreated) firstCreated = newTask;

      store.createStoreNotification(
        assigneeId,
        "tasks",
        "New Task Assigned to You",
        `${taskData.title} — due on ${taskData.due_date ? new Date(taskData.due_date).toLocaleDateString("en-US") : 'No due date'}`,
        "/tasks"
      );
    }

    refreshStore();
    return firstCreated || ({ id: `temp-${Date.now()}` } as Task);
  }, [refreshStore]);

  const deleteTask = useCallback(async (taskId: string) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    if (!useMock) {
      try {
        const res = await fetch("/api/tasks", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId }),
        });
        if (!res.ok) throw new Error("Failed to delete task");
      } catch (err) {
        console.error("Error deleting task:", err);
      }
    }
    store.deleteStoreTask(taskId);
    refreshStore();
  }, [refreshStore]);

  const editTask = useCallback(async (taskId: string, updates: Partial<Task>) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    if (!useMock) {
      try {
        const res = await fetch("/api/tasks", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId, ...updates }),
        });
        if (!res.ok) throw new Error("Failed to edit task");
      } catch (err) {
        console.error("Error editing task:", err);
      }
    }
    store.updateStoreTask(taskId, updates);
    refreshStore();
  }, [refreshStore]);

  const updateTaskStatus = useCallback((taskId: string, status: TaskStatus) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    if (!useMock) {
      fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, status }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to update task status");
          return res.json();
        })
        .then((data) => {
          if (data.task) {
            setTasks((prev) => prev.map((t) => t.id === taskId ? data.task : t));
            refreshStore();
          }
        })
        .catch((err) => console.error("Error updating task status via API:", err));

      return null;
    }

    const original = store.getStoreTasks().find(t => t.id === taskId);
    if (!original) return null;

    const updates: Partial<Task> = { status };
    if (status === "accepted") {
      updates.completed_at = new Date().toISOString();
    }
    
    const updated = store.updateStoreTask(taskId, updates);

    // Dynamic notification generation using ScenarioEngine
    if (status === "in_progress") {
      store.createStoreNotification(
        original.creator_id,
        "tasks",
        "Task Started",
        `${user?.full_name || "Member"} started working on: ${original.title}`,
        "/tasks"
      );
    } else if (status === "submitted") {
      ScenarioEngine.trigger("task_submitted", { task: original, submitterName: user?.full_name || "Member", leadId: original.creator_id });
    } else if (status === "revision") {
      ScenarioEngine.trigger("task_revision_requested", { task: original, assigneeId: original.assignee_id, note: "Please review the feedback and resubmit." });
    } else if (status === "accepted" && original.status !== "accepted") {
      const targetUser = store.getStoreUsers().find(u => u.id === original.assignee_id);
      if (targetUser) {
        ScenarioEngine.trigger("task_completed", { task: original, assignee: targetUser, leadId: original.creator_id });
      }
      if (user && user.id === original.assignee_id) {
        refreshUser();
      }
    }

    refreshStore();
    return updated;
  }, [user, refreshStore, refreshUser]);

  const addTaskComment = useCallback((taskId: string, body: string) => {
    if (!user) throw new Error("Must be logged in to comment");
    
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    if (!useMock) {
      fetch("/api/tasks/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, bodyText: body }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to add comment");
          return res.json();
        })
        .then(() => {
          refreshStore();
        })
        .catch((err) => console.error("Error adding task comment via API:", err));

      return {
        id: `temp-${Date.now()}`,
        task_id: taskId,
        author_id: user.id,
        body: body,
        created_at: new Date().toISOString(),
      } as TaskComment;
    }

    const comm = store.addStoreComment(taskId, user.id, body);
    
    const task = store.getStoreTasks().find(t => t.id === taskId);
    if (task) {
      const recipientId = user.id === task.assignee_id ? task.creator_id : task.assignee_id;
      store.createStoreNotification(
        recipientId,
        "tasks",
        "New comment on task",
        `${user.full_name}: ${body.substring(0, 40)}${body.length > 40 ? '...' : ''}`,
        "/tasks"
      );
    }

    refreshStore();
    return comm;
  }, [user, refreshStore]);

  const addTaskAttachment = useCallback((taskId: string, fileName: string, fileSize: number, fileUrl: string = "#") => {
    if (!user) throw new Error("Must be logged in to upload");

    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    if (!useMock) {
      fetch("/api/tasks/attachments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, fileName, fileUrl, fileSize }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to add attachment");
          return res.json();
        })
        .then(() => {
          refreshStore();
        })
        .catch((err) => console.error("Error adding task attachment via API:", err));

      return {
        id: `temp-${Date.now()}`,
        task_id: taskId,
        uploader_id: user.id,
        file_name: fileName,
        file_url: fileUrl,
        file_size: fileSize,
        created_at: new Date().toISOString(),
      } as TaskAttachment;
    }

    const att = store.addStoreAttachment(taskId, user.id, fileName, fileSize, fileUrl);
    
    const task = store.getStoreTasks().find(t => t.id === taskId);
    if (task) {
      const recipientId = user.id === task.assignee_id ? task.creator_id : task.assignee_id;
      store.createStoreNotification(
        recipientId,
        "tasks",
        "New attachment on task",
        `${user.full_name} added a new attachment: ${fileName}`,
        "/tasks"
      );
    }

    refreshStore();
    return att;
  }, [user, refreshStore]);

  const recordSubmission = useCallback(async (taskId: string, fileName: string, fileUrl: string, source?: string, provider?: string) => {
    if (!user) return null;
    try {
      const res = await fetch("/api/tasks/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, fileName, fileUrl, source, provider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record submission");
      refreshStore();
      return data.submission;
    } catch (err) {
      console.error("recordSubmission error:", err);
      return null;
    }
  }, [user, refreshStore]);

  const fetchSubmissions = useCallback(async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/submissions?taskId=${encodeURIComponent(taskId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch submissions");
      return data.submissions || [];
    } catch (err) {
      console.error("fetchSubmissions error:", err);
      return [];
    }
  }, []);

  const reviewSubmission = useCallback(async (submissionId: string, status: "pending" | "accepted" | "revision", reviewerComment?: string) => {
    try {
      const res = await fetch("/api/tasks/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, status, reviewerComment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to review submission");
      refreshStore();
      return data.submission;
    } catch (err) {
      console.error("reviewSubmission error:", err);
      return null;
    }
  }, [refreshStore]);

  const deleteSubmission = useCallback(async (submissionId: string) => {
    try {
      const res = await fetch(`/api/tasks/submissions?submissionId=${encodeURIComponent(submissionId)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete submission");
      refreshStore();
      return true;
    } catch (err) {
      console.error("deleteSubmission error:", err);
      return false;
    }
  }, [refreshStore]);

  const markNotificationRead = useCallback((notificationId: string) => {
    store.markStoreNotificationRead(notificationId);
    refreshStore();
  }, [refreshStore]);

  const markAllNotificationsRead = useCallback(() => {
    if (!user) return;
    store.markAllStoreNotificationsRead(user.id);
    refreshStore();
  }, [user, refreshStore]);

  const awardCoins = useCallback((userId: string, amount: number, sourceType: CoinLedgerEntry["source_type"], sourceId: string | null = null, note: string | null = null) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    if (!useMock) {
      fetch("/api/coins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, amount, sourceType, sourceId, note }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to award coins");
          return res.json();
        })
        .then((data) => {
          if (data.entry) {
            setLedger((prev) => [data.entry, ...prev]);
            refreshUser();
            refreshStore();
          }
        })
        .catch((err) => console.error("Error awarding coins via API:", err));

      return {
        id: `temp-coin-${Date.now()}`,
        user_id: userId,
        amount,
        source_type: sourceType,
        source_id: sourceId,
        note,
        created_at: new Date().toISOString(),
      } as CoinLedgerEntry;
    }

    const entry = store.addStoreCoinEntry(userId, amount, sourceType, sourceId, note);
    if (user && user.id === userId) {
      refreshUser();
    }
    refreshStore();
    return entry;
  }, [user, refreshStore, refreshUser]);

  const updateUserProfile = useCallback(async (userId: string, updates: { full_name?: string; bio?: string; team_id?: string | null; birth_date?: string; phone?: string; handbook_accepted_at?: string | null; commitment_score?: number }) => {
    // 1. Update in local store
    store.updateStoreUser(userId, updates);
    
    // 2. If Supabase is active, update in database via API to ensure synchronization across Neon & CockroachDB
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    const supabase = createClient();
    if (supabase && !useMock) {
      try {
        const res = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: userId,
            teamId: updates.team_id,
            fullName: updates.full_name,
            bio: updates.bio,
            birth_date: updates.birth_date,
            phone: updates.phone,
            role: undefined // Handled separately if changing roles
          })
        });
        const data = await res.json();
        if (data.error) {
          console.error("API profile update error:", data.error);
        }
      } catch (err) {
        console.error("Profile update exception:", err);
      }
    } else if (supabase) {
      // Direct client-side fallback if mock mode is disabled or for bio changes in general
      try {
        await supabase
          .from("profiles")
          .update({
            full_name: updates.full_name,
            bio: updates.bio,
            team_id: updates.team_id,
            birth_date: updates.birth_date,
            phone: updates.phone,
          })
          .eq("id", userId);
      } catch (e) {
        console.error(e);
      }
    }
    
    if (user && user.id === userId) {
      refreshUser();
    }
    refreshStore();
  }, [user, refreshStore, refreshUser]);

  const updateUserBio = useCallback((userId: string, bio: string) => {
    updateUserProfile(userId, { bio });
  }, [updateUserProfile]);

  const updateUserGoals = useCallback((userId: string, goals: string[]) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(`wm_db_goals_${userId}`, JSON.stringify(goals));
    }
    refreshStore();
  }, [refreshStore]);

  const getUserGoals = useCallback((userId: string): string[] => {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(`wm_db_goals_${userId}`);
    if (raw) {
      try {
        return JSON.parse(raw) as string[];
      } catch {
        return [];
      }
    }
    // Return a default goal for Ahmed to populate initial state
    if (userId === "user-ahmed") {
      const defaultGoals = ["Complete the foundational leadership course", "Read two knowledge center articles this week"];
      window.localStorage.setItem(`wm_db_goals_${userId}`, JSON.stringify(defaultGoals));
      return defaultGoals;
    }
    return [];
  }, []);

  const getComments = useCallback((taskId: string) => {
    return commentsState[taskId] || [];
  }, [commentsState]);

  const getAttachments = useCallback((taskId: string) => {
    return attachmentsState[taskId] || [];
  }, [attachmentsState]);

  const createTeam = useCallback((teamData: Omit<Team, "id" | "created_at">) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    const supabase = createClient();
    
    if (supabase && !useMock) {
      fetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: teamData.name,
          description: teamData.description,
          icon: (teamData as any).icon || "[DIR]",
          color: (teamData as any).color || "#3B82F6",
          capacity: (teamData as any).capacity || 10,
          visibility: (teamData as any).visibility || "public",
        }),
      }).then((res) => {
        if (res.ok) {
          refreshStore();
        } else {
          console.error("Error creating team via API");
        }
      });
      
      return {
        ...teamData,
        id: `team-${Date.now()}`,
        created_at: new Date().toISOString(),
      } as Team;
    }
    
    const newTeam = store.createStoreTeam(teamData);
    refreshStore();
    return newTeam;
  }, [refreshStore]);

  const deleteTeam = useCallback((teamId: string) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    const supabase = createClient();
    
    if (supabase && !useMock) {
      fetch("/api/admin/teams", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: teamId }),
      }).then((res) => {
        if (res.ok) {
          refreshStore();
        } else {
          console.error("Error deleting team via API");
        }
      });
    }
    store.deleteStoreTeam(teamId);
    refreshStore();
  }, [refreshStore]);

  const updateTeam = useCallback(async (teamId: string, updates: Partial<Team>) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    const supabase = createClient();
    
    if (supabase && !useMock) {
      try {
        const res = await fetch("/api/admin/teams", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: teamId,
            name: updates.name,
            description: updates.description,
            icon: (updates as any).icon,
            color: (updates as any).color,
            leadId: updates.lead_id,
            assistantLeadId: (updates as any).assistant_lead_id,
            capacity: (updates as any).capacity,
            weeklyGoals: (updates as any).weekly_goals,
            monthlyGoals: (updates as any).monthly_goals,
            activeProjects: (updates as any).active_projects,
            kpis: (updates as any).kpis,
            internalNotes: (updates as any).internal_notes,
            visibility: (updates as any).visibility,
            status: (updates as any).status,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          refreshStore();
          return data.team;
        }
      } catch (err) {
        console.error("Error updating team via API:", err);
      }
      return null;
    }
    
    const updated = store.updateStoreTeam(teamId, updates);
    refreshStore();
    return updated;
  }, [refreshStore]);

  const createPost = useCallback((body: string, category: string) => {
    if (!user) return;
    
    // Save to local store instantly - skipped (suspended)
    
    refreshStore();

    // Background sync to CockroachDB API
    fetch("/api/community/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", body, category })
    }).then(() => refreshStore());
  }, [user, refreshStore]);

  const editPost = useCallback((postId: string, body: string) => {
    if (!user) return;
    
    // Edit locally instantly - skipped (suspended)
    refreshStore();

    // Background sync to CockroachDB API
    fetch("/api/community/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "edit", postId, body })
    }).then(() => refreshStore());
  }, [user, refreshStore]);

  const reactPost = useCallback((postId: string, reactionType: "like" | "love" | "support" | "dislike") => {
    if (!user) return;
    // react locally - skipped (suspended)
    refreshStore();

    // Background sync to CockroachDB API
    fetch("/api/community/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "react", postId, reactionType })
    }).then(() => refreshStore());
  }, [user, refreshStore]);

  const addComment = useCallback((postId: string, body: string) => {
    if (!user) return;
    // comment locally - skipped (suspended)
    refreshStore();

    // Background sync to CockroachDB API
    fetch("/api/community/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "comment", postId, commentBody: body })
    }).then(() => refreshStore());
  }, [user, refreshStore]);

  const addCommentReply = useCallback((postId: string, commentId: string, body: string) => {
    if (!user) return;
    // reply locally - skipped (suspended)
    refreshStore();

    // Background sync to CockroachDB API
    fetch("/api/community/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reply", postId, commentId, commentBody: body })
    }).then(() => refreshStore());
  }, [user, refreshStore]);

  const createMeeting = useCallback((meetingData: any) => {
    if (!user) return;
    
    // Save to local store instantly - skipped (suspended)
    
    refreshStore();

    // Background sync to database
    const supabase = createClient();
    if (supabase) {
      supabase.from("meetings").insert({
        title: meetingData.title,
        title_en: meetingData.title_en,
        description: meetingData.description,
        meeting_type: meetingData.meeting_type,
        team_id: meetingData.team_id,
        scheduled_at: meetingData.scheduled_at,
        livekit_room_id: meetingData.provider,
        created_by: user.id
      }).select().single().then(async ({ data: newMeeting, error }) => {
        if (error) {
          console.warn("Supabase background createMeeting error:", (error as Error).message);
        } else if (newMeeting) {
          refreshStore();

          // Create notifications for all eligible users in database!
          try {
            let targets: string[] = [];
            if (meetingData.meeting_type === "general") {
              const { data: profiles } = await supabase.from("profiles").select("id");
              if (profiles) {
                targets = profiles.map(p => p.id).filter(id => id !== user.id);
              }
            } else if (meetingData.meeting_type === "team" && meetingData.team_id) {
              const { data: profiles } = await supabase.from("profiles").select("id").eq("team_id", meetingData.team_id);
              if (profiles) {
                targets = profiles.map(p => p.id).filter(id => id !== user.id);
              }
            }

            if (targets.length > 0) {
              const inserts = targets.map(uid => ({
                user_id: uid,
                category: "system",
                title: "New Meeting Scheduled",
                title_en: "New Meeting Scheduled",
                body: `A new ${meetingData.meeting_type} meeting "${meetingData.title}" has been scheduled.`,
                body_en: `A new ${meetingData.meeting_type} meeting "${meetingData.title}" has been scheduled.`,
                link: `/meetings?room=${newMeeting.id}&title=${encodeURIComponent(newMeeting.title)}`,
                read: false
              }));
              await supabase.from("notifications").insert(inserts);
            }
          } catch (notifErr: any) {
            console.error("Failed to insert meeting notifications in Supabase:", notifErr.message);
          }
        }
      });
    }
  }, [user, refreshStore]);

  const approveApplication = useCallback(async (appId: string) => {
    store.approveStoreApplication(appId);
    refreshStore();
  }, [refreshStore]);

  const rejectApplication = useCallback(async (appId: string) => {
    store.rejectStoreApplication(appId);
    refreshStore();
  }, [refreshStore]);

  const createRoadmap = useCallback((roadmapData: any) => {
    const roadmapsList = store.getStorageItem<any[]>("wm_db_roadmaps", []);
    const newRoadmap = {
      ...roadmapData,
      id: `roadmap-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    roadmapsList.push(newRoadmap);
    store.setStorageItem("wm_db_roadmaps", roadmapsList);
    setRoadmaps(roadmapsList);
    refreshStore();
    return newRoadmap;
  }, [refreshStore]);

  const deleteRoadmap = useCallback((roadmapId: string) => {
    const roadmapsList = store.getStorageItem<any[]>("wm_db_roadmaps", []);
    const filtered = roadmapsList.filter(r => r.id !== roadmapId);
    store.setStorageItem("wm_db_roadmaps", filtered);
    setRoadmaps(filtered);

    // clean assignments
    const assigns = store.getStorageItem<any[]>("wm_db_roadmap_assignments", []);
    const filteredAssigns = assigns.filter(a => a.roadmap_id !== roadmapId);
    store.setStorageItem("wm_db_roadmap_assignments", filteredAssigns);
    setRoadmapAssignments(filteredAssigns);

    refreshStore();
  }, [refreshStore]);

  const assignRoadmapToUser = useCallback((userId: string, roadmapId: string | null) => {
    const assigns = store.getStorageItem<any[]>("wm_db_roadmap_assignments", []);
    const filtered = assigns.filter(a => a.user_id !== userId);
    
    if (roadmapId) {
      const roadmapsList = store.getStorageItem<any[]>("wm_db_roadmaps", []);
      const roadmap = roadmapsList.find(r => r.id === roadmapId);
      filtered.push({
        user_id: userId,
        roadmap_id: roadmapId,
        progress: 0,
        completed_count: 0,
        assigned_at: new Date().toISOString()
      });
      ScenarioEngine.trigger("roadmap_assigned", { userId, roadmapId, title: roadmap?.title || "New Roadmap" });
    }
    
    store.setStorageItem("wm_db_roadmap_assignments", filtered);
    setRoadmapAssignments(filtered);
    refreshStore();
  }, [refreshStore]);

  const removeRoadmapFromUser = useCallback((userId: string) => {
    assignRoadmapToUser(userId, null);
  }, [assignRoadmapToUser]);

  const buyCourse = useCallback(async (courseId: string) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    const userId = user?.id || "";

    if (!useMock) {
      try {
        const res = await fetch("/api/marketplace/purchase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId })
        });
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Failed to purchase course");
        }
      } catch (err: unknown) {
        console.error("API Course purchase failed, falling back to local simulation:", err);
      }
    }

    // Trigger local simulation purchase & scenario engine (updates coin ledger, deducts balance, inserts course_progress)
    ScenarioEngine.trigger("course_purchased", { buyerId: userId, courseId });
    refreshStore();
    return { success: true };
  }, [user, refreshStore]);

  const updateCourseProgress = useCallback(async (courseId: string, lessonsCompleted: number, completed: boolean) => {
    const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
    const userId = user?.id || "";

    if (!useMock) {
      try {
        const res = await fetch("/api/marketplace/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId, lessonsCompleted, completed })
        });
        if (!res.ok) throw new Error("Failed to save progress");
      } catch (err) {
        console.error("API Course progress save failed, falling back to local simulation:", err);
      }
    }

    // Trigger local simulation progress update (awards XP/coins if completed, logs ledger entries)
    store.updateStoreCourseProgress(userId, courseId, lessonsCompleted, completed);
    
    // Trigger scenarios
    const progressList = store.getStorageItem<any[]>("wm_db_course_progress", []);
    const currentProg = progressList.find(p => p.user_id === userId && p.course_id === courseId);
    
    // Trigger lesson completed
    const course = store.getStoreCourses().find(c => c.id === courseId);
    const totalLessons = course?.lessons_count || 5;
    ScenarioEngine.trigger("lesson_completed", { userId, courseId, lessonsCompleted, totalLessons });
    
    if (completed) {
      ScenarioEngine.trigger("course_completed", { userId, courseId });
    }

    refreshStore();
  }, [user, refreshStore]);

  const toggleCourseFavorite = useCallback((courseId: string) => {
    const userId = user?.id || "";
    const favorites = store.getStorageItem<string[]>(`wm_favorites_${userId}`, []);
    let isFav = false;
    let newFavs = [];
    if (favorites.includes(courseId)) {
      newFavs = favorites.filter(id => id !== courseId);
    } else {
      newFavs = [...favorites, courseId];
      isFav = true;
    }
    store.setStorageItem(`wm_favorites_${userId}`, newFavs);
    
    const course = store.getStoreCourses().find(c => c.id === courseId);
    ScenarioEngine.trigger("course_favorited", { userId, courseTitle: course?.title || "Course", isFavorite: isFav });
    
    refreshStore();
  }, [user, refreshStore]);

  const updateCourseStatus = useCallback((courseId: string, status: "not_started" | "in_progress" | "completed" | "paused") => {
    const userId = user?.id || "";
    const progressList = store.getStorageItem<any[]>("wm_db_course_progress", []);
    const idx = progressList.findIndex(p => p.user_id === userId && p.course_id === courseId);
    
    if (idx !== -1) {
      progressList[idx] = { ...progressList[idx], study_status: status };
      store.setStorageItem("wm_db_course_progress", progressList);
      
      const course = store.getStoreCourses().find(c => c.id === courseId);
      if (status === "paused") {
        ScenarioEngine.trigger("course_paused", { userId, courseTitle: course?.title || "Course" });
      }
    }
    refreshStore();
  }, [user, refreshStore]);

  return (
    <StoreContext.Provider
      value={{
        tasks,
        notifications,
        season,
        users,
        comments: getComments,
        attachments: getAttachments,
        ledger,
        teams,
        posts,
        meetings,
        applications,
        roadmaps,
        roadmapAssignments,
        mandatoryCourses,
        courseProgress,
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
        markNotificationRead,
        markAllNotificationsRead,
        awardCoins,
        updateUserBio,
        updateUserProfile,
        updateUserGoals,
        getUserGoals,
        refreshStore,
        createTeam,
        deleteTeam,
        updateTeam,
        createPost,
        editPost,
        reactPost,
        addComment,
        addCommentReply,
        createMeeting,
        approveApplication,
        rejectApplication,
        createRoadmap,
        deleteRoadmap,
        assignRoadmapToUser,
        removeRoadmapFromUser,
        buyCourse,
        updateCourseProgress,
        toggleCourseFavorite,
        updateCourseStatus,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}
