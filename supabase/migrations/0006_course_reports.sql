-- Migration: Add course completion report fields

ALTER TABLE public.course_progress
ADD COLUMN IF NOT EXISTS report_submitted boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS report_content text,
ADD COLUMN IF NOT EXISTS report_submitted_at timestamptz,
ADD COLUMN IF NOT EXISTS ai_feedback_draft text,
ADD COLUMN IF NOT EXISTS admin_feedback text,
ADD COLUMN IF NOT EXISTS report_approved boolean NOT NULL DEFAULT false;

-- Add comment explaining the workflow
COMMENT ON COLUMN public.course_progress.report_submitted IS 'Indicates if the user has submitted their final course report.';
COMMENT ON COLUMN public.course_progress.report_approved IS 'Indicates if the admin has reviewed and approved the final course report, triggering course completion.';
