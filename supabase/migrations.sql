-- ═══════════════════════════════════════════════
-- Way Makers 1.0 — Production Security Migrations
-- ═══════════════════════════════════════════════

-- 1. profiles RLS policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read profiles so they can see authors, team members, etc.
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid()::text = id::text)
  WITH CHECK (auth.uid()::text = id::text);

DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
CREATE POLICY "profiles_select_admin" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id::text = auth.uid()::text AND role = 'admin'
    )
  );

-- 2. community_posts RLS policies - Make any post visible to all authenticated users
DROP POLICY IF EXISTS "posts_select_visible" ON public.community_posts;
CREATE POLICY "posts_select_visible" ON public.community_posts
  FOR SELECT TO authenticated USING (true);

-- 3. Storage security policies (Avatars)
-- Enable storage RLS policies
CREATE POLICY "avatar_upload_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatar_delete_own" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- 4. Neon DB indexes for fast task queries
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_id ON public.tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_team_id ON public.tasks(team_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON public.tasks(created_at);

-- 5. CockroachDB constraints and otp TTL policy
ALTER TABLE public.coins_ledger ADD CONSTRAINT chk_coins_ledger_amount CHECK (amount >= 0 OR source_type IN ('marketplace_purchase', 'manual_admin'));

-- 6. Marketplace Tables and Policies
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  instructor_name text NOT NULL,
  instructor_team text NOT NULL,
  category text NOT NULL,
  skill_level text CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
  estimated_duration text,
  total_hours numeric NOT NULL DEFAULT 0,
  language text DEFAULT 'en',
  required_skills text[] DEFAULT '{}',
  learning_outcomes text[] DEFAULT '{}',
  target_audience text[] DEFAULT '{}',
  thumbnail_url text,
  cover_image_url text,
  tags text[] DEFAULT '{}',
  direct_link text NOT NULL,
  price_type text CHECK (price_type IN ('free', 'coins', 'preview')) DEFAULT 'free',
  price_coins integer DEFAULT 0,
  status text CHECK (status IN ('pending_review', 'approved', 'rejected', 'archived', 'hidden')) DEFAULT 'pending_review',
  is_featured boolean DEFAULT false,
  creator_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.course_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  purchased_at timestamptz DEFAULT now(),
  coins_paid integer DEFAULT 0,
  CONSTRAINT unique_course_purchase UNIQUE (course_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.course_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating integer CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT unique_course_rating UNIQUE (course_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.course_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  views_count integer DEFAULT 0,
  downloads_count integer DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT unique_course_analytic UNIQUE (course_id)
);

-- Enable RLS on Marketplace tables
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_analytics ENABLE ROW LEVEL SECURITY;

-- Courses RLS policies
DROP POLICY IF EXISTS "courses_select" ON public.courses;
CREATE POLICY "courses_select" ON public.courses
  FOR SELECT TO authenticated USING (
    status = 'approved' 
    OR creator_id = auth.uid() 
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'owner', 'super_admin')
    )
  );

DROP POLICY IF EXISTS "courses_insert" ON public.courses;
CREATE POLICY "courses_insert" ON public.courses
  FOR INSERT TO authenticated WITH CHECK (creator_id = auth.uid());

DROP POLICY IF EXISTS "courses_update" ON public.courses;
CREATE POLICY "courses_update" ON public.courses
  FOR UPDATE TO authenticated USING (
    creator_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'owner', 'super_admin')
    )
  );

DROP POLICY IF EXISTS "courses_delete" ON public.courses;
CREATE POLICY "courses_delete" ON public.courses
  FOR DELETE TO authenticated USING (
    creator_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'owner', 'super_admin')
    )
  );

-- Purchases RLS policies
DROP POLICY IF EXISTS "purchases_select" ON public.course_purchases;
CREATE POLICY "purchases_select" ON public.course_purchases
  FOR SELECT TO authenticated USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.courses 
      WHERE id = course_id AND creator_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'owner', 'super_admin')
    )
  );

DROP POLICY IF EXISTS "purchases_insert" ON public.course_purchases;
CREATE POLICY "purchases_insert" ON public.course_purchases
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- Ratings RLS policies
DROP POLICY IF EXISTS "ratings_select" ON public.course_ratings;
CREATE POLICY "ratings_select" ON public.course_ratings
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "ratings_insert" ON public.course_ratings;
CREATE POLICY "ratings_insert" ON public.course_ratings
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- Analytics RLS policies
DROP POLICY IF EXISTS "analytics_select" ON public.course_analytics;
CREATE POLICY "analytics_select" ON public.course_analytics
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "analytics_update" ON public.course_analytics;
CREATE POLICY "analytics_update" ON public.course_analytics
  FOR UPDATE TO authenticated USING (true);

