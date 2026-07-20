-- Add enrollment_deadline to courses table
ALTER TABLE public.courses 
  ADD COLUMN IF NOT EXISTS enrollment_deadline timestamp with time zone;
