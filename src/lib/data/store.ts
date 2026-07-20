import type {
  Task,
  TaskComment,
  TaskAttachment,
  AppNotification,
  CoinLedgerEntry,
  User,
  Season,
  NotificationCategory,
  Course,
  Team,
} from "@/lib/types";

import * as mockDataModule from "./mock-data";

function getMockData() {
  if (process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "true") {
    return {
      mockCourses: mockDataModule.mockCourses,
      mockTeams: mockDataModule.mockTeams,
      mockUsers: [],
      mockTasks: [],
      mockApplications: [],
    };
  }
  return mockDataModule;
}

// LocalStorage Keys
const KEYS = {
  TASKS: "wm_db_tasks",
  COMMENTS: "wm_db_comments",
  ATTACHMENTS: "wm_db_attachments",
  NOTIFICATIONS: "wm_db_notifications",
  LEDGER: "wm_db_ledger",
  USERS: "wm_db_users",
  SEASON: "wm_db_season",
  COURSES: "wm_db_courses",
  TEAMS: "wm_db_teams",
  APPLICATIONS: "wm_db_applications",
  PROGRESS: "wm_db_course_progress",
};

// Safe localStorage helper
export function getStorageItem<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue;
  try {
    const data = window.localStorage.getItem(key);
    return data ? (JSON.parse(data) as T) : defaultValue;
  } catch (e) {
    console.error(`Error reading key ${key} from localStorage`, e);
    return defaultValue;
  }
}

