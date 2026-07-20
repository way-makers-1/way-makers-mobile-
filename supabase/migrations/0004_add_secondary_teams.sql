-- Add secondary_teams to profiles table if it doesn't exist
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS secondary_teams TEXT[] NOT NULL DEFAULT '{}';

-- Refresh the PostgREST schema cache
NOTIFY pgrst, 'reload schema';
