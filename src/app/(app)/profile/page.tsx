"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { CoinIcon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea } from "@/components/ui/Input";
import { AccessibleSelect } from "@/components/ui/AccessibleSelect";
import { PageHeader } from "@/components/ui/PageHeader";
import { useStore } from "@/components/providers/StoreProvider";
import { sound } from "@/lib/utils/sound";
import { mockTeams, mockAchievements } from "@/lib/data/mock-data";
import { ActivityFeed } from "@/components/ui/ActivityFeed";

/**
 * Profile Center — Personal headquarters.
 * Displays personal details, goals, achievements, certificates, coin ledger history,
 * activity log, performance stats, reliability score, strengths, and progress history.
 */
export default function ProfilePage() {
  const { t } = useI18n();
  const { user, signOut } = useAuth();
  const {
    ledger,
    getUserGoals,
    updateUserGoals,
    updateUserProfile,
    teams,
  } = useStore();

  const effectiveTeamId = user?.team_id || (typeof window !== "undefined" ? (JSON.parse(window.localStorage.getItem("wm_db_users") || "[]").find((u: any) => u.email?.toLowerCase() === user?.email?.toLowerCase())?.team_id || "") : "");

  const [isEditingBio, setIsEditingBio] = useState(false);
  const [fullNameInput, setFullNameInput] = useState(user?.full_name ?? "");
  const [bioInput, setBioInput] = useState(user?.bio ?? "");
  const [teamInput, setTeamInput] = useState(effectiveTeamId);
  const [birthDateInput, setBirthDateInput] = useState((user as any)?.birth_date ?? "");
  const [phoneInput, setPhoneInput] = useState((user as any)?.phone ?? "");
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [newGoalInput, setNewGoalInput] = useState("");

  const userId = user?.id ?? "user-ahmed";
  const goals = getUserGoals(userId);

  const name = user?.full_name ?? "—";
  const bio = user?.bio ?? "";
  const myTeam = teams.find((tm) => tm.id === effectiveTeamId);
  const userLedger = ledger;

  const roleLabel = user
    ? t(`profile.role.${user.role === "team_lead" ? "teamLead" : user.role}`)
    : "—";

  const isOwner = user?.role === "owner" || user?.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com";
  const isUnauthorizedTeamChange = !isOwner && teamInput !== effectiveTeamId;

  const handleSaveProfile = async () => {
    if (isUnauthorizedTeamChange) {
      sound.playError();
      alert("Unauthorized team change. Save is restricted.");
      return;
    }

    if (newPasswordInput.trim() || confirmPasswordInput.trim() || currentPasswordInput.trim()) {
      if (!currentPasswordInput.trim()) {
        sound.playError();
        alert("SECURITY DENIED: Please enter your Current Secret Password to authorize setting a new password.");
        return;
      }
      if (newPasswordInput.trim().length < 8) {
        sound.playError();
        alert("SECURITY DENIED: New Secret Password must be at least 8 characters long.");
        return;
      }
      if (newPasswordInput.trim() !== confirmPasswordInput.trim()) {
        sound.playError();
        alert("SECURITY DENIED: New Secret Password and Confirm Password do not match.");
        return;
      }

      // Verify current password against local/store passwords or mock users
      let isVerified = false;
      const cleanEmail = user?.email?.toLowerCase() || "";
      if (typeof window !== "undefined") {
        try {
          const pwdsRaw = window.localStorage.getItem("wm_db_passwords") || "{}";
          const pwds = JSON.parse(pwdsRaw);
          if (pwds[cleanEmail] === currentPasswordInput.trim() || pwds[userId] === currentPasswordInput.trim()) {
            isVerified = true;
          }
          const usersRaw = window.localStorage.getItem("wm_db_users") || "[]";
          const users = JSON.parse(usersRaw);
          const uObj = users.find((u: any) => u.email?.toLowerCase() === cleanEmail || u.id === userId);
          if (uObj && uObj.password === currentPasswordInput.trim()) {
            isVerified = true;
          }
          if (isOwner && currentPasswordInput.trim() === "waymakers2026") {
            isVerified = true;
          }
        } catch (err) {}
      }

      // If Supabase is active and not verified locally, try verifying with Supabase auth
      if (!isVerified) {
        try {
          const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: cleanEmail, password: currentPasswordInput.trim() }),
          });
          const data = await res.json();
          if (res.ok && data.success) {
            isVerified = true;
          }
        } catch {}
      }

      if (!isVerified) {
        sound.playError();
        alert("SECURITY DENIED: Incorrect Current Secret Password. Credential modification is strictly forbidden.");
        return;
      }

      // Save new password
      const raw = window.localStorage.getItem("wm_db_users");
      if (raw && user) {
        const parsed = JSON.parse(raw);
        const updated = parsed.map((u: any) => (u.id === user.id ? { ...u, password: newPasswordInput.trim() } : u));
        window.localStorage.setItem("wm_db_users", JSON.stringify(updated));
      }
      const pwdsRaw = window.localStorage.getItem("wm_db_passwords") || "{}";
      const pwds = JSON.parse(pwdsRaw);
      pwds[cleanEmail] = newPasswordInput.trim();
      pwds[userId] = newPasswordInput.trim();
      window.localStorage.setItem("wm_db_passwords", JSON.stringify(pwds));

      sound.playSuccess();
      alert("Security Credentials Updated Successfully!");
      setCurrentPasswordInput("");
      setNewPasswordInput("");
      setConfirmPasswordInput("");
    }

    await updateUserProfile(userId, {
      full_name: fullNameInput.trim(),
      bio: bioInput.trim(),
      team_id: teamInput || null,
      birth_date: birthDateInput || undefined,
      phone: phoneInput.trim() || undefined,
    });
    sound.playClick();
    setIsEditingBio(false);
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalInput.trim()) return;
    updateUserGoals(userId, [...goals, newGoalInput.trim()]);
    setNewGoalInput("");
  };

  const handleDeleteGoal = (index: number) => {
    updateUserGoals(userId, goals.filter((_, i) => i !== index));
  };

  // Activities are now dynamically loaded from ActivityFeed component

  const mockStrengths = [
    { en: "Leadership & Initiative", score: 92 },
    { en: "Reliability & Time Management", score: 87 },
    { en: "Communication & Language skills", score: 85 },
    { en: "Problem Solving & Collaboration", score: 90 }
  ];

  const mockProgressHistory = [
    { season: "Launch Season (Current)", coins: 1450, tasks: 4 },
    { season: "First Foundation Season", coins: 2800, tasks: 9 }
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page Header */}
      <PageHeader
        title={t("profile.title")}
        description={t("profile.subtitle")}
        breadcrumbs={[{ label: t("profile.title") }]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setFullNameInput(user?.full_name ?? "");
                setBioInput(user?.bio ?? "");
                setTeamInput(effectiveTeamId);
                setBirthDateInput((user as any)?.birth_date ?? "");
                setPhoneInput((user as any)?.phone ?? "");
                setCurrentPasswordInput("");
                setNewPasswordInput("");
                setConfirmPasswordInput("");
                setIsEditingBio(true);
              }}
            >
              {t("profile.edit")}
            </Button>
            <Button
              variant="outline"
              className="text-danger border-danger/30 hover:bg-danger/10 font-semibold"
              onClick={async () => {
                await signOut();
                window.localStorage.removeItem("wm-demo-session");
                window.location.href = "/login";
              }}
            >
              Sign Out / Log Out
            </Button>
          </div>
        }
      />

      {/* Grid Layout: Left Column = Info & Stats, Right Column = Goals, Achievements, Activities */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Column 1: Info & Core Stats */}
        <div className="space-y-6 md:col-span-1">
          {/* Card: Bio Details */}
          <Card>
            <CardBody className="space-y-4">
              <div className="flex flex-col items-center text-center py-4">
                <div
                  className="flex h-20 w-20 items-center justify-center rounded-full text-3xl font-bold bg-brand/10 text-brand mb-3"
                  aria-hidden="true"
                >
                  {name.charAt(0)}
                </div>
                <h2 className="text-xl font-bold text-ink truncate max-w-full">{name}</h2>
                <p className="text-xs text-ink-muted mb-2">{user?.email ?? "—"}</p>
                <div className="flex items-center gap-2">
                  <Badge tone="info">{roleLabel}</Badge>
                  {user?.lifecycle_status && (
                    <Badge tone="neutral">{user.lifecycle_status}</Badge>
                  )}
                  {myTeam && (
                    <Badge tone="success">
                      {myTeam.name}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="border-t border-surface-border pt-4">
                <h3 className="text-xs font-semibold text-ink-subtle uppercase tracking-wider mb-2">
                  Biography
                </h3>
                {bio ? (
                  <p className="text-sm text-ink-muted leading-relaxed bg-surface-subtle/50 p-3 rounded-lg border border-surface-border/50">
                    {bio}
                  </p>
                ) : (
                  <p className="text-sm text-ink-subtle italic">
                    No biography added yet.
                  </p>
                )}
              </div>
              {user?.joined_at && (
                <p className="text-[10px] text-ink-subtle text-center pt-2">
                  {t("profile.joined")}{" "}
                  {new Date(user.joined_at).toLocaleDateString("en-US")}
                </p>
              )}
            </CardBody>
          </Card>

          {/* Card: Reliability & Core metrics */}
          <Card>
            <CardHeader
              title="Reliability & Metrics"
            />
            <CardBody className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">Commitment Score</span>
                    <span className="font-bold text-ink">{user?.commitment_score ?? 100}%</span>
                  </div>
                  <ProgressBar
                    value={user?.commitment_score ?? 100}
                    max={100}
                    label={`${user?.commitment_score ?? 100}%`}
                  />
                </div>

              <div className="grid grid-cols-2 gap-2 text-center pt-2">
                <div className="rounded-lg bg-surface-subtle p-3 border border-surface-border">
                  <CoinIcon size={16} className="mx-auto text-warning mb-1" />
                  <p className="text-lg font-bold text-ink">
                    {(user?.coins_balance ?? 0).toLocaleString()}
                  </p>
                  <p className="text-[10px] text-ink-subtle">{t("profile.coinsBalance")}</p>
                </div>
                <div className="rounded-lg bg-surface-subtle p-3 border border-surface-border">
                  <span className="block text-lg font-bold text-brand mb-1">&#9733;</span>
                  <p className="text-lg font-bold text-ink">
                    {mockAchievements.length}
                  </p>
                  <p className="text-[10px] text-ink-subtle">{t("profile.achievements")}</p>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Card: Strengths */}
          <Card>
            <CardHeader
              title="Key Strengths"
            />
            <CardBody className="space-y-3">
              {mockStrengths.map((str, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink truncate max-w-[80%]">
                      {str.en}
                    </span>
                    <span className="text-ink-muted font-bold">{str.score}%</span>
                  </div>
                  <ProgressBar
                    value={str.score}
                    max={100}
                    label={`${str.score}%`}
                  />
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        {/* Column 2 & 3: Goals, Achievements, and Timelines */}
        <div className="space-y-6 md:col-span-2">
          {/* Card: Goals */}
          <Card>
            <CardHeader
              title={t("profile.goals")}
            />
            <CardBody className="space-y-4">
              {goals.length === 0 ? (
                <p className="text-sm text-ink-muted italic">{t("profile.goals.empty")}</p>
              ) : (
                <ul className="space-y-2" role="list">
                  {goals.map((goal, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between rounded-lg border border-surface-border bg-surface-subtle/30 px-3 py-2"
                    >
                      <span className="text-sm text-ink font-medium">{goal}</span>
                      <button
                        onClick={() => handleDeleteGoal(i)}
                        className="text-xs text-danger hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-danger rounded px-1.5 py-0.5 bg-danger/5 border border-danger/10"
                        aria-label={`${t("common.delete")} ${goal}`}
                      >
                        {t("common.delete")}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAddGoal} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newGoalInput}
                  onChange={(e) => setNewGoalInput(e.target.value)}
                  placeholder="Add a new personal goal for the season..."
                  className="flex-1 rounded-md border border-surface-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-1 focus:ring-brand"
                />
                <Button type="submit" size="sm">
                  {t("profile.goals.add")}
                </Button>
              </form>
            </CardBody>
          </Card>

          {/* Card: Achievements */}
          <Card>
            <CardHeader
              title="Unlocked Achievements"
            />
            <CardBody>
              <div className="grid gap-3 sm:grid-cols-2">
                {mockAchievements.map((ach) => (
                  <div
                    key={ach.id}
                    className="flex items-center gap-3 rounded-lg border border-surface-border p-3 bg-surface-subtle/10 hover:border-brand/30 transition-colors"
                  >
                    <span className="text-3xl" aria-hidden="true">
                      {ach.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink truncate">
                        {ach.title}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          {/* Card: Activity Log & Progress History */}
          <div className="grid gap-6 sm:grid-cols-2">
            {/* Activity Log */}
            <ActivityFeed />

            {/* Progress History & Certificates */}
            <div className="space-y-6">
              {/* Progress History */}
              <Card>
                <CardHeader
                  title="Progress & Seasons History"
                />
                <CardBody>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead>
                        <tr className="border-b border-surface-border text-start text-ink-subtle">
                          <th className="py-2 text-start font-semibold">Season</th>
                          <th className="py-2 text-center font-semibold">Coins</th>
                          <th className="py-2 text-center font-semibold">Tasks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-border">
                        {mockProgressHistory.map((hist, idx) => (
                          <tr key={idx} className="text-ink">
                            <td className="py-2 text-start font-medium">{hist.season}</td>
                            <td className="py-2 text-center font-bold text-success">{hist.coins}</td>
                            <td className="py-2 text-center font-medium">{hist.tasks}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardBody>
              </Card>

              {/* Certificates Shelf */}
              <Card>
                <CardHeader
                  title={t("profile.certificates")}
                />
                <CardBody>
                  <div className="rounded-lg border border-dashed border-surface-border p-4 text-center">
                    <span className="block text-xl text-brand font-bold mb-1">Certificates</span>
                    <p className="text-xs text-ink-muted">
                      Complete courses in Learning Hub to unlock certified credentials here.
                    </p>
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>

          {/* Card: Coins Ledger History */}
          <Card>
            <CardHeader
              title={t("profile.coinHistory")}
            />
            <CardBody>
              {userLedger.length === 0 ? (
                <EmptyState message={t("profile.coins.empty")} />
              ) : (
                <ul className="divide-y divide-surface-border" role="list">
                  {userLedger.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between py-2.5"
                    >
                      <div className="min-w-0 flex-1 pe-2">
                        <p className="text-sm font-medium text-ink truncate">
                          {entry.note ? entry.note : entry.amount > 0
                            ? t("coins.earned", { amount: entry.amount })
                            : t("coins.spent", { amount: Math.abs(entry.amount) })}
                        </p>
                        <p className="text-[10px] text-ink-subtle">
                          {new Date(entry.created_at).toLocaleDateString("en-US")}
                        </p>
                      </div>
                      <span
                        className={`text-sm font-extrabold shrink-0 ${entry.amount > 0 ? "text-success" : "text-danger"}`}
                      >
                        {entry.amount > 0 ? "+" : ""}
                        {entry.amount}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={isEditingBio}
        onClose={() => setIsEditingBio(false)}
        title="Edit Profile"
      >
        <div className="space-y-4 text-start">
          <Input
            label="Full Name"
            value={fullNameInput}
            onChange={(e) => setFullNameInput(e.target.value)}
            placeholder="e.g. Ahmed Mohamed"
          />
          <Input
            label="Date of Birth"
            type="date"
            value={birthDateInput}
            onChange={(e) => setBirthDateInput(e.target.value)}
          />
          <Input
            label="WhatsApp Number (Phone)"
            type="tel"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="e.g. +201234567890"
          />
          <div className="pt-2 border-t border-surface-border mt-2">
            <h4 className="text-xs font-bold text-ink uppercase tracking-wider mb-2">Security & Credentials Modification</h4>
            <div className="space-y-3">
              <Input
                label="Current Secret Password (Required to authorize password changes)"
                type="password"
                value={currentPasswordInput}
                onChange={(e) => setCurrentPasswordInput(e.target.value)}
                placeholder="Enter current password..."
              />
              <Input
                label="New Secret Password (Minimum 8 characters - leave blank to keep current)"
                type="password"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="Enter new password..."
              />
              {newPasswordInput && (
                <Input
                  label="Confirm New Secret Password"
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Confirm new password..."
                />
              )}
            </div>
          </div>
          <Textarea
            label="Bio"
            value={bioInput}
            onChange={(e) => setBioInput(e.target.value)}
            rows={3}
          />
          <div className="flex flex-col gap-1.5 text-start">
            <label className="text-sm font-medium text-ink">
              Account Role / Permission Level
            </label>
            <input
              type="text"
              disabled={!isOwner}
              value={roleLabel}
              readOnly={!isOwner}
              className="w-full h-11 rounded-md border bg-surface-hover/50 px-3 py-2 text-sm border-surface-border text-ink-muted cursor-not-allowed"
            />
          </div>
          <div className="flex flex-col gap-1.5 text-start">
            <label className="text-sm font-medium text-ink">
              Your Work Team {isOwner && <span className="text-xs text-brand">(Owner Authorized)</span>}
            </label>
            <AccessibleSelect
              aria-label="Your Work Team"
              value={teamInput}
              onChange={setTeamInput}
              options={[
                { value: "", label: "No Team / Unassigned" },
                ...teams.map((tm: any) => ({ value: tm.id, label: tm.name_en || tm.name }))
              ]}
            />
          </div>

          {isUnauthorizedTeamChange && (
            <div className="p-3 bg-danger/10 border border-danger/30 rounded-lg text-danger text-xs font-semibold leading-relaxed">
              [RESTRICTED] Unauthorized Team Transfer: You are currently registered under [{myTeam?.name_en || myTeam?.name || "Current Team"}]. Changing your assigned work team requires System Owner authorization.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setIsEditingBio(false)}>
              {t("common.cancel")}
            </Button>
            {!isUnauthorizedTeamChange && (
              <Button onClick={handleSaveProfile} className="bg-brand text-white font-bold">
                {t("common.save")}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
