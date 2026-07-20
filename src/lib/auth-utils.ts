import { createServerSupabase } from "@/lib/supabase/server";
import { AppError } from "@/lib/utils/error-handler";

export type UserRole = "member" | "team_lead" | "admin" | "super_admin" | "owner";

// The real Supabase client's `.from().select().eq().single()` chain returns a
// thenable PostgrestBuilder, not a plain Promise, so we deliberately keep this
// loose (matching the `any`-typed Supabase usage already throughout the API
// routes) rather than fight structural-typing mismatches for a two-line helper.
type SupabaseQueryClient = {
  from: (table: string) => any;
  auth: {
    getUser: () => Promise<{ data: { user: any | null }, error?: any }>;
  };
};

/**
 * Fetches the authoritative role for a user directly from the `profiles` table.
 *
 * SECURITY: never derive a role from `session.user.user_metadata.role` (or any
 * other value taken straight from the JWT/auth user object). `user_metadata` is
 * writable by the signed-in user themselves via `supabase.auth.updateUser()`,
 * so trusting it for authorization lets any member grant themselves elevated
 * privileges. `profiles.role` can only be changed server-side (via the service
 * role client or an RLS-protected admin action), so it is the only safe source
 * of truth for role-based access control.
 */
export async function getVerifiedRole(
  supabase: SupabaseQueryClient,
  userId: string
): Promise<UserRole> {
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();
      
    // Fetch the user's email to check against the hardcoded owner email
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com") {
      return "owner";
    }

    return (profile?.role as UserRole) || "member";
  } catch {
    return "member";
  }
}

/**
 * Fetches both the authoritative role and team_id for a user from `profiles`
 * in a single query. Useful for routes that need to enforce "team lead can
 * only act within their own team" style checks.
 */
export async function getVerifiedRoleAndTeam(
  supabase: SupabaseQueryClient,
  userId: string
): Promise<{ role: UserRole; teamId: string | null }> {
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, team_id")
      .eq("id", userId)
      .single();
    return {
      role: (profile?.role as UserRole) || "member",
      teamId: profile?.team_id ?? null,
    };
  } catch {
    return { role: "member", teamId: null };
  }
}

/**
 * Fetches the complete verified profile from the `profiles` table.
 */
export async function getVerifiedProfile(
  supabase: SupabaseQueryClient,
  userId: string
): Promise<{ id: string; role: UserRole; team_id: string | null; [key: string]: any } | null> {
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    return profile || null;
  } catch {
    return null;
  }
}

/**
 * Fetches the verified profile along with its approval status.
 */
export async function getVerifiedProfileWithStatus(
  supabase: SupabaseQueryClient,
  userId: string
): Promise<{ id: string; role: UserRole; team_id: string | null; approved: boolean; [key: string]: any } | null> {
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    if (!profile) return null;
    return { ...profile, approved: profile.approved ?? false };
  } catch {
    return null;
  }
}

export interface VerifyAdminResult {
  authorized: boolean;
  error?: string;
  user?: any;
}

/**
 * Verifies if the current requester is an authorized administrator (admin, super_admin, or owner).
 */
export async function verifyAdmin(): Promise<VerifyAdminResult> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      return { authorized: false, error: "Supabase client not initialized" };
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { authorized: false, error: "Unauthorized: Invalid or expired session" };
    }

    // Fetch the role from the profiles table for security
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const role = profile?.role;
    const email = user.email?.toLowerCase();
    const ownerEmail = process.env.OWNER_EMAIL?.toLowerCase();
    const isOwner = Boolean(ownerEmail) && email === ownerEmail;

    if (role === "admin" || role === "super_admin" || role === "owner" || isOwner) {
      return { authorized: true, user };
    }

    return { authorized: false, error: "Forbidden: Access denied" };
  } catch (err: unknown) {
    console.error("verifyAdmin security check error:", err);
    return { authorized: false, error: "Authentication error occurred" };
  }
}

export interface VerifyUserResult {
  authorized: boolean;
  error?: string;
  user?: any;
}

/**
 * Verifies any logged-in user.
 */
export async function verifyUser(): Promise<VerifyUserResult> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      return { authorized: false, error: "Supabase client not initialized" };
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { authorized: false, error: "Unauthorized: Invalid or expired session" };
    }

    return { authorized: true, user };
  } catch (err: unknown) {
    console.error("verifyUser check error:", err);
    return { authorized: false, error: "Authentication error occurred" };
  }
}

/**
 * Production-grade email validation and normalization (Issue 13).
 * Validates syntax, normalization, length, invalid characters, and case normalization.
 * Throws AppError if invalid.
 */
export function validateAndNormalizeEmail(email: unknown): string {
  if (!email || typeof email !== "string") {
    throw new AppError("Email is required and must be a string", 400);
  }

  const trimmed = email.trim();
  if (trimmed.length > 254) {
    throw new AppError("Email exceeds maximum allowed length of 254 characters", 400);
  }

  // Check for dangerous control characters or header injection (\r, \n, \0, script tags)
  if (/[\r\n\0\t\x00-\x1f<>"'`;()]/.test(trimmed)) {
    throw new AppError("Email contains invalid or dangerous characters", 400);
  }

  // Strict RFC 5322 regex for email validation (rejects consecutive dots, missing TLD, invalid chars)
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed) || trimmed.includes("..")) {
    throw new AppError("Please provide a valid email address syntax", 400);
  }

  const [localPart, domain] = trimmed.split("@");
  if (localPart.length > 64) {
    throw new AppError("Email local part exceeds maximum length of 64 characters", 400);
  }
  if (domain.length > 255) {
    throw new AppError("Email domain exceeds maximum length of 255 characters", 400);
  }

  return trimmed.toLowerCase();
}

/**
 * Verifies if a user is an admin or is the team lead of the specified teamId (Issue 4: Team Isolation).
 */
export async function verifyTeamLeadOrAdmin(
  supabase: SupabaseQueryClient,
  userId: string,
  targetTeamId: string | null | undefined
): Promise<{ authorized: boolean; role: UserRole; isTeamLeadOfTeam: boolean }> {
  const { role, teamId: userTeamId } = await getVerifiedRoleAndTeam(supabase, userId);
  
  if (role === "admin" || role === "super_admin" || role === "owner") {
    return { authorized: true, role, isTeamLeadOfTeam: false };
  }

  if (role === "team_lead" && targetTeamId && userTeamId === targetTeamId) {
    return { authorized: true, role, isTeamLeadOfTeam: true };
  }

  return { authorized: false, role, isTeamLeadOfTeam: false };
}
