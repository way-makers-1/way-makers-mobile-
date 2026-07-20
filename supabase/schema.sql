-- ============================================================================
-- Way Makers 1.0 — Complete Database Schema
-- ============================================================================
-- Target: Supabase (PostgreSQL 15+)
-- Convention: snake_case columns, plural table names, UUID primary keys,
--             timestamps with `timezone` (timestamptz), `created_at` + `updated_at`
--             on every table, soft-delete via `deleted_at` nullable column.
--
-- Row-Level Security (RLS) is enabled on ALL tables. Helper functions at the
-- top let policies stay concise and readable.
-- ============================================================================

-- ─── 1. Enable required extensions ────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── 2. Helper functions for RLS ───────────────────────────────────────────────

/**
 * Get the current authenticated user's UUID (from Supabase Auth JWT).
 * Returns NULL for anonymous requests.
 */
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid $$;

/**
 * Get the current user's role from the profiles table.
 * Returns 'member' as safe default if not found or not authenticated.
 */
CREATE OR REPLACE FUNCTION current_user_role() RETURNS text
  LANGUAGE sql STABLE SECURITY DEFINER
  AS $$
    SELECT COALESCE(
      (SELECT role FROM public.profiles WHERE id = auth.uid()),
      'member'
    );
  $$;

/**
 * Get the current user's team_id from the profiles table.
 * Returns NULL if not found or not authenticated.
 */
CREATE OR REPLACE FUNCTION current_user_team_id() RETURNS uuid
  LANGUAGE sql STABLE SECURITY DEFINER
  AS $$
    SELECT team_id FROM public.profiles WHERE id = auth.uid();
  $$;

/**
 * Check if the current user is a member of a specific team (direct member or lead).
 */
CREATE OR REPLACE FUNCTION is_team_member(team_uuid uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER
  AS $$
    SELECT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND team_id = team_uuid
    );
  $$;

/**
 * Check if the current user is an admin.
 */
CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER
  AS $$
    SELECT current_user_role() = 'admin';
  $$;


-- ============================================================================
-- SECTION A — CORE IDENTITY
-- ============================================================================

-- ─── A1. Teams ────────────────────────────────────────────────────────────────

CREATE TABLE public.teams (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        text NOT NULL,
  description text NOT NULL DEFAULT '',
  lead_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  icon               text NOT NULL DEFAULT '📁',
  color              text NOT NULL DEFAULT '#3B82F6',
  assistant_lead_id  uuid,
  capacity           integer NOT NULL DEFAULT 10,
  weekly_goals       text[] NOT NULL DEFAULT '{}',
  monthly_goals      text[] NOT NULL DEFAULT '{}',
  active_projects    text[] NOT NULL DEFAULT '{}',
  kpis               text[] NOT NULL DEFAULT '{}',
  internal_notes     text NOT NULL DEFAULT '',
  visibility         text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  status             text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz,
  code               text,
  mission            text DEFAULT '',
  objectives         text[] DEFAULT '{}',
  quarterly_goals    text[] DEFAULT '{}',
  knowledge_base     jsonb DEFAULT '[]'::jsonb,
  pinned_resources   jsonb DEFAULT '[]'::jsonb,
  department_files   jsonb DEFAULT '[]'::jsonb,
  learning_roadmap   jsonb DEFAULT '[]'::jsonb,
  announcements      jsonb DEFAULT '[]'::jsonb,
  reports            jsonb DEFAULT '[]'::jsonb,
  activity_timeline  jsonb DEFAULT '[]'::jsonb,
  quick_actions      jsonb DEFAULT '[]'::jsonb,
  health_status      text DEFAULT 'healthy',
  workspace_settings jsonb DEFAULT '{}'::jsonb
);

-- NOTE: lead_id references profiles which hasn't been created yet.
-- We add the FK constraint after profiles exists (see bottom of this file).

-- RLS
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "teams_select_all_authenticated"
  ON public.teams FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "teams_admin_insert"
  ON public.teams FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "teams_admin_or_lead_update"
  ON public.teams FOR UPDATE
  TO authenticated
  USING (is_admin() OR lead_id = auth.uid())
  WITH CHECK (is_admin() OR lead_id = auth.uid());

CREATE POLICY "teams_admin_delete"
  ON public.teams FOR DELETE
  TO authenticated
  USING (is_admin());


-- ─── A2. Profiles (extends Supabase Auth users) ───────────────────────────────

/**
 * Supabase Auth creates users in auth.users. This table holds the app-level
 * profile data linked 1:1 via the auth.users.id.
 */
