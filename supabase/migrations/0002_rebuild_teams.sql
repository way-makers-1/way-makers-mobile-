-- ============================================================================
-- Migration: 0002_rebuild_teams.sql
-- Description: Adds new columns to teams for the new Team Spaces architecture,
--              and strictly overwrites any Arabic department names/descriptions
--              with English equivalents to fix the root cause.
-- ============================================================================

-- 1. Add new architectural columns to `teams`
ALTER TABLE public.teams
  ADD COLUMN IF NOT EXISTS code text,
  ADD COLUMN IF NOT EXISTS mission text DEFAULT '',
  ADD COLUMN IF NOT EXISTS objectives text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS quarterly_goals text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS knowledge_base jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS pinned_resources jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS department_files jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS learning_roadmap jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS announcements jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS reports jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS activity_timeline jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS quick_actions jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS health_status text DEFAULT 'healthy',
  ADD COLUMN IF NOT EXISTS workspace_settings jsonb DEFAULT '{}'::jsonb;

-- 2. Clean up Arabic Records by directly overwriting them in the database
-- We use a comprehensive CASE statement based on id and name to catch any existing
-- Arabic teams and overwrite them with their English equivalents.

UPDATE public.teams
SET 
  name = 'Administration',
  description = 'Administrative oversight, general monitoring and strategic platform review.',
  code = 'ADMIN'
WHERE id = 'team-management';

UPDATE public.teams
SET 
  name = 'Human Resources',
  description = 'Resource management, coordination, recruitment and performance organization.',
  code = 'HR'
WHERE id = 'team-hr';

UPDATE public.teams
SET 
  name = 'Public Relations',
  description = 'Organizing public relations, partnerships and external communications.',
  code = 'PR'
WHERE id = 'team-public-relations';

UPDATE public.teams
SET 
  name = 'Marketing & Social Media',
  description = 'Advertising campaigns and content management on social media networks.',
  code = 'MKTG'
WHERE id = 'team-marketing';

UPDATE public.teams
SET 
  name = 'Scriptwriting & Content Writing',
  description = 'Drafting script texts, scenario preparation and language proofreading.',
  code = 'SCRP'
WHERE id = 'team-scriptwriting';

UPDATE public.teams
SET 
  name = 'Research & Translation',
  description = 'Researching, content preparation, and professional translation.',
  code = 'RSCH'
WHERE id = 'team-research-translation';

UPDATE public.teams
SET 
  name = 'Graphic Design',
  description = 'Visual identities, banners, and user interface designs.',
  code = 'DSGN'
WHERE id = 'team-graphic-design';

UPDATE public.teams
SET 
  name = 'Video Editing',
  description = 'Video editing, visual effects, and exporting final visual materials.',
  code = 'EDIT'
WHERE id = 'team-video-editing';

UPDATE public.teams
SET 
  name = 'Voice Over',
  description = 'Creative audio recording for various written scripts.',
  code = 'VOIC'
WHERE id = 'team-voice-over';

UPDATE public.teams
SET 
  name = 'Audio Engineering',
  description = 'Audio processing, mixing, mastering, and noise cleanup.',
  code = 'AUD'
WHERE id = 'team-audio-engineering';


