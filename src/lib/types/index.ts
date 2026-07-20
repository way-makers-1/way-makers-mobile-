/**
 * Core domain types for Way Makers.
 * These mirror the database schema in `supabase/schema.sql` and are shared
 * across server and client code.
 */

export type Role = "super_admin" | "admin" | "team_lead" | "member" | "owner";

export type LifecycleStatus = 
  | "Applicant"
  | "Candidate"
  | "Trial Member"
  | "Active Member"
  | "Senior Member"
  | "Team Leader"
  | "Department Head"
  | "Administrator"
  | "Super Administrator"
  | "Alumni"
  | "Inactive Member";

export interface Team {
  id: string;
  name: string;
  name_ar?: string;
  name_en?: string;
  department?: string;
  description: string;
  lead_id: string;
  created_at: string;

  // New expanded fields
  code?: string;
  mission?: string;
  objectives?: string[];
  quarterly_goals?: string[];
  knowledge_base?: unknown[];
  pinned_resources?: unknown[];
  department_files?: unknown[];
  learning_roadmap?: unknown[];
  announcements?: unknown[];
  reports?: unknown[];
  quick_actions?: unknown[];
  health_status?: string;
  workspace_settings?: any;

  icon?: string;
  color?: string;
  assistant_lead_id?: string;
  capacity?: number;
  active_projects?: string[];
  weekly_goals?: string[];
  monthly_goals?: string[];
  kpis?: string[];
  performance_metrics?: { productivity: number; completion_rate: number; score?: number };
  visibility?: "public" | "private";
  recruitment_status?: "open" | "closed";
  status?: string;
  internal_notes?: string;
  internal_rules?: string[];
  required_skills?: string[];
  learning_resources?: string[];
  statistics?: { tasks_completed: number; pending_tasks?: number; total_tasks: number; coins_earned: number };
  activity_timeline?: { id: string; event: string; date: string }[];

  /** Google Drive folder link for task submission uploads (admin-configurable per team). */
  drive_folder_url?: string | null;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  bio: string;
  avatar_url: string | null;
  role: Role;
  team_id: string | null;
  coins_balance: number;
  reliability_score: number;
  joined_at: string;

  // New admin management fields
  xp?: number;
  badges?: string[];
  secondary_teams?: string[];
  frozen?: boolean;
  suspended_until?: string | null;
  internal_notes?: string;
  approved?: boolean;
  birth_date?: string;
  phone?: string;
  password?: string;
  
  // OOS Phase 2 Lifecycle & Commitment tracking
  lifecycle_status?: LifecycleStatus;
  handbook_accepted_at?: string | null;
  commitment_score?: number;
  last_activity_at?: string;
  attendance_count?: number;
  learning_completion_rate?: number;
  leadership_history?: string[];
}

export type TaskStatus =
  | "assigned"
  | "in_progress"
  | "submitted"
  | "accepted"
  | "revision";

export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string;
  creator_id: string;
  team_id: string;
  workspace_id: string | null;
  due_date: string | null;
  completed_at: string | null;
  coins_reward: number;
  xp_reward?: number;
  created_at: string;
  updated_at: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface TaskAttachment {
  id: string;
  task_id: string;
  uploader_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  created_at: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  skill_level?: "beginner" | "intermediate" | "advanced";
  duration_minutes?: number;
  estimated_duration?: string;
  total_hours?: number;
  thumbnail_url?: string | null;
  cover_image_url?: string | null;
  enrollment_deadline?: string | null;
  published_at?: string | null;
  lessons_count: number;
  created_at: string;
  status?: "draft" | "in_review" | "approved" | "pending_review" | "rejected" | "archived" | "hidden";
  price_type?: "free" | "coins" | "preview";
  price_coins?: number;
  creator_id?: string | null;
  buyers?: string[];
  visibility_scope?: "all" | "team" | "employee" | "one_team" | "multiple_teams" | "entire_platform";
  target_id?: string | null;
  reward_coins?: number;
  reward_reliability?: number;
  reward_xp?: number;
  prerequisites?: string[];

  // New Marketplace Fields
  instructor_name?: string;
  instructor_team?: string;
  language?: string;
  required_skills?: string[];
  learning_outcomes?: string[];
  target_audience?: string[];
  direct_link?: string;
  is_featured?: boolean;
  is_purchased?: boolean;
  average_rating?: number;
  purchases_count?: number;
  views_count?: number;
  downloads_count?: number;
  creator?: {
    id: string;
    full_name: string;
    team?: {
      id: string;
      name: string;
    } | null;
  } | null;
  ai_score?: number | null;
  ai_feedback?: {
    strengths: string[];
    weaknesses: string[];
    improvements: string[];
    safety_review: string[];
    recommendation: string;
  } | null;
  admin_notes?: string | null;
  submission_date?: string | null;
  deadline?: string | null;
}