CREATE TABLE public.profiles (
  id                 uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email              text NOT NULL,
  full_name          text NOT NULL DEFAULT '',
  bio                text NOT NULL DEFAULT '',
  avatar_url         text,
  role               text NOT NULL DEFAULT 'member'
                     CHECK (role IN ('member', 'team_lead', 'admin')),
  team_id            uuid REFERENCES public.teams(id) ON DELETE SET NULL,
  secondary_teams    text[] NOT NULL DEFAULT '{}',
  coins_balance      integer NOT NULL DEFAULT 0 CHECK (coins_balance >= 0),
  reliability_score  integer NOT NULL DEFAULT 0
                     CHECK (reliability_score BETWEEN 0 AND 100),
  xp                 integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  frozen             boolean NOT NULL DEFAULT false,
  suspended_until    timestamptz,
  badges             text[] NOT NULL DEFAULT '{}',
  internal_notes     text NOT NULL DEFAULT '',
  joined_at          timestamptz NOT NULL DEFAULT now(),
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  deleted_at         timestamptz,
  university         text,
  academic_year      text,
  skills             text[] NOT NULL DEFAULT '{}',
  rejection_reason   text,
  approved           boolean NOT NULL DEFAULT false
);

-- Index for looking up profiles by team
CREATE INDEX idx_profiles_team_id ON public.profiles(team_id);
-- Index for looking up profiles by role (admin queries)
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own_or_team_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR is_admin()
    OR (team_id IS NOT NULL AND is_team_member(team_id))
  );

CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR is_admin())
  WITH CHECK (id = auth.uid() OR is_admin());

CREATE POLICY "profiles_admin_update_role_and_team"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Auto-create profile on signup via trigger
CREATE OR REPLACE FUNCTION handle_new_user()
  RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER
  AS $$
  BEGIN
    INSERT INTO public.profiles (id, email, full_name, joined_at)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
      now()
    );
    RETURN NEW;
  END;
  $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Now add the FK constraint from teams.lead_id → profiles.id
ALTER TABLE public.teams
  ADD CONSTRAINT fk_teams_lead_id
  FOREIGN KEY (lead_id) REFERENCES public.profiles(id) ON DELETE RESTRICT;

ALTER TABLE public.teams
  ADD CONSTRAINT fk_teams_assistant_lead_id
  FOREIGN KEY (assistant_lead_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


-- ─── A3. User Goals ─────────────────────────────────────────────────────────

CREATE TABLE public.user_goals (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text NOT NULL DEFAULT '',
  target_date date,
  completed   boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_goals_user_id ON public.user_goals(user_id);

ALTER TABLE public.user_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "goals_select_own_or_team_or_admin"
  ON public.user_goals FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR is_admin()
  );

CREATE POLICY "goals_insert_own"
  ON public.user_goals FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "goals_update_own"
  ON public.user_goals FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "goals_delete_own"
  ON public.user_goals FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());


-- ─── A4. Achievements (catalog) ─────────────────────────────────────────────

CREATE TABLE public.achievements (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  code          text NOT NULL UNIQUE,
  title         text NOT NULL,
  description   text NOT NULL,
  icon          text NOT NULL DEFAULT '🎯',
  bonus_coins   integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "achievements_select_all"
  ON public.achievements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "achievements_admin_manage"
  ON public.achievements FOR ALL
  TO authenticated
  USING (is_admin());


-- ─── A5. User Achievements (unlocked) ────────────────────────────────────────

CREATE TABLE public.user_achievements (
  user_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_id  uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_ach_select_own_or_admin"
  ON public.user_achievements FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "user_ach_admin_insert"
  ON public.user_achievements FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());


-- ============================================================================
-- SECTION B — TASK CENTER (Phase 2)
-- ============================================================================

-- ─── B1. Workspaces ───────────────────────────────────────────────────────────

CREATE TABLE public.workspaces (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id     uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  name        text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);

CREATE INDEX idx_workspaces_team_id ON public.workspaces(team_id);

ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspaces_select_team_or_admin"
  ON public.workspaces FOR SELECT
  TO authenticated
  USING (is_team_member(team_id) OR is_admin());

CREATE POLICY "workspaces_lead_or_admin_insert"
  ON public.workspaces FOR INSERT
  TO authenticated
  WITH CHECK (is_admin() OR (
    EXISTS (SELECT 1 FROM public.teams WHERE id = team_id AND lead_id = auth.uid())
  ));

CREATE POLICY "workspaces_lead_or_admin_update"
  ON public.workspaces FOR UPDATE
  TO authenticated
  USING (is_admin() OR (
    EXISTS (SELECT 1 FROM public.teams WHERE id = team_id AND lead_id = auth.uid())
  ));


-- ─── B2. Tasks ──────────────────────────────────────────────────────────────

CREATE TABLE public.tasks (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           text NOT NULL,
  description     text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'assigned'
                  CHECK (status IN ('assigned', 'in_progress', 'submitted', 'accepted', 'revision')),
  priority        text NOT NULL DEFAULT 'medium'
                  CHECK (priority IN ('low', 'medium', 'high')),
  assignee_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  creator_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  team_id         uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  workspace_id    uuid REFERENCES public.workspaces(id) ON DELETE SET NULL,
  due_date        timestamptz,
  completed_at    timestamptz,
  coins_reward    integer NOT NULL DEFAULT 0 CHECK (coins_reward >= 0),
  xp_reward       integer NOT NULL DEFAULT 100 CHECK (xp_reward >= 0),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz
);

CREATE INDEX idx_tasks_assignee_id ON public.tasks(assignee_id);
CREATE INDEX idx_tasks_team_id ON public.tasks(team_id);
CREATE INDEX idx_tasks_status ON public.tasks(status);
CREATE INDEX idx_tasks_workspace_id ON public.tasks(workspace_id);
CREATE INDEX idx_tasks_creator_id ON public.tasks(creator_id);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Members see their own tasks and their team's tasks
CREATE POLICY "tasks_select_own_or_team_or_admin"
  ON public.tasks FOR SELECT
  TO authenticated
  USING (
    assignee_id = auth.uid()
    OR creator_id = auth.uid()
    OR is_team_member(team_id)
    OR is_admin()
  );

-- Team leads and admins can create tasks for team members
CREATE POLICY "tasks_lead_or_admin_insert"
  ON public.tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    is_admin() OR (
      is_team_member(team_id) AND current_user_role() IN ('team_lead', 'admin')
    )
  );

