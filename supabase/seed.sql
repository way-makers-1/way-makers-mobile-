-- ============================================================================
-- Way Makers 1.0 — Seed Data
-- ============================================================================
-- Mirrors the mock dataset in src/lib/data/mock-data.ts.
-- Run AFTER schema.sql.
--
-- NOTE: This file uses fixed UUIDs that match the mock data so that the
-- frontend mock layer and the real database produce identical results.
-- ============================================================================


-- ─── Teams ──────────────────────────────────────────────────────────────────

INSERT INTO public.teams (id, name, code, description, mission, lead_id, created_at) VALUES\n  ('team-administration', 'Administration', 'ADMIN', 'Official department for Administration.', 'To excel in Administration operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-human-resources', 'Human Resources', 'HR', 'Official department for Human Resources.', 'To excel in Human Resources operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-public-relations', 'Public Relations', 'PR', 'Official department for Public Relations.', 'To excel in Public Relations operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-marketing', 'Marketing', 'MKTG', 'Official department for Marketing.', 'To excel in Marketing operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-social-media', 'Social Media', 'SOCIAL', 'Official department for Social Media.', 'To excel in Social Media operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-content-writing', 'Content Writing', 'CONT', 'Official department for Content Writing.', 'To excel in Content Writing operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-copywriting', 'Copywriting', 'COPY', 'Official department for Copywriting.', 'To excel in Copywriting operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-research', 'Research', 'RSCH', 'Official department for Research.', 'To excel in Research operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-translation', 'Translation', 'TRNS', 'Official department for Translation.', 'To excel in Translation operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-graphic-design', 'Graphic Design', 'DSGN', 'Official department for Graphic Design.', 'To excel in Graphic Design operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-ui-ux-design', 'UI UX Design', 'UIUX', 'Official department for UI UX Design.', 'To excel in UI UX Design operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-video-editing', 'Video Editing', 'EDIT', 'Official department for Video Editing.', 'To excel in Video Editing operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-motion-graphics', 'Motion Graphics', 'MOTN', 'Official department for Motion Graphics.', 'To excel in Motion Graphics operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-voice-over', 'Voice Over', 'VOIC', 'Official department for Voice Over.', 'To excel in Voice Over operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-audio-engineering', 'Audio Engineering', 'AUD', 'Official department for Audio Engineering.', 'To excel in Audio Engineering operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-photography', 'Photography', 'PHOT', 'Official department for Photography.', 'To excel in Photography operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-project-management', 'Project Management', 'PM', 'Official department for Project Management.', 'To excel in Project Management operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-business-development', 'Business Development', 'BIZ', 'Official department for Business Development.', 'To excel in Business Development operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-quality-assurance', 'Quality Assurance', 'QA', 'Official department for Quality Assurance.', 'To excel in Quality Assurance operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-finance', 'Finance', 'FIN', 'Official department for Finance.', 'To excel in Finance operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-data-analysis', 'Data Analysis', 'DATA', 'Official department for Data Analysis.', 'To excel in Data Analysis operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-programming', 'Programming', 'DEV', 'Official department for Programming.', 'To excel in Programming operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-ai-automation', 'AI Automation', 'AI', 'Official department for AI Automation.', 'To excel in AI Automation operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-training', 'Training', 'TRNG', 'Official department for Training.', 'To excel in Training operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-customer-success', 'Customer Success', 'CS', 'Official department for Customer Success.', 'To excel in Customer Success operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-legal-affairs', 'Legal Affairs', 'LEGAL', 'Official department for Legal Affairs.', 'To excel in Legal Affairs operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-innovation', 'Innovation', 'INNO', 'Official department for Innovation.', 'To excel in Innovation operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-knowledge-management', 'Knowledge Management', 'KM', 'Official department for Knowledge Management.', 'To excel in Knowledge Management operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-technical-support', 'Technical Support', 'TECH', 'Official department for Technical Support.', 'To excel in Technical Support operations and support platform growth.', 'user-ahmed', NOW()),\n  ('team-community-operations', 'Community Operations', 'COMM', 'Official department for Community Operations.', 'To excel in Community Operations operations and support platform growth.', 'user-ahmed', NOW())\nON CONFLICT (id) DO NOTHING;


-- ─── Profiles ───────────────────────────────────────────────────────────────
-- NOTE: In production, profiles are auto-created by the handle_new_user()
-- trigger when users sign up via Supabase Auth. These inserts are for the
-- seed data / development environment only. The auth.users rows must exist
-- first (use the Supabase Auth API to create them, or use supabase seed).