export function setStorageItem<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Error writing key ${key} to localStorage`, e);
  }
}

// Store initialized status
let isInitialized = false;

export function sanitizeTeamsToEnglish(teams: Team[]): Team[] {
  return teams.filter(t => !/[\u0600-\u06FF]/.test(t.name) && !/[\u0600-\u06FF]/.test(t.description || ""));
}

export function cleanMemberSessionsKeepOwner() {
  if (typeof window === "undefined") return;
  try {
    const sessionRaw = window.localStorage.getItem("wm-demo-session");
    if (sessionRaw) {
      const u = JSON.parse(sessionRaw);
      const isOwner = u && (u.role === "owner" || u.email === "ahmedibrahimnmr@gmail.com" || u.email === "ahmedibrahimnmr@gmail.com");
      if (!isOwner) {
        window.localStorage.removeItem("wm-demo-session");
      }
    }
    // Also clear any stored member passwords while preserving owner passwords if stored
    const pwdRaw = window.localStorage.getItem("wm_db_passwords");
    if (pwdRaw) {
      const pwds = JSON.parse(pwdRaw);
      const cleaned: Record<string, string> = {};
      if (pwds["ahmedibrahimnmr@gmail.com"]) cleaned["ahmedibrahimnmr@gmail.com"] = pwds["ahmedibrahimnmr@gmail.com"];
      if (pwds["ahmedibrahimnmr@gmail.com"]) cleaned["ahmedibrahimnmr@gmail.com"] = pwds["ahmedibrahimnmr@gmail.com"];
      window.localStorage.setItem("wm_db_passwords", JSON.stringify(cleaned));
    }
  } catch (e) {
    console.error("Error cleaning member sessions", e);
  }
}

export function initializeStore(force = false) {
  if (typeof window === "undefined") return;
  if (isInitialized && !force) return;

  cleanMemberSessionsKeepOwner();

  if (!window.localStorage.getItem(KEYS.USERS)) {
    setStorageItem(KEYS.USERS, getMockData().mockUsers);
  }
  if (!window.localStorage.getItem(KEYS.TASKS)) {
    setStorageItem(KEYS.TASKS, getMockData().mockTasks);
  }
  if (!window.localStorage.getItem(KEYS.NOTIFICATIONS)) {
    setStorageItem(KEYS.NOTIFICATIONS, []);
  }
  if (!window.localStorage.getItem(KEYS.LEDGER)) {
    setStorageItem(KEYS.LEDGER, []);
  }
  if (!window.localStorage.getItem(KEYS.SEASON)) {
    setStorageItem(KEYS.SEASON, {
      id: "season-5",
      name: "Season 1",
      goal_coins: 100000,
      coins_spent: 0,
      started_at: new Date().toISOString(),
      ends_at: new Date(Date.now() + 120 * 86400000).toISOString(),
    });
  }
  if (!window.localStorage.getItem(KEYS.COMMENTS)) {
    setStorageItem(KEYS.COMMENTS, []);
  }
  if (!window.localStorage.getItem(KEYS.ATTACHMENTS)) {
    setStorageItem(KEYS.ATTACHMENTS, []);
  }
  if (!window.localStorage.getItem(KEYS.COURSES)) {
    setStorageItem(KEYS.COURSES, getMockData().mockCourses);
  }
  if (!window.localStorage.getItem(KEYS.PROGRESS)) {
    setStorageItem(KEYS.PROGRESS, []);
  }

  // Force update/migration to all official teams and sanitize to English
  const existingTeams = getStorageItem<Team[]>(KEYS.TEAMS, []);
  const officialTeams = getMockData().mockTeams || [];
  const teamMap = new Map(existingTeams.map(t => [t.id, t]));
  
  officialTeams.forEach((t) => {
    teamMap.set(t.id, t); // Overwrite cached teams with official English teams
  });
  
  const mergedTeams = Array.from(teamMap.values());
  const sanitizedTeams = sanitizeTeamsToEnglish(mergedTeams);
  setStorageItem(KEYS.TEAMS, sanitizedTeams);

  if (!window.localStorage.getItem(KEYS.APPLICATIONS)) {
    setStorageItem(KEYS.APPLICATIONS, []);
  }

  isInitialized = true;
}

// ── GETTERS ───────────────────────────────────────────────────

export function getStoreUsers(): User[] {
  initializeStore();
  return getStorageItem<User[]>(KEYS.USERS, []);
}

export function getStoreTasks(): Task[] {
  initializeStore();
  return getStorageItem<Task[]>(KEYS.TASKS, []);
}

export function getStoreComments(taskId: string): TaskComment[] {
  initializeStore();
  const all = getStorageItem<TaskComment[]>(KEYS.COMMENTS, []);
  return all.filter((c) => c.task_id === taskId);
}

export function getStoreAttachments(taskId: string): TaskAttachment[] {
  initializeStore();
  const all = getStorageItem<TaskAttachment[]>(KEYS.ATTACHMENTS, []);
  return all.filter((a) => a.task_id === taskId);
}

export function getStoreNotifications(userId: string): AppNotification[] {
  initializeStore();
  const all = getStorageItem<AppNotification[]>(KEYS.NOTIFICATIONS, []);
  return all.filter((n) => n.user_id === userId);
}

export function getStoreLedger(userId: string): CoinLedgerEntry[] {
  initializeStore();
  const all = getStorageItem<CoinLedgerEntry[]>(KEYS.LEDGER, []);
  return all.filter((l) => l.user_id === userId);
}

export function getStoreSeason(): Season {
  initializeStore();
  // Safe default
  const defaultSeason: Season = {
    id: "season-1",
    name: "Launch Season",
    goal_coins: 1000000,
    collected_coins: 643200,
    starts_at: new Date().toISOString(),
    ends_at: new Date(Date.now() + 75 * 86400000).toISOString(),
    active: true,
  };
  return getStorageItem<Season>(KEYS.SEASON, defaultSeason);
}

// ── MUTATIONS ─────────────────────────────────────────────────

export function updateStoreUser(userId: string, updates: Partial<User>): User | null {
  const users = getStoreUsers();
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) return null;

  const updated = { ...users[index], ...updates };
  users[index] = updated;
  setStorageItem(KEYS.USERS, users);

  // Sync demo session if current user
  if (typeof window !== "undefined") {
    const sessionRaw = window.localStorage.getItem("wm-demo-session");
    if (sessionRaw) {
      const session = JSON.parse(sessionRaw) as User;
      if (session.id === userId) {
        window.localStorage.setItem("wm-demo-session", JSON.stringify(updated));
      }
    }
  }

  return updated;
}

export function createStoreTask(task: Omit<Task, "id" | "created_at" | "updated_at" | "status" | "completed_at">): Task {
  const tasks = getStoreTasks();
  const newTask: Task = {
    ...task,
    id: `task-${Date.now()}`,
    status: "assigned",
    completed_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  tasks.unshift(newTask);
  setStorageItem(KEYS.TASKS, tasks);
  return newTask;
}

export function updateStoreTask(taskId: string, updates: Partial<Task>): Task | null {
  const tasks = getStoreTasks();
  const index = tasks.findIndex((t) => t.id === taskId);
  if (index === -1) return null;

  const updated = {
    ...tasks[index],
    ...updates,
    updated_at: new Date().toISOString(),
  };
  tasks[index] = updated;
  setStorageItem(KEYS.TASKS, tasks);
  return updated;
}

export function deleteStoreTask(taskId: string): void {
  const tasks = getStoreTasks();
  const filtered = tasks.filter((t) => t.id !== taskId);
  setStorageItem(KEYS.TASKS, filtered);

  // Clean up associated comments and attachments
  initializeStore();
  const comments = getStorageItem<any[]>(KEYS.COMMENTS, []);
  setStorageItem(KEYS.COMMENTS, comments.filter((c) => c.task_id !== taskId));
  const attachments = getStorageItem<any[]>(KEYS.ATTACHMENTS, []);
  setStorageItem(KEYS.ATTACHMENTS, attachments.filter((a) => a.task_id !== taskId));
}

export function addStoreComment(taskId: string, authorId: string, body: string): TaskComment {
  initializeStore();
  const comments = getStorageItem<TaskComment[]>(KEYS.COMMENTS, []);
  const newComment: TaskComment = {
    id: `comm-${Date.now()}`,
    task_id: taskId,
    author_id: authorId,
    body,
    created_at: new Date().toISOString(),
  };

  comments.push(newComment);
  setStorageItem(KEYS.COMMENTS, comments);
  return newComment;
}

export function addStoreAttachment(taskId: string, uploaderId: string, fileName: string, fileSize: number, fileUrl: string = "#"): TaskAttachment {
  initializeStore();
  const attachments = getStorageItem<TaskAttachment[]>(KEYS.ATTACHMENTS, []);
  const newAttachment: TaskAttachment = {
    id: `att-${Date.now()}`,
    task_id: taskId,
    uploader_id: uploaderId,
    file_name: fileName,
    file_url: fileUrl,
    file_size: fileSize,
    created_at: new Date().toISOString(),
  };

  attachments.push(newAttachment);
  setStorageItem(KEYS.ATTACHMENTS, attachments);
  return newAttachment;
}

export function createStoreNotification(userId: string, category: NotificationCategory, title: string, body: string, link: string | null = null): AppNotification {
  initializeStore();
  const notifications = getStorageItem<AppNotification[]>(KEYS.NOTIFICATIONS, []);
  const newNotif: AppNotification = {
    id: `notif-${Date.now()}`,
    user_id: userId,
    category,
    title,
    body,
    link,
    read: false,
    created_at: new Date().toISOString(),
  };

  notifications.unshift(newNotif);
  setStorageItem(KEYS.NOTIFICATIONS, notifications);
  return newNotif;
}

export function markStoreNotificationRead(notificationId: string): void {
  initializeStore();
  const notifications = getStorageItem<AppNotification[]>(KEYS.NOTIFICATIONS, []);
  const index = notifications.findIndex((n) => n.id === notificationId);
  if (index !== -1) {
    notifications[index].read = true;
    setStorageItem(KEYS.NOTIFICATIONS, notifications);
  }
}

export function markAllStoreNotificationsRead(userId: string): void {
  initializeStore();
  const notifications = getStorageItem<AppNotification[]>(KEYS.NOTIFICATIONS, []);
  let changed = false;
  notifications.forEach((n) => {
    if (n.user_id === userId && !n.read) {
      n.read = true;
      changed = true;
    }
  });
  if (changed) {
    setStorageItem(KEYS.NOTIFICATIONS, notifications);
  }
}

export function addStoreCoinEntry(userId: string, amount: number, sourceType: CoinLedgerEntry["source_type"], sourceId: string | null = null, note: string | null = null): CoinLedgerEntry {
  initializeStore();
  const ledger = getStorageItem<CoinLedgerEntry[]>(KEYS.LEDGER, []);
  
  // Prevent duplicate rewards for task completion
  if (sourceType === "task_completed" && sourceId) {
    const existing = ledger.find(l => l.user_id === userId && l.source_type === "task_completed" && l.source_id === sourceId);
    if (existing) {
      return existing;
    }
  }

  const newEntry: CoinLedgerEntry = {
    id: `coin-${Date.now()}`,
    user_id: userId,
    amount,
    source_type: sourceType,
    source_id: sourceId,
    note,
    created_at: new Date().toISOString(),
  };

  ledger.unshift(newEntry);
  setStorageItem(KEYS.LEDGER, ledger);

  // Update user's coin balance
  const users = getStoreUsers();
  const user = users.find((u) => u.id === userId);
  if (user) {
    const currentBalance = user.coins_balance || 0;
    const newBalance = Math.max(0, currentBalance + amount);
    updateStoreUser(userId, { coins_balance: newBalance });
  }

  // Update collective season progress if amount is positive
  if (amount > 0) {
    const season = getStoreSeason();
    season.collected_coins = (season.collected_coins || 0) + amount;
    setStorageItem(KEYS.SEASON, season);
  }

  return newEntry;
}

export function calculateReliability(userId: string): number {
  const tasks = getStoreTasks().filter((t) => t.assignee_id === userId);
  const completed = tasks.filter((t) => t.status === "accepted");
  if (tasks.length === 0) return 100; // Perfect starting score

  // Basic reliability calculation: accepted tasks / total assigned tasks
  const completedCount = completed.length;
  const totalCount = tasks.length;
  
  // Calculate on-time factor
  const onTimeCount = completed.filter((t) => {
    if (!t.due_date || !t.completed_at) return true;
    return new Date(t.completed_at) <= new Date(t.due_date);
  }).length;

  const completionRate = completedCount / totalCount;
  const onTimeRate = completedCount > 0 ? onTimeCount / completedCount : 1.0;

  const reliability = Math.round((completionRate * 0.7 + onTimeRate * 0.3) * 100);
  return Math.min(100, Math.max(0, reliability));
}

export function getStoreCourses(): Course[] {
  initializeStore();
  return getStorageItem<Course[]>(KEYS.COURSES, []);
}

export function createStoreCourse(course: Omit<Course, "id" | "created_at">): Course {
  initializeStore();
  const courses = getStoreCourses();
  const newCourse: Course = {
    ...course,
    id: `course-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  courses.unshift(newCourse);
  setStorageItem(KEYS.COURSES, courses);
  return newCourse;
}