-- Assignee can update status, creator/lead can update details
CREATE POLICY "tasks_update_own_or_lead_or_admin"
  ON public.tasks FOR UPDATE
  TO authenticated
  USING (
    assignee_id = auth.uid()
    OR creator_id = auth.uid()
    OR is_team_member(team_id)
    OR is_admin()
  );

CREATE POLICY "tasks_admin_delete"
  ON public.tasks FOR DELETE
  TO authenticated
  USING (is_admin());


-- ─── B3. Task Comments ──────────────────────────────────────────────────────

CREATE TABLE public.task_comments (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id     uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_task_comments_task_id ON public.task_comments(task_id);
CREATE INDEX idx_task_comments_author_id ON public.task_comments(author_id);

ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "comments_select_task_visible"
  ON public.task_comments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_id
      AND (
        t.assignee_id = auth.uid()
        OR t.creator_id = auth.uid()
        OR is_team_member(t.team_id)
        OR is_admin()
      )
    )
  );

CREATE POLICY "comments_insert_task_member"
  ON public.task_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_id
      AND (is_team_member(t.team_id) OR is_admin())
    )
  );

CREATE POLICY "comments_delete_own_or_admin"
  ON public.task_comments FOR DELETE
  TO authenticated
  USING (author_id = auth.uid() OR is_admin());


-- ─── B4. Task Attachments ──────────────────────────────────────────────────

CREATE TABLE public.task_attachments (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id     uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  uploader_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name   text NOT NULL,
  file_url    text NOT NULL,          -- Supabase Storage URL
  file_size   bigint NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_task_attachments_task_id ON public.task_attachments(task_id);

ALTER TABLE public.task_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "attachments_select_task_visible"
  ON public.task_attachments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_id
      AND (
        t.assignee_id = auth.uid()
        OR t.creator_id = auth.uid()
        OR is_team_member(t.team_id)
        OR is_admin()
      )
    )
  );

CREATE POLICY "attachments_insert_task_member"
  ON public.task_attachments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_id
      AND (is_team_member(t.team_id) OR is_admin())
    )
  );

CREATE POLICY "attachments_delete_own_or_admin"
  ON public.task_attachments FOR DELETE
  TO authenticated
  USING (uploader_id = auth.uid() OR is_admin());


-- ============================================================================
-- SECTION C — LEARNING SYSTEM (Phase 3)
-- ============================================================================

-- ─── C1. Learning Paths ─────────────────────────────────────────────────────

CREATE TABLE public.learning_paths (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           text NOT NULL,
  description     text NOT NULL DEFAULT '',
  category        text NOT NULL DEFAULT 'general',
  difficulty      text NOT NULL DEFAULT 'beginner'
                  CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  is_english      boolean NOT NULL DEFAULT false,  -- true = English Academy path
  order_index     integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;

CREATE POLICY "learning_paths_select_all"
  ON public.learning_paths FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "learning_paths_admin_manage"
  ON public.learning_paths FOR ALL
  TO authenticated
  USING (is_admin());


-- ─── C2. Courses ────────────────────────────────────────────────────────────

CREATE TABLE public.courses (
  id                uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  path_id           uuid REFERENCES public.learning_paths(id) ON DELETE SET NULL,
  title             text NOT NULL,
  description       text NOT NULL DEFAULT '',
  category          text NOT NULL DEFAULT 'general',
  difficulty        text NOT NULL DEFAULT 'beginner'
                    CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  duration_minutes  integer NOT NULL DEFAULT 0,
  thumbnail_url     text,
  lessons_count     integer NOT NULL DEFAULT 0,
  is_english        boolean NOT NULL DEFAULT false,
  order_index       integer NOT NULL DEFAULT 0,
  creator_id        uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status            text NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'pending_review', 'in_review', 'approved', 'rejected', 'published', 'archived', 'hidden')),
  ai_score          integer,
  ai_feedback       jsonb,
  admin_notes       text,
  submission_date   timestamptz,
  deadline          timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz
);

CREATE INDEX idx_courses_category ON public.courses(category);
CREATE INDEX idx_courses_path_id ON public.courses(path_id);
CREATE INDEX idx_courses_is_english ON public.courses(is_english);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "courses_select_all"
  ON public.courses FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "courses_admin_manage"
  ON public.courses FOR ALL
  TO authenticated
  USING (is_admin());