-- We use a trick: insert into profiles directly. In a real dev setup you
-- would first create users via Auth then let the trigger create profiles.
-- For seed-only convenience we bypass the trigger.

-- To make this work in Supabase, ensure these user IDs exist in auth.users
-- or temporarily disable the FK constraint during seeding.

-- Create temporary auth user stubs if they don't exist
-- (In Supabase dashboard: Authentication → Users → Add user for each)

-- The IDs below must match what you create in auth.users:

INSERT INTO public.profiles (id, email, full_name, bio, role, team_id, coins_balance, reliability_score, joined_at) VALUES
  ('user-ahmed', 'ahmedibrahimnmr@gmail.com',
   'Ahmed Ibrahim',
   'Platform Owner and General Manager',
   'owner', NULL, 100000, 100, '2025-01-01T00:00:00Z'),
  ('user-albrai', '4z5sv.3x@gmail.com',
   'Ahmad Albrai',
   'Scriptwriting Team Member',
   'member', 'team-scriptwriting', 1500, 98, '2025-04-23T00:00:00Z')
ON CONFLICT (id) DO NOTHING;


-- ─── Achievements (catalog) ─────────────────────────────────────────────────

INSERT INTO public.achievements (id, code, title, description, icon, bonus_coins) VALUES
  ('ach-first-task', 'first_task',
   'First Task',
   'You completed your first task',
   'TARGET', 100),
  ('ach-streak-7', 'streak_7',
   '7-Day Streak',
   'Stayed active 7 days in a row',
   'STREAK', 75),
  ('ach-first-course', 'first_course',
   'First Course',
   'Finished your first learning course',
   'COURSE', 150),
  ('ach-first-meeting', 'first_meeting',
   'First Meeting',
   'Attended your first meeting',
   'MEET', 30),
  ('ach-community-10', 'community_10',
   'Active Community Member',
   'Contributed 10 posts to the community',
   'COMM', 50)
ON CONFLICT (id) DO NOTHING;


-- ─── User Achievements (unlocked) ───────────────────────────────────────────

INSERT INTO public.user_achievements (user_id, achievement_id, unlocked_at) VALUES
  ('user-albrai', 'ach-first-task', '2025-06-02T00:00:00Z'),
  ('user-ahmed', 'ach-first-course', '2025-05-20T00:00:00Z'),
  ('user-ahmed', 'ach-streak-7', '2025-06-01T00:00:00Z')
ON CONFLICT (user_id, achievement_id) DO NOTHING;


-- ─── Workspaces ─────────────────────────────────────────────────────────────

INSERT INTO public.workspaces (id, team_id, name, description) VALUES
  ('ws-leadership', 'team-pioneers', 'Leadership', 'Leadership and development tasks'),
  ('ws-marketing', 'team-pioneers', 'Marketing', 'Digital marketing tasks'),
  ('ws-planning', 'team-pioneers', 'Planning', 'Strategic planning tasks'),
  ('ws-events', 'team-pioneers', 'Events', 'Event and workshop coordination')
ON CONFLICT (id) DO NOTHING;


-- ─── Tasks ──────────────────────────────────────────────────────────────────

INSERT INTO public.tasks (id, title, description, status, priority, assignee_id, creator_id, team_id, workspace_id, due_date, completed_at, coins_reward, created_at, updated_at) VALUES
  ('task-1',
   'Prepare a presentation on leadership',
   'Prepare a 10-slide presentation on effective leadership principles, due before the next team meeting.',
   'in_progress', 'high',
   'user-albrai', 'user-ahmed', 'team-pioneers', 'ws-leadership',
   '2025-06-24T00:00:00Z', NULL, 150,
   '2025-06-17T00:00:00Z', '2025-06-20T00:00:00Z'),
  ('task-2',
   'Write an article on digital marketing',
   'Write a 600-word article explaining the basics of digital marketing for beginners.',
   'assigned', 'medium',
   'user-albrai', 'user-ahmed', 'team-pioneers', 'ws-marketing',
   '2025-06-27T00:00:00Z', NULL, 100,
   '2025-06-21T00:00:00Z', '2025-06-21T00:00:00Z'),
  ('task-3',
   'Review the team plan for next quarter',
   'Review the draft team plan and suggest improvements.',
   'accepted', 'high',
   'user-albrai', 'user-ahmed', 'team-pioneers', 'ws-planning',
   '2025-06-19T00:00:00Z', '2025-06-20T00:00:00Z', 120,
   '2025-06-12T00:00:00Z', '2025-06-20T00:00:00Z'),
  ('task-4',
   'Organize a self-development workshop',
   'Coordinate with speakers and prepare the venue for the monthly self-development workshop.',
   'submitted', 'medium',
   'user-albrai', 'user-ahmed', 'team-pioneers', 'ws-events',
   '2025-06-23T00:00:00Z', NULL, 90,
   '2025-06-15T00:00:00Z', '2025-06-21T00:00:00Z')
