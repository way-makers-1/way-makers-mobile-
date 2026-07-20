"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import Link from "next/link";
import { sound } from "@/lib/utils/sound";

export default function LoginPage() {
  const { refreshUser } = useAuth();
  const router = useRouter();
  const search = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const clearError = () => setError(undefined);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    const cleanEmail = email.trim().toLowerCase();
    
    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        sound.playLogin();
        refreshUser();
        const safeNext = search.get("next");
        const nextUrl = safeNext && safeNext.startsWith("/") && !safeNext.startsWith("//") ? safeNext : "/";
        router.push(nextUrl);
        router.refresh();
      } else {
        setError(data.error || "Invalid email address or password.");
        sound.playError();
      }
    } catch (err: unknown) {
      setError("Server connection failed during sign in.");
      sound.playError();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4 relative overflow-hidden">
      {/* Glow Effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-brand/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-md bg-surface border border-surface-border/50 shadow-2xl rounded-3xl p-8 z-10 animate-fade-in relative">
        
        <div className="text-center mb-10">
          <div className="flex justify-center mb-4">
            <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-xl font-black text-white shadow-lg shadow-brand/30">
              WM
            </span>
          </div>
          <h1 className="text-2xl font-bold text-ink">Sign In</h1>
          <p className="text-sm text-ink-muted mt-2">Welcome back to Way Makers</p>
        </div>

        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {error}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-danger/10 border border-danger/20 rounded-xl text-sm text-danger font-medium animate-fade-in text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <Input
            id="email"
            label="Email Address"
            type="email"
            required
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-surface-subtle"
          />

          <div className="space-y-1">
            <Input
              id="password"
              label="Password"
              type={showPassword ? "text" : "password"}
              required
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-surface-subtle"
            />
            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="rounded text-brand focus:ring-brand w-4 h-4"
                  aria-label="Show password"
                />
                <span className="text-xs text-ink-muted hover:text-ink transition-colors">Show password</span>
              </label>
              <button 
                type="button" 
                className="text-xs font-semibold text-brand hover:text-brand-light transition-colors"
                onClick={() => alert("Forgot password functionality coming soon")}
              >
                Forgot Password?
              </button>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            className="w-full font-bold shadow-xl shadow-brand/20 bg-brand hover:bg-brand-light text-white text-base py-6 rounded-xl mt-4"
          >
            Sign In
          </Button>
        </form>

        <div className="mt-8 text-center text-sm text-ink-muted">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-bold text-brand hover:text-brand-light transition-colors ml-1">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