-- ─── C3. Lessons ─────────────────────────────────────────────────────────────

CREATE TABLE public.lessons (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id   uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title       text NOT NULL,
  content     text NOT NULL DEFAULT '',    -- Markdown or HTML content
  order_index integer NOT NULL DEFAULT 0,
  duration_minutes integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_lessons_course_id ON public.lessons(course_id);

ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lessons_select_all"
  ON public.lessons FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "lessons_admin_manage"
  ON public.lessons FOR ALL
  TO authenticated
  USING (is_admin());


-- ─── C4. Course Progress ────────────────────────────────────────────────────

CREATE TABLE public.course_progress (
  user_id              uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id            uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lessons_completed    integer NOT NULL DEFAULT 0,
  completed            boolean NOT NULL DEFAULT false,
  completed_at         timestamptz,
  certificate_issued   boolean NOT NULL DEFAULT false,
  last_accessed_at     timestamptz NOT NULL DEFAULT now(),
  report_submitted     boolean NOT NULL DEFAULT false,
  report_content       text,
  report_submitted_at  timestamptz,
  ai_feedback_draft    text,
  admin_feedback       text,
  report_approved      boolean NOT NULL DEFAULT false,
  PRIMARY KEY (user_id, course_id)
);

CREATE INDEX idx_course_progress_user_id ON public.course_progress(user_id);

ALTER TABLE public.course_progress ENABLE ROW LEVEL SECURITY;

-- Users see their own progress; team leads see their team; admins see all
CREATE POLICY "progress_select_own_or_team_or_admin"
  ON public.course_progress FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR is_admin()
  );

-- Users can insert/update their own progress
CREATE POLICY "progress_upsert_own"
  ON public.course_progress FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "progress_update_own"
  ON public.course_progress FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());


-- ─── C5. Lesson Progress (granular per-lesson) ───────────────────────────────

CREATE TABLE public.lesson_progress (
  user_id        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id      uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed      boolean NOT NULL DEFAULT false,
  completed_at   timestamptz,
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX idx_lesson_progress_user_id ON public.lesson_progress(user_id);

ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lesson_progress_select_own"
  ON public.lesson_progress FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "lesson_progress_upsert_own"
  ON public.lesson_progress FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "lesson_progress_update_own"
  ON public.lesson_progress FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());


-- ─── C6. Assessments ─────────────────────────────────────────────────────────

CREATE TABLE public.assessments (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id   uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title       text NOT NULL,
  passing_score integer NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 0 AND 100),
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessments_select_all"
  ON public.assessments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "assessments_admin_manage"
  ON public.assessments FOR ALL
  TO authenticated
  USING (is_admin());


-- ─── C7. Assessment Results ──────────────────────────────────────────────────

CREATE TABLE public.assessment_results (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id   uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  score           integer NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 100),
  passed          boolean NOT NULL DEFAULT false,
  attempts        integer NOT NULL DEFAULT 1,
  completed_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assessment_id, user_id, completed_at)
);

CREATE INDEX idx_assessment_results_user_id ON public.assessment_results(user_id);

ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_results_select_own_or_admin"
  ON public.assessment_results FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "assessment_results_insert_own"
  ON public.assessment_results FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());


-- ─── C8. English Placement (Level Tracking) ─────────────────────────────────

CREATE TABLE public.english_levels (
  user_id      uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  level        text NOT NULL DEFAULT 'A0'
               CHECK (level IN ('A0','A1','A2','B1','B2','C1','C2')),
  placement_test_taken boolean NOT NULL DEFAULT false,
  vocabulary_mastered  integer NOT NULL DEFAULT 0,
  grammar_completed    integer NOT NULL DEFAULT 0,
  listening_completed  integer NOT NULL DEFAULT 0,
  speaking_completed   integer NOT NULL DEFAULT 0,
  updated_at           timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.english_levels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "english_levels_select_own_or_admin"
  ON public.english_levels FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "english_levels_upsert_own"
  ON public.english_levels FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "english_levels_update_own_or_admin"
  ON public.english_levels FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());


-- ─── C9. Bookmarks ───────────────────────────────────────────────────────────

CREATE TABLE public.bookmarks (
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id   uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);

ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bookmarks_select_own"
  ON public.bookmarks FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "bookmarks_upsert_own"
  ON public.bookmarks FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "bookmarks_delete_own"
  ON public.bookmarks FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());


-- ─── C10. Course Notes ────────────────────────────────────────────────────────
CREATE TABLE public.course_notes (
  id             uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id      uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title          text NOT NULL DEFAULT 'Untitled Note',
  content        text NOT NULL,
  is_bookmarked  boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_course_notes_user_course ON public.course_notes(user_id, course_id);

ALTER TABLE public.course_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "course_notes_select_own"
  ON public.course_notes FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "course_notes_insert_own"
  ON public.course_notes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "course_notes_update_own"
  ON public.course_notes FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "course_notes_delete_own"
  ON public.course_notes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());