ON CONFLICT (id) DO NOTHING;


-- ─── Courses ─────────────────────────────────────────────────────────────────

INSERT INTO public.courses (id, title, description, category, difficulty, duration_minutes, lessons_count, is_english, created_at) VALUES
  ('course-leadership-101',
   'Leadership Fundamentals',
   'Learn the core principles of effective leadership and how to apply them practically.',
   'leadership', 'beginner', 180, 8, false, '2025-05-13T00:00:00Z'),
  ('course-marketing',
   'Modern Marketing',
   'A comprehensive course on digital marketing strategies and brand building.',
   'marketing', 'intermediate', 240, 10, false, '2025-05-23T00:00:00Z'),
  ('course-economics',
   'Economics for Everyone',
   'Understand how the economy works without jargon.',
   'economics', 'beginner', 150, 6, false, '2025-06-02T00:00:00Z'),
  ('course-english-a1',
   'English for Beginners (A1)',
   'Start your English journey from zero.',
   'english', 'beginner', 300, 12, true, '2025-06-07T00:00:00Z')
ON CONFLICT (id) DO NOTHING;


-- ─── Seasons ─────────────────────────────────────────────────────────────────

INSERT INTO public.seasons (id, name, goal_coins, collected_coins, starts_at, ends_at, active) VALUES
  ('season-1',
   'Launch Season',
   1000000, 643200,
   '2025-05-08T00:00:00Z', '2025-09-05T00:00:00Z', true)
ON CONFLICT (id) DO NOTHING;


-- ─── Marketplace Items ──────────────────────────────────────────────────────

INSERT INTO public.marketplace_items (id, title, description, item_type, price_coins) VALUES
  ('item-1',
   'Advanced Leadership Course',
   'Unlock the advanced leadership course not available for free.',
   'course', 500),
  ('item-2',
   'Premium Team Badge',
   'A visual badge for your team on your profile.',
   'premium', 250),
  ('item-3',
   'Study Resources Bundle',
   'A curated bundle of study resources on leadership and economics.',
   'resource', 300)
ON CONFLICT (id) DO NOTHING;


-- ─── Knowledge Articles ─────────────────────────────────────────────────────

INSERT INTO public.knowledge_articles (id, title, excerpt, category, article_type, body, created_at) VALUES
  ('art-1',
   'What is Transformational Leadership?',
   'A look at the leadership style that transforms people and organizations.',
   'leadership', 'article',
   'Transformational leadership is a style focused on inspiring followers and motivating them to reach their highest potential...',
   '2025-05-28T00:00:00Z'),
  ('art-2',
   'The Basics of Economic Inflation',
   'Understand inflation simply and how it affects your daily life.',
   'economics', 'guide',
   'Inflation is the general and sustained rise in the prices of goods and services over time...',
   '2025-06-04T00:00:00Z'),
  ('art-3',
   'How to Build Your Personal Brand',
   'Practical steps to build a standout professional presence.',
   'marketing', 'article',
   'A personal brand is how others perceive you professionally...',
   '2025-06-12T00:00:00Z')
ON CONFLICT (id) DO NOTHING;


-- ─── Notifications ───────────────────────────────────────────────────────────

INSERT INTO public.notifications (id, user_id, category, title, body, link, read, created_at) VALUES
  ('notif-1', 'user-albrai', 'tasks',
   'New task assigned to you',
   'Write an article on digital marketing — due in 5 days',
   '/tasks', false, '2025-06-21T00:00:00Z'),
  ('notif-2', 'user-albrai', 'community',
   'New announcement from admin',
   'Monthly community meeting this coming Friday',
   '/community', false, '2025-06-21T00:00:00Z'),
  ('notif-3', 'user-albrai', 'tasks',
   'Your task was accepted',
   'Review the team plan for next quarter — earned 120 coins',
   '/profile', true, '2025-06-20T00:00:00Z'),
  ('notif-4', 'user-albrai', 'learning',
   'Reminder: continue learning',
   'You paused Leadership Fundamentals at lesson 3',
   '/learning', true, '2025-06-19T00:00:00Z')
ON CONFLICT (id) DO NOTHING;


-- ─── Coins Ledger ───────────────────────────────────────────────────────────

