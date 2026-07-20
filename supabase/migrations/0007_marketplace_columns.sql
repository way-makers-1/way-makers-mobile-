-- Add missing marketplace columns to courses table
ALTER TABLE public.courses 
  ADD COLUMN IF NOT EXISTS skill_level text,
  ADD COLUMN IF NOT EXISTS estimated_duration text,
  ADD COLUMN IF NOT EXISTS total_hours integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS language text DEFAULT 'ar',
  ADD COLUMN IF NOT EXISTS required_skills text[],
  ADD COLUMN IF NOT EXISTS learning_outcomes text[],
  ADD COLUMN IF NOT EXISTS target_audience text[],
  ADD COLUMN IF NOT EXISTS cover_image_url text,
  ADD COLUMN IF NOT EXISTS direct_link text,
  ADD COLUMN IF NOT EXISTS price_type text DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS price_coins integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS instructor_name text,
  ADD COLUMN IF NOT EXISTS instructor_team text;