-- ─── C11. Learning Sessions (Time Tracking) ─────────────────────────────────
CREATE TABLE public.learning_sessions (
  id               uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id        uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  start_time       timestamptz NOT NULL DEFAULT now(),
  end_time         timestamptz,
  duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_learning_sessions_user_course ON public.learning_sessions(user_id, course_id);

ALTER TABLE public.learning_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "learning_sessions_select_own"
  ON public.learning_sessions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "learning_sessions_insert_own"
  ON public.learning_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "learning_sessions_update_own"
  ON public.learning_sessions FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================================================
-- SECTION D — COMMUNITY (Phase 4)
-- ============================================================================

-- ─── D1. Community Posts ──────────────────────────────────────────────────

CREATE TABLE public.community_posts (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  author_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body        text NOT NULL,
  team_id     uuid REFERENCES public.teams(id) ON DELETE CASCADE,  -- NULL = global
  is_pinned   boolean NOT NULL DEFAULT false,
  is_announcement boolean NOT NULL DEFAULT false,
  likes_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);

CREATE INDEX idx_community_posts_author ON public.community_posts(author_id);
CREATE INDEX idx_community_posts_team ON public.community_posts(team_id);
CREATE INDEX idx_community_posts_created ON public.community_posts(created_at DESC);

ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "posts_select_visible"
  ON public.community_posts FOR SELECT
  TO authenticated
  USING (
    deleted_at IS NULL
    AND (team_id IS NULL OR is_team_member(team_id) OR is_admin())
  );

CREATE POLICY "posts_insert_authenticated"
  ON public.community_posts FOR INSERT
  TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "posts_update_own_or_admin"
  ON public.community_posts FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid() OR is_admin());

CREATE POLICY "posts_delete_own_or_admin"
  ON public.community_posts FOR DELETE
  TO authenticated
  USING (author_id = auth.uid() OR is_admin());


-- ─── D2. Post Replies ──────────────────────────────────────────────────────

CREATE TABLE public.post_replies (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id     uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);

CREATE INDEX idx_post_replies_post ON public.post_replies(post_id);

ALTER TABLE public.post_replies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "replies_select_visible"
  ON public.post_replies FOR SELECT
  TO authenticated
  USING (deleted_at IS NULL);

CREATE POLICY "replies_insert_authenticated"
  ON public.post_replies FOR INSERT
  TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "replies_delete_own_or_admin"
  ON public.post_replies FOR DELETE
  TO authenticated
  USING (author_id = auth.uid() OR is_admin());


-- ─── D3. Post Likes ─────────────────────────────────────────────────────────

CREATE TABLE public.post_likes (
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id     uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, post_id)
);

ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "likes_select_own"
  ON public.post_likes FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "likes_upsert_own"
  ON public.post_likes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "likes_delete_own"
  ON public.post_likes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());


-- ─── D4. Events ────────────────────────────────────────────────────────────

CREATE TABLE public.events (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title       text NOT NULL,
  description text NOT NULL DEFAULT '',
  event_date  timestamptz NOT NULL,
  event_type  text NOT NULL DEFAULT 'community'
              CHECK (event_type IN ('community', 'team', 'workshop', 'meeting')),
  team_id     uuid REFERENCES public.teams(id) ON DELETE CASCADE,
  created_by  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_events_date ON public.events(event_date);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "events_select_all"
  ON public.events FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "events_admin_or_lead_insert"
  ON public.events FOR INSERT
  TO authenticated
  WITH CHECK (is_admin() OR current_user_role() IN ('team_lead', 'admin'));


-- ─── D5. Event RSVPs ────────────────────────────────────────────────────────

CREATE TABLE public.event_rsvps (
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_id    uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_id)
);

ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rsvps_select_own_or_admin"
  ON public.event_rsvps FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "rsvps_upsert_own"
  ON public.event_rsvps FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "rsvps_delete_own"
  ON public.event_rsvps FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());


-- ─── D6. Challenges ────────────────────────────────────────────────────────

CREATE TABLE public.challenges (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title         text NOT NULL,
  description   text NOT NULL DEFAULT '',
  coins_reward  integer NOT NULL DEFAULT 0,
  start_date    timestamptz NOT NULL,
  end_date      timestamptz NOT NULL,
  team_id       uuid REFERENCES public.teams(id) ON DELETE CASCADE,
  created_by    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "challenges_select_all"
  ON public.challenges FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "challenges_admin_manage"
  ON public.challenges FOR ALL
  TO authenticated
  USING (is_admin());


-- ─── D7. Challenge Completions ─────────────────────────────────────────────

CREATE TABLE public.challenge_completions (
  user_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, challenge_id)
);

ALTER TABLE public.challenge_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "challenge_comp_select_own_or_admin"
  ON public.challenge_completions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "challenge_comp_admin_insert"
  ON public.challenge_completions FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());


-- ============================================================================
-- SECTION E — MEETINGS (Phase 4)
-- ============================================================================

-- ─── E1. Meetings ────────────────────────────────────────────────────────────

