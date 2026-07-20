"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { mockUsers } from "@/lib/data/mock-data";
import type { Role, User } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  /** Demo login by role — works in mock mode and is ignored when Supabase is live. */
  signInDemo: (role: Role) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string,
  ) => Promise<{ error?: string }>;
  signInWithOtp: (email: string) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (email: string, token: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshUser: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const SESSION_KEY = "wm-demo-session";

function loadDemoSession(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function saveDemoSession(user: User | null) {
  if (typeof window === "undefined") return;
  if (user) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

function findDemoUser(role: Role): User {
  const found = mockUsers.find((u) => u.role === role);
  if (!found) {
    // Default to the first member.
    return mockUsers[0];
  }
  return found;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    if (supabase) {
      // Real Supabase mode: hydrate the session from the server cookie.
      supabase.auth.getSession().then(({ data }) => {
        if (!active) return;
        const su = data.session?.user;
        if (su) {
          supabase.from("profiles").select("*").eq("id", su.id).single().then(({ data: profile }) => {
            if (!active) return;

            // ── Strict V2 Auth Migration Guard ──
            const isOwner =
              su.email === "ahmedibrahimnmr@gmail.com" ||
              su.email === "ahmedibrahimnmr@gmail.com" ||
              profile?.role === "owner" ||
              profile?.role === "super_admin" ||
              (su.user_metadata?.role as string) === "owner" ||
              (su.user_metadata?.role as string) === "super_admin";

            const migrationKey = "wm_strict_auth_v1_purged";
            if (!isOwner && typeof window !== "undefined" && !window.localStorage.getItem(migrationKey)) {
              console.warn("Purging legacy non-owner Supabase session for strict V2 enrollment...");
              window.localStorage.setItem(migrationKey, "true");
              supabase.auth.signOut();
              setUser(null);
              setLoading(false);
              return;
            }

            setUser({
              id: su.id,
              email: su.email ?? "",
              full_name: profile?.full_name || ((su.user_metadata?.full_name as string) ?? su.email ?? "User"),
              bio: profile?.bio || "",
              avatar_url: profile?.avatar_url || null,
              role: su.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com" ? "owner" : (profile?.role || ((su.user_metadata?.role as Role) ?? "member")),
              team_id: profile?.team_id || null,
              coins_balance: profile?.coins_balance ?? 0,
              reliability_score: profile?.reliability_score ?? 0,
              joined_at: profile?.joined_at || (su.created_at ?? new Date().toISOString()),
              birth_date: profile?.birth_date || (su.user_metadata?.birth_date as string) || "",
              phone: profile?.phone || (su.user_metadata?.phone as string) || (profile?.internal_notes ? profile.internal_notes.replace(/^.*WhatsApp Number:\s*/i, "").trim() : ""),
              approved: su.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com" || profile?.role === "owner" || profile?.role === "super_admin" || profile?.role === "admin" || (profile?.approved ?? false),
            });
            setLoading(false);
          });
        } else {
          const demo = loadDemoSession();
          if (demo) setUser(demo);
          setLoading(false);
        }
      });

      const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
        const su = session?.user;
        if (!su) {
          const demo = loadDemoSession();
          if (demo) {
            setUser(demo);
          } else {
            setUser(null);
          }
          return;
        }
        supabase.from("profiles").select("*").eq("id", su.id).single().then(({ data: profile }) => {
          const isOwner =
            su.email === "ahmedibrahimnmr@gmail.com" ||
            su.email === "ahmedibrahimnmr@gmail.com" ||
            profile?.role === "owner" ||
            profile?.role === "super_admin" ||
            (su.user_metadata?.role as string) === "owner" ||
            (su.user_metadata?.role as string) === "super_admin";

          const migrationKey = "wm_strict_auth_v1_purged";
          if (!isOwner && typeof window !== "undefined" && !window.localStorage.getItem(migrationKey)) {
            window.localStorage.setItem(migrationKey, "true");
            supabase.auth.signOut();
            setUser(null);
            return;
          }

          setUser({
            id: su.id,
            email: su.email ?? "",
            full_name: profile?.full_name || ((su.user_metadata?.full_name as string) ?? su.email ?? "User"),
            bio: profile?.bio || "",
            avatar_url: profile?.avatar_url || null,
            role: su.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com" ? "owner" : (profile?.role || ((su.user_metadata?.role as Role) ?? "member")),
            team_id: profile?.team_id || null,
            coins_balance: profile?.coins_balance ?? 0,
            reliability_score: profile?.reliability_score ?? 0,
            joined_at: profile?.joined_at || (su.created_at ?? new Date().toISOString()),
            birth_date: profile?.birth_date || (su.user_metadata?.birth_date as string) || "",
            phone: profile?.phone || (su.user_metadata?.phone as string) || (profile?.internal_notes ? profile.internal_notes.replace(/^.*WhatsApp Number:\s*/i, "").trim() : ""),
            approved: su.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com" || profile?.role === "owner" || profile?.role === "super_admin" || profile?.role === "admin" || (profile?.approved ?? false),
          });
        });
      });

      return () => {
        active = false;
        sub.subscription.unsubscribe();
      };
    }

    if (process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "true") {
      console.warn("Supabase not configured and mock data is disabled.");
      setLoading(false);
      return;
    }

    // Mock mode: restore demo session.
    setUser(loadDemoSession());
    setLoading(false);
  }, []);

  const signInDemo = useCallback(async (role: Role) => {
    const supabase = createClient();
    if (supabase) {
      // In real mode, demo login is a no-op shortcut; admins should use email.
      return;
    }
    if (process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "true") {
      console.warn("Demo login disabled in production mode");
      return;
    }
    const demoUser = findDemoUser(role);
    setUser(demoUser);
    saveDemoSession(demoUser);
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        return error ? { error: error.message } : {};
      }
      if (process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "true") {
        return { error: "Supabase client not configured" };
      }
      // Mock mode: accept any email/password, map by email to a demo user.
      const match =
        mockUsers.find((u) => u.email === email) ?? findDemoUser("member");
      setUser(match);
      saveDemoSession(match);
      return {};
    },
    [],
  );

  const signUpWithEmail = useCallback(
    async (
      email: string,
      _password: string,
      fullName: string,
    ): Promise<{ error?: string }> => {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase.auth.signUp({
          email,
          password: _password,
          options: { data: { full_name: fullName, role: "member" } },
        });
        return error ? { error: error.message } : {};
      }
      if (process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "true") {
        return { error: "Supabase client not configured" };
      }
      // Mock: create a fresh member from the sign-up details.
      const fresh: User = {
        id: `user-${Date.now()}`,
        email,
        full_name: fullName,
        bio: "",
        avatar_url: null,
        role: "member",
        team_id: mockUsers[0].team_id,
        coins_balance: 0,
        reliability_score: 0,
        joined_at: new Date().toISOString(),
      };
      setUser(fresh);
      saveDemoSession(fresh);
      return {};
    },
    [],
  );

  const signInWithOtp = useCallback(
    async (email: string): Promise<{ success: boolean; error?: string }> => {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: false,
          }
        });
        return error ? { success: false, error: error.message } : { success: true };
      }
      if (process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "true") {
        return { success: false, error: "Supabase client not configured" };
      }
      // Mock mode: always succeed
      return { success: true };
    },
    []
  );

  const verifyOtp = useCallback(
    async (email: string, token: string): Promise<{ success: boolean; error?: string }> => {
      const supabase = createClient();
      if (supabase) {
        const { data, error } = await supabase.auth.verifyOtp({
          email,
          token,
          type: "email",
        });
        if (error) return { success: false, error: error.message };
        
        const su = data.user;
        if (su) {
          setUser({
            id: su.id,
            email: su.email ?? "",
            full_name: (su.user_metadata?.full_name as string) ?? su.email ?? "User",
            bio: "",
            avatar_url: null,
            role: (su.user_metadata?.role as Role) ?? "member",
            team_id: null,
            coins_balance: 0,
            reliability_score: 0,
            joined_at: su.created_at ?? new Date().toISOString(),
            approved: su.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com" || (su.user_metadata?.role as Role) === "owner" || (su.user_metadata?.role as Role) === "super_admin" || (su.user_metadata?.role as Role) === "admin",
          });
        }
        return { success: true };
      }
      if (process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "true") {
        return { success: false, error: "Supabase client not configured" };
      }
      // Mock mode
      const match = mockUsers.find((u) => u.email === email) ?? findDemoUser("member");
      setUser(match);
      saveDemoSession(match);
      return { success: true };
    },
    []
  );

  const signOut = useCallback(async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      saveDemoSession(null);
    }
    setUser(null);
  }, []);

  const refreshUser = useCallback(() => {
    const supabase = createClient();
    if (!supabase) {
      setUser(loadDemoSession());
      return;
    }
    
    supabase.auth.getUser().then(({ data: { user: su } }) => {
      if (su) {
        supabase.from("profiles").select("*").eq("id", su.id).single().then(({ data: profile }) => {
          setUser({
            id: su.id,
            email: su.email ?? "",
            full_name: profile?.full_name || ((su.user_metadata?.full_name as string) ?? su.email ?? "User"),
            bio: profile?.bio || "",
            avatar_url: profile?.avatar_url || null,
            role: profile?.role || ((su.user_metadata?.role as Role) ?? "member"),
            team_id: profile?.team_id || null,
            coins_balance: profile?.coins_balance ?? 0,
            reliability_score: profile?.reliability_score ?? 0,
            joined_at: profile?.joined_at || (su.created_at ?? new Date().toISOString()),
            birth_date: profile?.birth_date || (su.user_metadata?.birth_date as string) || "",
            phone: profile?.phone || (su.user_metadata?.phone as string) || (profile?.internal_notes ? profile.internal_notes.replace(/^.*WhatsApp Number:\s*/i, "").trim() : ""),
            approved: su.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com" || profile?.role === "owner" || profile?.role === "super_admin" || profile?.role === "admin" || (profile?.approved ?? false),
          });
        });
      } else {
        const demo = loadDemoSession();
        if (demo) {
          setUser(demo);
        } else {
          setUser(null);
        }
      }
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, signInDemo, signInWithEmail, signUpWithEmail, signInWithOtp, verifyOtp, signOut, refreshUser }),
    [user, loading, signInDemo, signInWithEmail, signUpWithEmail, signInWithOtp, verifyOtp, signOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return ctx;
}
