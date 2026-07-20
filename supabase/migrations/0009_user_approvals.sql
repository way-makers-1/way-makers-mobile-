-- Add 'approved' column to 'profiles' to support user approval flow
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS approved boolean DEFAULT false;

-- Auto-approve existing members to avoid locking out everyone who is already using the platform
UPDATE public.profiles SET approved = true WHERE approved = false;