CREATE TABLE public.meetings (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title       text NOT NULL,
  description text NOT NULL DEFAULT '',
  meeting_type text NOT NULL DEFAULT 'general'
              CHECK (meeting_type IN ('general', 'team')),
  team_id     uuid REFERENCES public.teams(id) ON DELETE CASCADE,
  scheduled_at timestamptz NOT NULL,
  ended_at    timestamptz,
  livekit_room_id text,          -- LiveKit room ID (for Phase 4C)
  created_by  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_meetings_scheduled ON public.meetings(scheduled_at);
CREATE INDEX idx_meetings_team ON public.meetings(team_id);

ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "meetings_select_visible"
  ON public.meetings FOR SELECT
  TO authenticated
  USING (
    meeting_type = 'general'
    OR is_team_member(team_id)
    OR is_admin()
  );

CREATE POLICY "meetings_lead_or_admin_insert"
  ON public.meetings FOR INSERT
  TO authenticated
  WITH CHECK (
    is_admin() OR (
      meeting_type = 'team'
      AND EXISTS (
        SELECT 1 FROM public.teams WHERE id = team_id AND lead_id = auth.uid()
      )
    )
  );


-- ─── E2. Meeting Attendance ─────────────────────────────────────────────────

CREATE TABLE public.meeting_attendance (
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  meeting_id  uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  joined_at   timestamptz NOT NULL DEFAULT now(),
  left_at     timestamptz,
  duration_seconds integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, meeting_id)
);

CREATE INDEX idx_meeting_attendance_meeting ON public.meeting_attendance(meeting_id);

ALTER TABLE public.meeting_attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "attendance_select_own_or_admin"
  ON public.meeting_attendance FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "attendance_upsert_own"
  ON public.meeting_attendance FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "attendance_update_own_or_admin"
  ON public.meeting_attendance FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());


-- ─── E3. Meeting Shared Notes ───────────────────────────────────────────────

CREATE TABLE public.meeting_notes (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  meeting_id  uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.meeting_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "meeting_notes_select_visible"
  ON public.meeting_notes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.meetings m
      WHERE m.id = meeting_id
      AND (m.meeting_type = 'general' OR is_team_member(m.team_id) OR is_admin())
    )
  );

CREATE POLICY "meeting_notes_insert_visible"
  ON public.meeting_notes FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.meetings m
      WHERE m.id = meeting_id
      AND (m.meeting_type = 'general' OR is_team_member(m.team_id) OR is_admin())
    )
  );


-- ============================================================================
-- SECTION F — NOTIFICATIONS
-- ============================================================================

-- ─── F1. Notifications ─────────────────────────────────────────────────────

CREATE TABLE public.notifications (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category    text NOT NULL DEFAULT 'system'
              CHECK (category IN ('tasks', 'learning', 'community', 'system')),
  title       text NOT NULL,
  body        text NOT NULL,
  link        text,                -- internal link e.g. /tasks/task-1
  read        boolean NOT NULL DEFAULT false,
  read_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, read) WHERE (read = false);
CREATE INDEX idx_notifications_created ON public.notifications(created_at DESC);

-- Enable Realtime for live notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select_own"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "notifications_update_own"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- System / service_role inserts are allowed
CREATE POLICY "notifications_service_insert"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());


-- ─── F2. Notification Settings (per-user preferences) ────────────────────────

CREATE TABLE public.notification_settings (
  user_id         uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  tasks_enabled   boolean NOT NULL DEFAULT true,
  learning_enabled boolean NOT NULL DEFAULT true,
  community_enabled boolean NOT NULL DEFAULT true,
  system_enabled  boolean NOT NULL DEFAULT true,
  email_enabled   boolean NOT NULL DEFAULT true,
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notif_settings_select_own"
  ON public.notification_settings FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "notif_settings_upsert_own"
  ON public.notification_settings FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "notif_settings_update_own"
  ON public.notification_settings FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());


-- ============================================================================
-- SECTION G — GAMIFICATION & ECONOMY (Phase 5)
-- ============================================================================

-- ─── G1. Coins Ledger ───────────────────────────────────────────────────────

CREATE TABLE public.coins_ledger (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount      integer NOT NULL,   -- positive = earned, negative = spent
  source_type text NOT NULL
              CHECK (source_type IN (
                'task_completed', 'lesson_completed', 'certificate_earned',
                'assessment_passed', 'meeting_attended', 'community_post',
                'challenge_completed', 'achievement_unlocked',
                'marketplace_purchase', 'manual_admin'
              )),
  source_id   uuid,              -- FK to the source record (task, course, etc.)
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_coins_ledger_user_id ON public.coins_ledger(user_id);
CREATE INDEX idx_coins_ledger_source ON public.coins_ledger(source_type, source_id);

ALTER TABLE public.coins_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "coins_ledger_select_own_or_admin"
  ON public.coins_ledger FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

-- Only the system (service_role or admin-triggered function) should insert
CREATE POLICY "coins_ledger_admin_insert"
  ON public.coins_ledger FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());


-- ─── G1b. XP Ledger ──────────────────────────────────────────────────────────

