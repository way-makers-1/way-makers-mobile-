"use client";

import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Button } from "@/components/ui/Button";

// Modular Components
import { TeamHeader } from "./components/TeamHeader";
import { LeaderWorkspace } from "./components/LeaderWorkspace";
import { MemberWorkspace } from "./components/MemberWorkspace";

import { use } from "react";

export default function TeamWorkspacePage({ params }: { params: Promise<{ teamId: string }> }) {
  const { user } = useAuth();
  const { tasks, teams, users, fetchSubmissions } = useStore();

  const resolvedParams = use(params);
  const teamId = resolvedParams.teamId;
  const activeTeam = teams.find((t) => t.id === teamId);

  // Tab views
  const [viewMode, setViewMode] = useState<"member" | "leader">("member");

  // Team Assets
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [knowledgeBase, setKnowledgeBase] = useState<any[]>([]);
  const [discussionMessages, setDiscussionMessages] = useState<any[]>([]);

  const teamTasks = useMemo(() => {
    return activeTeam ? tasks.filter((t) => t.team_id === activeTeam.id) : [];
  }, [tasks, activeTeam]);

  const teamDeadlines = useMemo(() => {
    return teamTasks
      .filter(t => t.status !== "accepted" && t.due_date)
      .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());
  }, [teamTasks]);

  // Submissions map for review tasks
  const [submissionsMap, setSubmissionsMap] = useState<Record<string, any>>({});

  useEffect(() => {
    const loadSubmissions = async () => {
      const map: Record<string, any> = {};
      for (const t of teamTasks) {
        if (t.status === "submitted") {
          try {
            const subs = await fetchSubmissions(t.id);
            if (subs && subs.length > 0) {
              const latest = [...subs].sort((a, b) => new Date(b.upload_timestamp).getTime() - new Date(a.upload_timestamp).getTime())[0];
              map[t.id] = latest;
            }
          } catch (err) {
            console.error("loadSubmissions error:", err);
          }
        }
      }
      setSubmissionsMap(map);
    };
    if (teamTasks.length > 0) {
      loadSubmissions();
    }
  }, [teamTasks, fetchSubmissions]);

  // Set default view mode on load depending on role
  useEffect(() => {
    if (activeTeam && user) {
      const isLead =
        user.role === "owner" ||
        user.role === "super_admin" ||
        user.role === "admin" ||
        (user.role === "team_lead" && user.team_id === activeTeam.id);
      setViewMode(isLead ? "leader" : "member");
    }
  }, [activeTeam, user]);

  // Load team custom local assets
  useEffect(() => {
    if (activeTeam) {
      const savedAnns = localStorage.getItem(`wm_announcements_${activeTeam.id}`);
      if (savedAnns) setAnnouncements(JSON.parse(savedAnns));
      else {
        const defaultAnns = [
          {
            id: "ann-1",
            author: "System Mod",
            body: "Welcome to your official team announcements panel.",
            date: new Date().toLocaleDateString(),
          },
        ];
        localStorage.setItem(`wm_announcements_${activeTeam.id}`, JSON.stringify(defaultAnns));
        setAnnouncements(defaultAnns);
      }

      const savedKB = localStorage.getItem(`wm_kb_${activeTeam.id}`);
      if (savedKB) setKnowledgeBase(JSON.parse(savedKB));
      else {
        const defaultKB = [
          {
            id: "kb-1",
            title: "Quality Standards Guide",
            body: "Adhere to the official coloring scheme and layout size guides in all visual deliveries.",
          },
        ];
        localStorage.setItem(`wm_kb_${activeTeam.id}`, JSON.stringify(defaultKB));
        setKnowledgeBase(defaultKB);
      }

      const savedDisc = localStorage.getItem(`wm_discussion_${activeTeam.id}`);
      if (savedDisc) setDiscussionMessages(JSON.parse(savedDisc));
      else {
        setDiscussionMessages([]);
      }
    }
  }, [activeTeam]);

  if (!activeTeam) {
    return (
      <div className="mx-auto max-w-lg py-12 text-center text-ink-subtle">
        Requested team space not found.
      </div>
    );
  }

  const hasAccess =
    user &&
    (user.role === "owner" ||
      user.role === "super_admin" ||
      user.role === "admin" ||
      user.team_id === activeTeam.id);



  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center space-y-6 animate-fade-in">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-danger/10 text-danger font-bold text-2xl">
          !
        </div>
        <div className="space-y-2 text-start">
          <h2 className="text-2xl font-bold text-ink">
            Access Denied
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Access Denied. This digital room is restricted strictly to assigned members of this department. Please contact administrators if you need access.
          </p>
        </div>
        <div className="pt-2">
          <Button href="/" variant="primary">
            Go to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const isLead =
    user.role === "owner" ||
    user.role === "super_admin" ||
    user.role === "admin" ||
    (user.role === "team_lead" && user.team_id === activeTeam.id);

  const teamMembers = users.filter((u) => u.team_id === activeTeam.id);
  const completedTasks = teamTasks.filter((t) => t.status === "accepted");

  // Statistics
  const teamCoins = completedTasks.reduce((sum, t) => sum + (t.coins_reward || 0), 0);
  const completionRate = teamTasks.length > 0 ? Math.round((completedTasks.length / teamTasks.length) * 100) : 100;
  const avgCommitment = teamMembers.length > 0 ? Math.round(teamMembers.reduce((sum, u) => sum + (u.commitment_score ?? 100), 0) / teamMembers.length) : 100;

  // Sorting members for team leaderboard
  const teamLeaderboard = [...teamMembers].sort((a, b) => (b.coins_balance || 0) - (a.coins_balance || 0));

  // Risk Alerts detector
  const riskAlerts = teamMembers.map(m => {
    const activeCount = tasks.filter(t => t.assignee_id === m.id && t.status !== "accepted").length;
    const isOverloaded = activeCount > 3;
    const isInactive = (m.commitment_score ?? 100) < 70;
    
    return {
      member: m,
      isOverloaded,
      isInactive,
      activeCount
    };
  }).filter(r => r.isOverloaded || r.isInactive);

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-12 animate-fade-in text-start">
      <TeamHeader 
        activeTeam={activeTeam} 
        isLead={isLead} 
        viewMode={viewMode} 
        setViewMode={setViewMode} 
      />

      {viewMode === "leader" ? (
        <LeaderWorkspace
          activeTeam={activeTeam}
          teamTasks={teamTasks}
          completedTasks={completedTasks}
          teamMembers={teamMembers}
          avgCommitment={avgCommitment}
          riskAlerts={riskAlerts}
          announcements={announcements}
          setAnnouncements={setAnnouncements}
          submissionsMap={submissionsMap}
        />
      ) : (
        <MemberWorkspace
          activeTeam={activeTeam}
          teamTasks={teamTasks}
          completedTasks={completedTasks}
          teamMembers={teamMembers}
          teamDeadlines={teamDeadlines}
          teamLeaderboard={teamLeaderboard}
          completionRate={completionRate}
          avgCommitment={avgCommitment}
          announcements={announcements}
          knowledgeBase={knowledgeBase}
          setKnowledgeBase={setKnowledgeBase}
          discussionMessages={discussionMessages}
          setDiscussionMessages={setDiscussionMessages}
          isLead={isLead}
        />
      )}
    </div>
  );
}