export interface CourseProgress {
  user_id: string;
  course_id: string;
  lessons_completed: number;
  completed: boolean;
  last_accessed_at: string;
  study_status?: "not_started" | "in_progress" | "paused";
  purchase_date?: string;
  report_submitted?: boolean;
  report_content?: string;
  report_submitted_at?: string;
  ai_feedback_draft?: string;
  admin_feedback?: string;
  report_approved?: boolean;
}

export interface CourseNote {
  id: string;
  user_id: string;
  course_id: string;
  title: string;
  content: string;
  is_bookmarked: boolean;
  created_at: string;
  updated_at: string;
}

export interface LearningSession {
  id: string;
  user_id: string;
  course_id: string;
  start_time: string;
  end_time: string | null;
  duration_seconds: number;
  created_at: string;
}

export interface CoinLedgerEntry {
  id: string;
  user_id: string;
  amount: number;
  source_type:
    | "task_completed"
    | "lesson_completed"
    | "certificate_earned"
    | "assessment_passed"
    | "challenge_completed"
    | "achievement_unlocked"
    | "marketplace_purchase"
    | "manual_admin";
  source_id: string | null;
  note: string | null;
  created_at: string;
}

export type NotificationCategory =
  | "tasks"
  | "learning"
  | "system";

export interface AppNotification {
  id: string;
  user_id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  created_at: string;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  bonus_coins: number;
}

export interface UserAchievement {
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
}

export interface Season {
  id: string;
  name: string;
  goal_coins: number;
  collected_coins: number;
  starts_at: string;
  ends_at: string;
  active: boolean;
}

export interface MarketplaceItem {
  id: string;
  title: string;
  description: string;
  type: "course" | "path" | "resource" | "premium";
  price_coins: number;
  image_url: string | null;
}

export interface TaskSubmission {
  id: string;
  task_id: string;
  submitter_id: string;
  file_name: string;
  file_url: string;
  file_key: string;
  file_size: number;
  mime_type: string;
  version: number;
  status: "pending" | "accepted" | "revision";
  reviewer_comment: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  upload_timestamp: string;
  created_at: string;
  updated_at: string;
  profiles?: { full_name: string };
  reviewer?: { full_name: string };
}

// ==========================================
// Community Module Types
// ==========================================

export interface CommunityCategory {
  id: string;
  name: string;
  description: string;
  icon?: string;
  color?: string;
  order_index?: number;
}

export interface CommunityPost {
  id: string;
  title: string;
  content: string;
  category_id: string;
  author_id: string;
  team_id?: string | null;
  is_pinned: boolean;
  is_archived: boolean;
  view_count: number;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  author?: User;
  category?: CommunityCategory;
}

export interface CommunityComment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author?: User;
}

export interface CommunityLike {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface CommunityBookmark {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
}

// ==========================================
// Knowledge Library Types
// ==========================================

export interface KnowledgeCategory {
  id: string;
  name: string;
  description?: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeTopic {
  id: string;
  category_id: string;
  title: string;
  description?: string;
  thumbnail_url?: string;
  display_order: number;
  status: "published" | "draft";
  author_id?: string;
  visibility: string;
  estimated_reading_time?: number;
  created_at: string;
  updated_at: string;
  category?: KnowledgeCategory;
}

export interface KnowledgeResource {
  id: string;
  topic_id: string;
  title: string;
  description?: string;
  resource_type: string;
  url: string;
  image_url?: string;
  estimated_reading_time?: number;
  difficulty?: string;
  language?: string;
  tags?: string[];
  author?: string;
  publication_date?: string;
  notes?: string;
  priority: number;
  display_order: number;
  visibility: string;
  created_at: string;
  updated_at: string;
}