CREATE TABLE public.xp_ledger (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount      integer NOT NULL,   -- positive = earned, negative = lost/deducted
  source_type text NOT NULL
              CHECK (source_type IN (
                'task_completed', 'lesson_completed', 'certificate_earned',
                'assessment_passed', 'meeting_attended', 'community_post',
                'challenge_completed', 'achievement_unlocked',
                'manual_admin'
              )),
  source_id   uuid,              -- FK to the source record (task, course, etc.)
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_xp_ledger_user_id ON public.xp_ledger(user_id);
CREATE INDEX idx_xp_ledger_source ON public.xp_ledger(source_type, source_id);

ALTER TABLE public.xp_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "xp_ledger_select_own_or_admin"
  ON public.xp_ledger FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "xp_ledger_admin_insert"
  ON public.xp_ledger FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());


-- ─── G2. Seasons ────────────────────────────────────────────────────────────

CREATE TABLE public.seasons (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            text NOT NULL,
  goal_coins      bigint NOT NULL DEFAULT 1000000,
  collected_coins bigint NOT NULL DEFAULT 0,
  starts_at       timestamptz NOT NULL,
  ends_at         timestamptz NOT NULL,
  active          boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "seasons_select_all"
  ON public.seasons FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "seasons_admin_manage"
  ON public.seasons FOR ALL
  TO authenticated
  USING (is_admin());


-- ============================================================================
-- SECTION H — MARKETPLACE (Phase 5)
-- ============================================================================

-- ─── H1. Marketplace Items ───────────────────────────────────────────────────

CREATE TABLE public.marketplace_items (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           text NOT NULL,
  description     text NOT NULL DEFAULT '',
  item_type       text NOT NULL DEFAULT 'resource'
                  CHECK (item_type IN ('course', 'path', 'resource', 'premium')),
  price_coins     integer NOT NULL DEFAULT 0 CHECK (price_coins >= 0),
  image_url       text,
  course_id       uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  stock           integer NOT NULL DEFAULT -1,  -- -1 = unlimited
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz
);

CREATE INDEX idx_marketplace_type ON public.marketplace_items(item_type);

ALTER TABLE public.marketplace_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "marketplace_select_all"
  ON public.marketplace_items FOR SELECT
  TO authenticated
  USING (true AND deleted_at IS NULL);

CREATE POLICY "marketplace_admin_manage"
  ON public.marketplace_items FOR ALL
  TO authenticated
  USING (is_admin());


-- ─── H2. Purchases ──────────────────────────────────────────────────────────

CREATE TABLE public.purchases (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_id     uuid NOT NULL REFERENCES public.marketplace_items(id) ON DELETE CASCADE,
  coins_spent integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_id)  -- can't buy the same item twice
);

ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "purchases_select_own"
  ON public.purchases FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "purchases_insert_own"
  ON public.purchases FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());


-- ============================================================================
-- SECTION I — KNOWLEDGE HUB (Phase 6)
-- ============================================================================

-- ─── I1. Knowledge Articles ─────────────────────────────────────────────────

CREATE TABLE public.knowledge_articles (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           text NOT NULL,
  excerpt         text NOT NULL DEFAULT '',
  category        text NOT NULL
                  CHECK (category IN ('politics', 'economics', 'leadership', 'marketing', 'self', 'english')),
  article_type    text NOT NULL DEFAULT 'article'
                  CHECK (article_type IN ('article', 'guide', 'doc', 'resource')),
  body            text NOT NULL DEFAULT '',
  author_id       uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz
);

CREATE INDEX idx_knowledge_category ON public.knowledge_articles(category);
CREATE INDEX idx_knowledge_type ON public.knowledge_articles(article_type);

ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "knowledge_select_all"
  ON public.knowledge_articles FOR SELECT
  TO authenticated
  USING (true AND deleted_at IS NULL);

CREATE POLICY "knowledge_admin_manage"
  ON public.knowledge_articles FOR ALL
  TO authenticated
  USING (is_admin());


-- ============================================================================
-- SECTION J — HELP CENTER (Phase 6)
-- ============================================================================

-- ─── J1. FAQ ────────────────────────────────────────────────────────────────

CREATE TABLE public.faqs (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  question    text NOT NULL,
  answer      text NOT NULL,
  order_index integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "faqs_select_all"
  ON public.faqs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "faqs_admin_manage"
  ON public.faqs FOR ALL
  TO authenticated
  USING (is_admin());


-- ─── J2. Support Tickets ───────────────────────────────────────────────────

CREATE TABLE public.support_tickets (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ticket_type text NOT NULL DEFAULT 'support'
              CHECK (ticket_type IN ('support', 'bug', 'suggestion')),
  subject     text NOT NULL,
  message     text NOT NULL,
  status      text NOT NULL DEFAULT 'open'
              CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  admin_reply text NOT NULL DEFAULT '',
  resolved_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_support_tickets_user ON public.support_tickets(user_id);
CREATE INDEX idx_support_tickets_status ON public.support_tickets(status);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tickets_select_own_or_admin"
  ON public.support_tickets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "tickets_insert_own"
  ON public.support_tickets FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "tickets_update_own_or_admin"
  ON public.support_tickets FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR is_admin());


-- ============================================================================
-- SECTION K — AUTO-UPDATED TIMESTAMPS
-- ============================================================================

/**
 * Automatic `updated_at` trigger. Attach to any table that has an `updated_at`
 * timestamptz column — it will be set to `now()` on every row mutation.
 */
CREATE OR REPLACE FUNCTION update_updated_at_column()
  RETURNS trigger
  LANGUAGE plpgsql
  AS $$
  BEGIN
    NEW.updated_at = now();
    RETURN NEW;
  END;
  $$;

-- Apply the trigger to all tables with an updated_at column
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public'
      AND column_name = 'updated_at'
      AND table_name NOT IN (SELECT table_name FROM information_schema.columns WHERE column_name = 'trigger_exists')
  LOOP
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()',
      tbl
    );
  END LOOP;