INSERT INTO public.coins_ledger (id, user_id, amount, source_type, source_id, note, created_at) VALUES
  ('coin-1', 'user-albrai', 120, 'task_completed', 'task-3', NULL, '2025-06-20T00:00:00Z'),
  ('coin-2', 'user-albrai', 50, 'lesson_completed', 'lesson-x', NULL, '2025-06-16T00:00:00Z'),
  ('coin-3', 'user-albrai', 30, 'meeting_attended', 'meeting-x', NULL, '2025-06-14T00:00:00Z'),
  ('coin-4', 'user-albrai', -200, 'marketplace_purchase', 'item-x', NULL, '2025-06-10T00:00:00Z'),
  ('coin-5', 'user-albrai', 100, 'achievement_unlocked', 'ach-first-task', NULL, '2025-06-02T00:00:00Z')
ON CONFLICT (id) DO NOTHING;


-- ─── FAQ ────────────────────────────────────────────────────────────────────

INSERT INTO public.faqs (id, question, answer, order_index) VALUES
  ('faq-1',
   'How do I sign in?',
   'Use your email and password on the login page, or use a demo account.',
   1),
  ('faq-2',
   'What are Way Makers Coins?',
   'Coins earned from completing tasks, courses, attending meetings, and community participation. Spend them in the marketplace.',
   2),
  ('faq-3',
   'How do I join a team?',
   'Contact the platform admin to add you to a suitable team.',
   3)
ON CONFLICT (id) DO NOTHING;


-- ─── Community Posts ────────────────────────────────────────────────────────

INSERT INTO public.community_posts (id, author_id, body, is_announcement, likes_count, created_at) VALUES
  ('post-1', 'user-ahmed',
   'Have you tried the Pomodoro technique for time management? Share your experience!',
   false, 12, '2025-06-22T08:00:00Z'),
  ('post-2', 'user-ahmed',
   'The Builders team completed the monthly review successfully 🎉',
   false, 8, '2025-06-22T05:00:00Z')
ON CONFLICT (id) DO NOTHING;


-- ─── Events ─────────────────────────────────────────────────────────────────

INSERT INTO public.events (id, title, description, event_date, event_type, created_by) VALUES
  ('event-1',
   'Monthly Community Meeting',
   'Monthly meeting for all Way Makers members',
   '2025-06-27T20:00:00Z', 'community', 'user-ahmed'),
  ('event-2',
   'Leadership Workshop',
   'Interactive workshop on effective leadership fundamentals',
   '2025-06-28T16:00:00Z', 'workshop', 'user-ahmed')
ON CONFLICT (id) DO NOTHING;


-- ─── Meetings ────────────────────────────────────────────────────────────────

INSERT INTO public.meetings (id, title, description, meeting_type, team_id, scheduled_at, created_by) VALUES
  ('meeting-community-1',
   'Monthly Community Meeting',
   'General meeting for all platform members',
   'general', NULL, '2025-06-27T20:00:00Z', 'user-ahmed'),
  ('meeting-team-pioneers',
   'Pioneers Weekly Meeting',
   'Weekly meeting to discuss task progress',
   'team', 'team-pioneers', '2025-06-25T18:00:00Z', 'user-ahmed')
ON CONFLICT (id) DO NOTHING;


-- ─── English Level for demo users ────────────────────────────────────────────

INSERT INTO public.english_levels (user_id, level, placement_test_taken, vocabulary_mastered, grammar_completed, listening_completed, speaking_completed) VALUES
  ('user-albrai', 'A1', true, 120, 8, 5, 3),
  ('user-ahmed', 'B1', true, 450, 20, 15, 10)
ON CONFLICT (user_id) DO NOTHING;


-- ─── Course Progress for demo users ──────────────────────────────────────────

INSERT INTO public.course_progress (user_id, course_id, lessons_completed, completed, last_accessed_at) VALUES
  ('user-albrai', 'course-leadership-101', 3, false, '2025-06-19T00:00:00Z'),
  ('user-ahmed', 'course-leadership-101', 8, true, '2025-05-25T00:00:00Z')
ON CONFLICT (user_id, course_id) DO NOTHING;


-- ─── Notification Settings defaults ─────────────────────────────────────────

INSERT INTO public.notification_settings (user_id) VALUES
  ('user-albrai'), ('user-ahmed'), ('user-ahmed'), ('user-ahmed')
ON CONFLICT (user_id) DO NOTHING;


-- ============================================================================
-- DONE
-- ============================================================================
-- Seed data loaded. The platform now has:
--   - 2 teams
--   - 4 users (member, 2 team leads, admin)
--   - 4 tasks (various statuses)
--   - 4 courses (including 1 English)
--   - 5 coin ledger entries
--   - 4 notifications
--   - 3 achievements (2 unlocked)
--   - 3 marketplace items
--   - 3 knowledge articles
--   - 2 community posts
--   - 2 events
--   - 2 meetings
--   - 3 FAQs
--   - 1 active season
-- ============================================================================