export function getStoreTeams(): Team[] {
  initializeStore();
  const existing = getStorageItem<Team[]>(KEYS.TEAMS, []);
  const official = getMockData().mockTeams || [];
  
  const teamMap = new Map(existing.map(t => [t.id, t]));
  official.forEach((t) => {
    teamMap.set(t.id, t);
  });
  
  const merged = Array.from(teamMap.values());
  const sanitized = sanitizeTeamsToEnglish(merged);
  if (JSON.stringify(sanitized) !== JSON.stringify(existing)) {
    setStorageItem(KEYS.TEAMS, sanitized);
  }
  return sanitized;
}

export function createStoreTeam(team: Omit<Team, "id" | "created_at">): Team {
  initializeStore();
  const teams = getStoreTeams();
  const newTeam: Team = {
    ...team,
    id: `team-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  teams.push(newTeam);
  setStorageItem(KEYS.TEAMS, teams);
  return newTeam;
}

export function deleteStoreTeam(teamId: string): void {
  initializeStore();
  const teams = getStoreTeams();
  const filtered = teams.filter((t) => t.id !== teamId);
  setStorageItem(KEYS.TEAMS, filtered);
}

export function updateStoreTeam(teamId: string, updates: Partial<Team>): Team | null {
  initializeStore();
  const teams = getStoreTeams();
  const index = teams.findIndex((t) => t.id === teamId);
  if (index === -1) return null;

  const updated = {
    ...teams[index],
    ...updates,
    updated_at: new Date().toISOString(),
  };
  teams[index] = updated;
  setStorageItem(KEYS.TEAMS, teams);
  return updated;
}

export function updateStoreCourse(courseId: string, updates: Partial<Course>): void {
  initializeStore();
  const courses = getStoreCourses();
  const index = courses.findIndex((c) => c.id === courseId);
  if (index !== -1) {
    courses[index] = { ...courses[index], ...updates };
    setStorageItem(KEYS.COURSES, courses);
  }
}

export function deleteStoreCourse(courseId: string): void {
  initializeStore();

  // 1. Remove the course itself
  const courses = getStoreCourses();
  const filtered = courses.filter((c) => c.id !== courseId);
  setStorageItem(KEYS.COURSES, filtered);

  // 2. Remove all course progress records for this course (all users)
  const progressList = getStorageItem<any[]>(KEYS.PROGRESS, []);
  const filteredProgress = progressList.filter((p) => p.course_id !== courseId);
  setStorageItem(KEYS.PROGRESS, filteredProgress);

  // 3. Remove notifications that reference this course (link contains courseId)
  const notifications = getStorageItem<AppNotification[]>(KEYS.NOTIFICATIONS, []);
  const filteredNotifications = notifications.filter(
    (n) => !n.link || !n.link.includes(courseId)
  );
  setStorageItem(KEYS.NOTIFICATIONS, filteredNotifications);
}


export function getStoreCourseProgress(userId: string): any[] {
  initializeStore();
  const progressList = getStorageItem<any[]>(KEYS.PROGRESS, []);
  return progressList.filter((p) => p.user_id === userId);
}

export function updateStoreCourseProgress(userId: string, courseId: string, lessonsCompleted: number, completed: boolean): void {
  initializeStore();
  const progressList = getStorageItem<any[]>(KEYS.PROGRESS, []);
  const idx = progressList.findIndex((p) => p.user_id === userId && p.course_id === courseId);
  const wasCompleted = idx !== -1 ? !!progressList[idx].completed : false;
  
  const record = {
    user_id: userId,
    course_id: courseId,
    lessons_completed: lessonsCompleted,
    completed,
    last_accessed_at: new Date().toISOString(),
    purchase_date: idx !== -1 ? (progressList[idx].purchase_date || new Date().toISOString()) : new Date().toISOString()
  };

  if (idx !== -1) {
    progressList[idx] = record;
  } else {
    progressList.push(record);
  }
  setStorageItem(KEYS.PROGRESS, progressList);

  // If newly completed, award rewards!
  if (completed && !wasCompleted) {
    const courses = getStoreCourses();
    const course = courses.find((c) => c.id === courseId);
    const courseTitle = course ? course.title : "Unknown Course";
    const coinsReward = course?.reward_coins || 100;
    const xpReward = course?.reward_xp || 150;

    // Award coins
    addStoreCoinEntry(userId, coinsReward, "lesson_completed", courseId, `Course Completed: ${courseTitle}`);

    // Award XP
    const users = getStoreUsers();
    const targetUser = users.find((u) => u.id === userId);
    if (targetUser) {
      const currentXp = targetUser.xp || 0;
      updateStoreUser(userId, { xp: currentXp + xpReward });
    }

    // Create notification
    createStoreNotification(
      userId,
      "learning",
      "Congratulations on completing the course!",
      `You successfully completed "${courseTitle}" and earned ${coinsReward} coins and ${xpReward} XP!`,
      "/profile"
    );
  }
}

export function buyStoreCourse(userId: string, courseId: string): { success: boolean; error?: string } {
  initializeStore();
  const courses = getStoreCourses();
  const course = courses.find((c) => c.id === courseId);
  if (!course) return { success: false, error: "Course not found" };

  const price = course.price_coins || 0;
  if (price > 0) {
    const users = getStoreUsers();
    const buyer = users.find((u) => u.id === userId);
    if (!buyer) return { success: false, error: "User not found" };
    if ((buyer.coins_balance || 0) < price) {
      return { success: false, error: "Insufficient coin balance to purchase this course" };
    }

    // Deduct coins from buyer
    addStoreCoinEntry(userId, -price, "marketplace_purchase", courseId, `Purchased course: ${course.title}`);

    // Pay creator if course has one
    if (course.creator_id) {
      addStoreCoinEntry(course.creator_id, price, "marketplace_purchase", courseId, `Sold course: ${course.title} to member ${buyer.full_name}`);
    }
  }

  // Update buyers list
  const currentBuyers = course.buyers || [];
  if (!currentBuyers.includes(userId)) {
    currentBuyers.push(userId);
    updateStoreCourse(courseId, { buyers: currentBuyers });
  }

  // Initialize course progress
  updateStoreCourseProgress(userId, courseId, 0, false);

  return { success: true };
}

export interface MembershipApplication {
  id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
}

export function getStoreApplications(): MembershipApplication[] {
  initializeStore();
  return getStorageItem<MembershipApplication[]>(KEYS.APPLICATIONS, []);
}

export function approveStoreApplication(appId: string): User | null {
  initializeStore();
  const apps = getStoreApplications();
  const app = apps.find(a => a.id === appId);
  if (!app) return null;

  // Remove application
  const filtered = apps.filter(a => a.id !== appId);
  setStorageItem(KEYS.APPLICATIONS, filtered);

  // Create user
  const users = getStoreUsers();
  const newUser: User = {
    id: `user-${Date.now()}`,
    email: app.email,
    full_name: app.full_name,
    bio: "",
    avatar_url: null,
    role: (app.role as unknown) as any,
    team_id: null,
    coins_balance: 0,
    reliability_score: 100,
    joined_at: new Date().toISOString(),
  };
  users.push(newUser);
  setStorageItem(KEYS.USERS, users);
  return newUser;
}

export function rejectStoreApplication(appId: string): void {
  initializeStore();
  const apps = getStoreApplications();
  const filtered = apps.filter(a => a.id !== appId);
  setStorageItem(KEYS.APPLICATIONS, filtered);
}