END;
$$;


-- ============================================================================
-- SECTION L — USEFUL DATABASE FUNCTIONS
-- ============================================================================

/**
 * Award coins to a user and update their balance atomically.
 * Returns the new balance.
 *
 * Usage: SELECT award_coins('user-uuid', 150, 'task_completed', 'task-uuid', 'Completed: ...');
 */
CREATE OR REPLACE FUNCTION award_coins(
  p_user_id uuid,
  p_amount integer,
  p_source_type text,
  p_source_id uuid DEFAULT null,
  p_note text DEFAULT null
) RETURNS integer
  LANGUAGE plpgsql SECURITY DEFINER
  AS $$
DECLARE
  v_new_balance integer;
BEGIN
  -- Insert ledger entry
  INSERT INTO public.coins_ledger (user_id, amount, source_type, source_id, note)
  VALUES (p_user_id, p_amount, p_source_type, p_source_id, p_note);

  -- Update balance
  UPDATE public.profiles
  SET coins_balance = GREATEST(0, coins_balance + p_amount)
  WHERE id = p_user_id
  RETURNING coins_balance INTO v_new_balance;

  -- Update active season collected coins if positive
  IF p_amount > 0 THEN
    UPDATE public.seasons
    SET collected_coins = collected_coins + p_amount
    WHERE active = true
      AND ends_at > now();
  END IF;

  RETURN v_new_balance;
END;
$$;


/**
 * Award XP to a user and update their balance atomically.
 * Returns the new XP balance.
 *
 * Usage: SELECT award_xp('user-uuid', 150, 'task_completed', 'task-uuid', 'Completed: ...');
 */
CREATE OR REPLACE FUNCTION award_xp(
  p_user_id uuid,
  p_amount integer,
  p_source_type text,
  p_source_id uuid DEFAULT null,
  p_note text DEFAULT null
) RETURNS integer
  LANGUAGE plpgsql SECURITY DEFINER
  AS $$
DECLARE
  v_new_xp integer;
BEGIN
  -- Insert ledger entry
  INSERT INTO public.xp_ledger (user_id, amount, source_type, source_id, note)
  VALUES (p_user_id, p_amount, p_source_type, p_source_id, p_note);

  -- Update profiles
  UPDATE public.profiles
  SET xp = GREATEST(0, xp + p_amount)
  WHERE id = p_user_id
  RETURNING xp INTO v_new_xp;

  RETURN v_new_xp;
END;
$$;


/**
 * Calculate reliability score for a user based on their task history.
 * Formula: (tasks accepted on time / total tasks completed) * 100
 *
 * This is meant to be called periodically (e.g., daily cron) rather than
 * on every task completion, to avoid performance issues.
 */
CREATE OR REPLACE FUNCTION calculate_reliability(p_user_id uuid)
RETURNS integer
  LANGUAGE sql STABLE
  AS $$
  SELECT
    CASE
      WHEN COUNT(*) = 0 THEN 0
      ELSE ROUND(
        (COUNT(*) FILTER (WHERE status = 'accepted' AND completed_at <= due_date)::numeric
         / NULLIF(COUNT(*) FILTER (WHERE status = 'accepted'), 0)) * 100
      )::integer
    END
  FROM public.tasks
  WHERE assignee_id = p_user_id AND status = 'accepted';
  $$;


-- ─── L1. OTP Codes (Two-Factor Authentication) ──────────────────────────────

CREATE TABLE public.otp_codes (
  id           uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  email        text NOT NULL,
  code         text NOT NULL,
  expires_at   timestamptz NOT NULL,
  attempts     integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  resend_count integer NOT NULL DEFAULT 0,
  last_sent_at timestamptz NOT NULL DEFAULT now()
);

-- Index for quick lookups
CREATE INDEX idx_otp_codes_email ON public.otp_codes(email);

-- Enable RLS
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "otp_codes_system_access"
  ON public.otp_codes FOR ALL
  TO authenticated, anon
  USING (true)
  WITH CHECK (true);


-- ============================================================================
-- DONE
-- ============================================================================
-- To apply: run this file in the Supabase SQL editor or via `supabase db push`.
-- Then run `seed.sql` to populate initial data.
-- ============================================================================

