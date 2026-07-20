import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser-side Supabase client. Returns `null` when env vars are missing so the
 * rest of the app can transparently fall back to mock data (see README →
 * "Running without Supabase"). This keeps development frictionless.
 */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey || process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true") {
    return null;
  }

  return createBrowserClient(url, anonKey);
}

/** True when real Supabase env vars are configured. */
export const hasSupabase =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "true";
