-- Add 'published_at' column to 'courses' for scheduling features
ALTER TABLE public.courses 
  ADD COLUMN IF NOT EXISTS published_at timestamp with time zone DEFAULT NOW();