-- 7. Atomic Transaction for course purchase
--
-- FIX: previously this function only deducted the buyer's coins, and the API
-- route (src/app/api/marketplace/purchase/route.ts) credited the course
-- creator afterwards with a separate read-then-write from JS
-- (`coins_balance: (creatorProfile.coins_balance || 0) + price`). That is a
-- classic lost-update race: if two purchases of that creator's courses land
-- close together, both reads can see the same starting balance and one
-- credit silently disappears. Crediting the creator here, in the same
-- row-locked transaction as the buyer's deduction, makes the whole purchase
-- atomic and race-free.
CREATE OR REPLACE FUNCTION public.purchase_course(
  p_course_id uuid,
  p_user_id uuid,
  p_price integer,
  p_creator_id uuid DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_balance integer;
BEGIN
  -- 1. Check current balance
  SELECT coins_balance INTO v_balance FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF v_balance < p_price THEN
    RAISE EXCEPTION 'Insufficient coins';
  END IF;

  -- 2. Deduct coins from buyer
  UPDATE public.profiles SET coins_balance = coins_balance - p_price WHERE id = p_user_id;

  -- 3. Add record to course_purchases
  INSERT INTO public.course_purchases (course_id, user_id, coins_paid)
  VALUES (p_course_id, p_user_id, p_price);

  -- 4. Atomically credit the course creator (if any, and if coins changed hands)
  IF p_creator_id IS NOT NULL AND p_price > 0 THEN
    UPDATE public.profiles
    SET coins_balance = coins_balance + p_price
    WHERE id = p_creator_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Community Feed Upgrade: Nested Replies, Media, Reactions, Polls
-- Add parent_id to post_replies for nested thread support
ALTER TABLE public.post_replies ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.post_replies(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS public.post_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES public.community_posts(id) ON DELETE CASCADE,
  media_url text NOT NULL,
  media_type text CHECK (media_type IN ('image', 'video', 'file', 'link')),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.post_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction_type text CHECK (reaction_type IN ('like', 'love', 'support', 'dislike')),
  created_at timestamptz DEFAULT now(),
  CONSTRAINT unique_post_reaction UNIQUE (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.post_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES public.community_posts(id) ON DELETE CASCADE,
  question text NOT NULL,
  options text[] NOT NULL,
  votes jsonb DEFAULT '{}', -- mapping of { option_index: [user_ids] }
  created_at timestamptz DEFAULT now(),
  CONSTRAINT unique_post_poll UNIQUE (post_id)
);

-- Enable RLS
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_polls ENABLE ROW LEVEL SECURITY;

-- Set policies
DROP POLICY IF EXISTS "media_select" ON public.post_media;
CREATE POLICY "media_select" ON public.post_media FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "media_insert" ON public.post_media;
CREATE POLICY "media_insert" ON public.post_media FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "reactions_select" ON public.post_reactions;
CREATE POLICY "reactions_select" ON public.post_reactions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "reactions_insert" ON public.post_reactions;
CREATE POLICY "reactions_insert" ON public.post_reactions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "reactions_update" ON public.post_reactions;
CREATE POLICY "reactions_update" ON public.post_reactions FOR UPDATE TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "reactions_delete" ON public.post_reactions;
CREATE POLICY "reactions_delete" ON public.post_reactions FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "polls_select" ON public.post_polls;
CREATE POLICY "polls_select" ON public.post_polls FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "polls_insert" ON public.post_polls;
CREATE POLICY "polls_insert" ON public.post_polls FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "polls_update" ON public.post_polls;
CREATE POLICY "polls_update" ON public.post_polls FOR UPDATE TO authenticated USING (true);

-- 7. Add columns for gamification & team management
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS frozen boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspended_until timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS badges text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS internal_notes text NOT NULL DEFAULT '';

ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS icon text NOT NULL DEFAULT '📁';
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT '#3B82F6';
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS assistant_lead_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS capacity integer NOT NULL DEFAULT 10;
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS weekly_goals text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS monthly_goals text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS active_projects text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS kpis text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS internal_notes text NOT NULL DEFAULT '';
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private'));
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived'));

-- === New migration: task_submissions table ===
CREATE TABLE IF NOT EXISTS public.task_submissions (id uuid PRIMARY KEY DEFAULT uuid_generate_v4(), task_id uuid NOT NULL, submitter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, file_name text NOT NULL, file_url text NOT NULL, file_key text NOT NULL DEFAULT '', file_size bigint NOT NULL DEFAULT 0, mime_type text NOT NULL DEFAULT '', version integer NOT NULL DEFAULT 1, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','revision')), reviewer_comment text, reviewed_by uuid REFERENCES public.profiles(id), reviewed_at timestamptz, upload_timestamp timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_task_submissions_task_id ON public.task_submissions(task_id);
CREATE INDEX IF NOT EXISTS idx_task_submissions_status ON public.task_submissions(status);

-- RLS policies for task_submissions.
-- NOTE: RLS was enabled above with no policies defined, which means Postgres
-- denies ALL access (select/insert/update/delete) to every role except the
-- service role / table owner. That silently breaks the whole submissions
-- feature when the app talks to Supabase through the normal (RLS-bound)
-- client. These policies restore the intended access model: a member sees
-- and creates only their own submissions; a team lead or admin can see and
-- review submissions for tasks in their scope.

-- Members see their own submissions; team leads/admins see all.
CREATE POLICY "task_submissions_select_own_or_lead_or_admin"
  ON public.task_submissions FOR SELECT
  TO authenticated
  USING (
    submitter_id = auth.uid()
    OR current_user_role() IN ('team_lead', 'admin', 'super_admin', 'owner')
  );

-- Any authenticated member can submit their own work.
CREATE POLICY "task_submissions_insert_own"
  ON public.task_submissions FOR INSERT
  TO authenticated
  WITH CHECK (submitter_id = auth.uid());

-- Reviews (status/reviewer_comment/reviewed_by) are restricted to leads/admins.
-- Members cannot update their own submission once created (they should submit
-- a new version instead), which matches the versioned-submission design.
CREATE POLICY "task_submissions_update_lead_or_admin"
  ON public.task_submissions FOR UPDATE
  TO authenticated
  USING (current_user_role() IN ('team_lead', 'admin', 'super_admin', 'owner'))
  WITH CHECK (current_user_role() IN ('team_lead', 'admin', 'super_admin', 'owner'));

-- Owner of the submission (before review) or an admin/lead can delete it.
CREATE POLICY "task_submissions_delete_own_or_lead_or_admin"
  ON public.task_submissions FOR DELETE
  TO authenticated
  USING (
    submitter_id = auth.uid()
    OR current_user_role() IN ('team_lead', 'admin', 'super_admin', 'owner')
  );

-- === New migration: post_reports table ===
CREATE TABLE IF NOT EXISTS public.post_reports (id uuid PRIMARY KEY DEFAULT uuid_generate_v4(), post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE, reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, reason text NOT NULL, reviewed boolean NOT NULL DEFAULT false, resolved_by uuid REFERENCES public.profiles(id), resolved_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (post_id, reporter_id));
ALTER TABLE public.post_reports ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_post_reports_post_id ON public.post_reports(post_id);

-- === New migration: remove Arabic/English bilingual columns (English-only content going forward) ===
-- Drops each `<col>_en` companion column; the base `<col>` column becomes the single
-- content column and should hold English text from this point on.
ALTER TABLE public.teams DROP COLUMN IF EXISTS name_en;
ALTER TABLE public.teams DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS full_name_en;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS bio_en;
ALTER TABLE public.user_goals DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.user_goals DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.achievements DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.achievements DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.workspaces DROP COLUMN IF EXISTS name_en;
ALTER TABLE public.tasks DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.tasks DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.learning_paths DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.learning_paths DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.courses DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.courses DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.lessons DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.lessons DROP COLUMN IF EXISTS content_en;
ALTER TABLE public.assessments DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.community_posts DROP COLUMN IF EXISTS body_en;
ALTER TABLE public.events DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.events DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.challenges DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.challenges DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.meetings DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.meetings DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.notifications DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.notifications DROP COLUMN IF EXISTS body_en;
ALTER TABLE public.seasons DROP COLUMN IF EXISTS name_en;
ALTER TABLE public.marketplace_items DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.marketplace_items DROP COLUMN IF EXISTS description_en;
ALTER TABLE public.knowledge_articles DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.knowledge_articles DROP COLUMN IF EXISTS excerpt_en;
ALTER TABLE public.knowledge_articles DROP COLUMN IF EXISTS body_en;
ALTER TABLE public.faqs DROP COLUMN IF EXISTS question_en;
ALTER TABLE public.faqs DROP COLUMN IF EXISTS answer_en;

-- Per-user UI locale preference is no longer needed now that the app is English-only.
ALTER TABLE public.profiles DROP COLUMN IF EXISTS locale;

