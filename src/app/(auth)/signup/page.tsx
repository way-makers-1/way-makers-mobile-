"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import Link from "next/link";
import { sound } from "@/lib/utils/sound";
import { Team } from "@/lib/types";

export default function SignupPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [teamId, setTeamId] = useState("");
  const [skills, setSkills] = useState("");
  const [university, setUniversity] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [agreed, setAgreed] = useState(false);
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  // Load teams from the API
  useEffect(() => {
    fetch("/api/config/teams")
      .then(res => res.json())
      .then(data => {
        if (data.success && data.teams) setTeams(data.teams);
      })
      .catch(() => console.error("Could not load teams"));
  }, []);

  const clearError = () => setError(undefined);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    
    if (!fullName || !email || !password || !confirmPassword || !teamId) {
      setError("Please fill in all required fields (Name, Email, Password, Team).");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (!agreed) {
      setError("You must agree to the platform rules to register.");
      return;
    }

    setLoading(true);
    try {
      const skillsArray = skills.split(",").map(s => s.trim()).filter(Boolean);

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          email, 
          password, 
          fullName,
          teamId,
          skills: skillsArray,
          university,
          academic_year: academicYear
        }),
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        sound.playLogin();
        // Redirect to root, middleware will route to pending-approval if not approved
        router.push("/");
      } else {
        setError(data.error || "Registration failed. Please try again.");
        sound.playError();
      }
    } catch (err: unknown) {
      setError("Server connection failed during registration.");
      sound.playError();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface py-12 px-4 relative overflow-hidden">
      {/* Glow Effects */}
      <div className="absolute top-0 right-0 w-[800px] h-[600px] bg-brand/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-2xl bg-surface border border-surface-border/50 shadow-2xl rounded-3xl p-8 sm:p-10 z-10 animate-fade-in relative">
        
        <div className="text-center mb-10">
          <h1 className="text-3xl font-black text-ink">Create Account</h1>
          <p className="text-base text-ink-subtle mt-2">Join Way Makers</p>
        </div>

        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {error}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-danger/10 border border-danger/20 rounded-xl text-sm text-danger font-medium animate-fade-in">
            {error}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              id="fullName"
              label="Full Name (*)"
              type="text"
              required
              placeholder="e.g., Ahmed Ibrahim"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="bg-surface-subtle"
            />
            <Input
              id="email"
              label="Email Address (*)"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-surface-subtle"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              id="password"
              label="Password (*)"
              type="password"
              required
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-surface-subtle"
            />
            <Input
              id="confirmPassword"
              label="Confirm Password (*)"
              type="password"
              required
              placeholder="••••••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="bg-surface-subtle"
            />
          </div>

          <div className="pt-4 border-t border-surface-border">
            <h3 className="text-sm font-bold text-ink mb-4">Professional & Academic Information</h3>
            <div className="space-y-5">
              <div>
                <label htmlFor="teamId" className="block text-xs font-bold text-ink mb-1.5">Primary Team (*)</label>
                <select
                  id="teamId"
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-surface-border bg-surface-subtle text-sm text-ink focus:border-brand focus:ring-1 focus:ring-brand transition-colors"
                  required
                >
                  <option value="" disabled>Select your primary team</option>
                  {teams.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                  <option value="pending-creation">Other (Admin will assign)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  id="university"
                  label="University (Optional)"
                  type="text"
                  placeholder="e.g., Cairo University"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="bg-surface-subtle"
                />
                <Input
                  id="academicYear"
                  label="Academic Year (Optional)"
                  type="text"
                  placeholder="e.g., Year 3"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="bg-surface-subtle"
                />
              </div>

              <Input
                id="skills"
                label="Secondary Skills (Optional)"
                type="text"
                placeholder="e.g., Design, Marketing, Programming (comma separated)"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="bg-surface-subtle"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-surface-border">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 rounded text-brand focus:ring-brand w-4 h-4 cursor-pointer"
                required
              />
              <span className="text-sm text-ink-subtle leading-relaxed">
                I agree to the <Link href="/terms" className="text-brand hover:underline">Platform Rules</Link> and understand that my account will be reviewed by an administrator before activation.
              </span>
            </label>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            className="w-full font-bold shadow-xl shadow-brand/20 bg-brand hover:bg-brand-light text-white text-base py-6 rounded-xl mt-6"
          >
            Create Account & Request Access
          </Button>
        </form>

        <div className="mt-8 text-center text-sm text-ink-subtle">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-brand hover:text-brand-light transition-colors ml-1">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
