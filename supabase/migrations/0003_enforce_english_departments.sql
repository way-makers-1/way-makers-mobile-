-- ============================================================================
-- Migration: 0003_enforce_english_departments.sql
-- Description: Rigorously enforces English-only departments and updates all fields.
-- ============================================================================


INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-administration',
  'Administration',
  'ADMIN',
  'Official department for Administration.',
  'To excel in Administration operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-human-resources',
  'Human Resources',
  'HR',
  'Official department for Human Resources.',
  'To excel in Human Resources operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-public-relations',
  'Public Relations',
  'PR',
  'Official department for Public Relations.',
  'To excel in Public Relations operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-marketing',
  'Marketing',
  'MKTG',
  'Official department for Marketing.',
  'To excel in Marketing operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-social-media',
  'Social Media',
  'SOCIAL',
  'Official department for Social Media.',
  'To excel in Social Media operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-content-writing',
  'Content Writing',
  'CONT',
  'Official department for Content Writing.',
  'To excel in Content Writing operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-copywriting',
  'Copywriting',
  'COPY',
  'Official department for Copywriting.',
  'To excel in Copywriting operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-research',
  'Research',
  'RSCH',
  'Official department for Research.',
  'To excel in Research operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-translation',
  'Translation',
  'TRNS',
  'Official department for Translation.',
  'To excel in Translation operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-graphic-design',
  'Graphic Design',
  'DSGN',
  'Official department for Graphic Design.',
  'To excel in Graphic Design operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-ui-ux-design',
  'UI UX Design',
  'UIUX',
  'Official department for UI UX Design.',
  'To excel in UI UX Design operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-video-editing',
  'Video Editing',
  'EDIT',
  'Official department for Video Editing.',
  'To excel in Video Editing operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-motion-graphics',
  'Motion Graphics',
  'MOTN',
  'Official department for Motion Graphics.',
  'To excel in Motion Graphics operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-voice-over',
  'Voice Over',
  'VOIC',
  'Official department for Voice Over.',
  'To excel in Voice Over operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-audio-engineering',
  'Audio Engineering',
  'AUD',
  'Official department for Audio Engineering.',
  'To excel in Audio Engineering operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-photography',
  'Photography',
  'PHOT',
  'Official department for Photography.',
  'To excel in Photography operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-project-management',
  'Project Management',
  'PM',
  'Official department for Project Management.',
  'To excel in Project Management operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-business-development',
  'Business Development',
  'BIZ',
  'Official department for Business Development.',
  'To excel in Business Development operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-quality-assurance',
  'Quality Assurance',
  'QA',
  'Official department for Quality Assurance.',
  'To excel in Quality Assurance operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-finance',
  'Finance',
  'FIN',
  'Official department for Finance.',
  'To excel in Finance operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-data-analysis',
  'Data Analysis',
  'DATA',
  'Official department for Data Analysis.',
  'To excel in Data Analysis operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-programming',
  'Programming',
  'DEV',
  'Official department for Programming.',
  'To excel in Programming operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-ai-automation',
  'AI Automation',
  'AI',
  'Official department for AI Automation.',
  'To excel in AI Automation operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-training',
  'Training',
  'TRNG',
  'Official department for Training.',
  'To excel in Training operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-customer-success',
  'Customer Success',
  'CS',
  'Official department for Customer Success.',
  'To excel in Customer Success operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-legal-affairs',
  'Legal Affairs',
  'LEGAL',
  'Official department for Legal Affairs.',
  'To excel in Legal Affairs operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-innovation',
  'Innovation',
  'INNO',
  'Official department for Innovation.',
  'To excel in Innovation operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-knowledge-management',
  'Knowledge Management',
  'KM',
  'Official department for Knowledge Management.',
  'To excel in Knowledge Management operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-technical-support',
  'Technical Support',
  'TECH',
  'Official department for Technical Support.',
  'To excel in Technical Support operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;

INSERT INTO public.teams (id, name, code, description, mission, created_at)
VALUES (
  'team-community-operations',
  'Community Operations',
  'COMM',
  'Official department for Community Operations.',
  'To excel in Community Operations operations and support platform growth.',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description,
  mission = EXCLUDED.mission;


-- Final cleanup of any unexpected Arabic records not covered above
-- Delete teams with Arabic characters that couldn't be mapped
DELETE FROM public.teams
WHERE name ~ '[\u0600-\u06FF]';
