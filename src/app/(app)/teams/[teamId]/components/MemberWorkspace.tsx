"use client";

import { useState, FormEvent } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { cn } from "@/lib/utils/cn";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Textarea } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Target, Flag, Layers, BarChart3, CalendarDays, FileText, Zap, BookOpen, Clock, AlertTriangle, Activity, CheckCircle } from "lucide-react";

interface MemberWorkspaceProps {
  activeTeam: any;
  teamTasks: any[];
  completedTasks: any[];
  teamMembers: any[];
  teamDeadlines: any[];
  teamLeaderboard: any[];
  completionRate: number;
  avgCommitment: number;
  announcements: any[];
  knowledgeBase: any[];
  setKnowledgeBase: (kb: any[]) => void;
  discussionMessages: any[];
  setDiscussionMessages: (msgs: any[]) => void;
  isLead: boolean;
}

export function MemberWorkspace({
  activeTeam,
  teamTasks,
  completedTasks,
  teamMembers,
  teamDeadlines,
  teamLeaderboard,
  completionRate,
  avgCommitment,
  announcements,
  knowledgeBase,
  setKnowledgeBase,
  discussionMessages,
  setDiscussionMessages,
  isLead,
}: MemberWorkspaceProps) {
  const { user } = useAuth();
  const { tasks, meetings, updateTaskStatus } = useStore();

  const [activeTab, setActiveTab] = useState<"dashboard" | "planning" | "resources" | "performance" | "discussion">("dashboard");

  const [newDiscMsg, setNewDiscMsg] = useState("");

  const handlePostDiscussion = (e: FormEvent) => {
    e.preventDefault();
    if (!newDiscMsg.trim()) return;
    const msg = {
      id: `msg-${Date.now()}`,
      sender: user?.full_name || "Member",
      avatar: user?.full_name?.charAt(0) || "M",
      body: newDiscMsg.trim(),
      time: new Date().toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' }),
    };
    const updated = [...discussionMessages, msg];
    localStorage.setItem(`wm_discussion_${activeTeam.id}`, JSON.stringify(updated));
    setDiscussionMessages(updated);
    setNewDiscMsg("");
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Navigation Tabs */}
      <div role="tablist" className="flex gap-2 border-b border-surface-border pb-px overflow-x-auto no-scrollbar">
        {[
          { id: "dashboard", label: "Dashboard", icon: <Layers className="w-4 h-4" /> },
          { id: "planning", label: "Planning & Timeline", icon: <CalendarDays className="w-4 h-4" /> },
          { id: "resources", label: "Knowledge & Resources", icon: <BookOpen className="w-4 h-4" /> },
          { id: "performance", label: "Performance & Reports", icon: <BarChart3 className="w-4 h-4" /> },
          { id: "discussion", label: "Discussion", icon: <FileText className="w-4 h-4" /> },
        ].map(tab => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "pb-3 px-4 text-sm font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 whitespace-nowrap",
              activeTab === tab.id 
                ? "border-brand text-brand" 
                : "border-transparent text-ink-subtle hover:text-ink hover:border-surface-border"
            )}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div className="min-h-[400px]">
        {/* TAB: DASHBOARD */}
        {activeTab === "dashboard" && (
          <div role="tabpanel" id="panel-dashboard" className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-6">
              
              {/* Department Objectives & Goals */}
              <div className="grid sm:grid-cols-2 gap-4">
                <Card className="border-brand/20 bg-brand/5 shadow-sm">
                  <CardHeader title="Department Objectives" icon={<Target className="w-4 h-4 text-brand" />} />
                  <CardBody className="pt-0">
                    <ul className="space-y-3">
                      {(activeTeam.objectives || ["Maintain high quality standards", "Deliver tasks on schedule"]).map((obj: string, i: number) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-ink-muted">
                          <CheckCircle className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </CardBody>
                </Card>
                <Card className="border-blue-500/20 bg-blue-500/5 shadow-sm">
                  <CardHeader title="Weekly Goals" icon={<Flag className="w-4 h-4 text-blue-500" />} />
                  <CardBody className="pt-0">
                    <ul className="space-y-3">
                      {(activeTeam.weekly_goals || []).length > 0 ? activeTeam.weekly_goals.map((goal: string, i: number) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-ink-muted">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                          <span>{goal}</span>
                        </li>
                      )) : (
                        <p className="text-sm text-ink-subtle italic">No weekly goals set.</p>
                      )}
                    </ul>
                  </CardBody>
                </Card>
              </div>

              {/* My Tasks */}
              <Card className="border-surface-border shadow-sm">
                <CardHeader title="My Assigned Tasks" description="Tasks requiring your attention." />
                <CardBody className="pt-0">
                  {tasks.filter(t => t.assignee_id === user?.id && t.team_id === activeTeam.id).length === 0 ? (
                    <EmptyState message="No tasks assigned to you right now." />
                  ) : (
                    <div className="space-y-3">
                      {tasks
                        .filter(t => t.assignee_id === user?.id && t.team_id === activeTeam.id)
                        .map((t) => (
                          <div key={t.id} className="p-5 rounded-2xl border border-surface-border bg-surface text-xs text-start space-y-3 hover:border-brand/40 transition-all shadow-sm">
                            <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                              <span className="font-bold text-ink text-base">{t.title}</span>
                              <Badge tone={t.status === "accepted" ? "success" : t.status === "submitted" ? "warning" : t.status === "in_progress" ? "info" : t.status === "revision" ? "danger" : "neutral"} className="uppercase text-[9px] font-bold tracking-wider px-2 py-1">
                                {t.status}
                              </Badge>
                            </div>
                            <p className="text-ink-muted text-sm leading-relaxed">{t.description}</p>
                            <div className="flex flex-col sm:flex-row justify-between sm:items-center text-xs text-ink-subtle pt-3 border-t border-surface-border/50 gap-3">
                              <span className="font-medium">Limit: {t.due_date ? new Date(t.due_date).toLocaleDateString() : "No limit"}</span>
                            </div>
                            {t.status !== "accepted" && (
                              <div className="flex gap-2 pt-3 justify-end border-t border-surface-border/50 mt-3">
                                {t.status === "assigned" && (
                                  <Button size="sm" onClick={() => updateTaskStatus(t.id, "in_progress")}>Start Task</Button>
                                )}
                                {t.status === "in_progress" && (
                                  <Button size="sm" variant="primary" href={`/tasks`}>Submit Work</Button>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  )}
                </CardBody>
              </Card>

            </div>

            <div className="space-y-6">
              {/* Quick Actions */}
              <Card className="border-surface-border shadow-sm">
                <CardHeader title="Quick Actions" icon={<Zap className="w-4 h-4 text-amber-500" />} />
                <CardBody className="pt-0 grid gap-2">
                  <Button variant="outline" className="w-full justify-start text-sm">📅 Schedule Meeting</Button>
                  <Button variant="outline" className="w-full justify-start text-sm">📝 Request Leave</Button>
                  <Button variant="outline" className="w-full justify-start text-sm">🙋 Request Help</Button>
                  <Button variant="outline" className="w-full justify-start text-sm">📊 View My Stats</Button>
                </CardBody>
              </Card>

              {/* Announcements */}
              <Card className="border-surface-border shadow-sm">
                <CardHeader title="Announcements" />
                <CardBody className="space-y-3 pt-0 max-h-[300px] overflow-y-auto no-scrollbar text-sm">
                  {announcements.length === 0 ? (
                    <p className="text-ink-subtle italic text-center py-4">No recent announcements.</p>
                  ) : (
                    announcements.map((ann) => (
                      <div key={ann.id} className="p-4 rounded-xl bg-surface border border-surface-border">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-bold text-ink">{ann.author}</span>
                          <span className="text-[10px] text-ink-subtle">{ann.date}</span>
                        </div>
                        <p className="text-ink-muted leading-relaxed">{ann.body}</p>
                      </div>
                    ))
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {/* TAB: PLANNING & TIMELINE */}
        {activeTab === "planning" && (
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-6">
              <Card className="border-surface-border shadow-sm">
                <CardHeader title="Activity Timeline" icon={<Clock className="w-4 h-4 text-brand" />} />
                <CardBody className="pt-0">
                  <div className="space-y-6 border-l-2 border-brand/20 ml-3 pl-6">
                    {(activeTeam.activity_timeline || []).map((act: any, i: number) => (
                      <div key={act.id || i} className="relative">
                        <div className="absolute -left-[31px] w-4 h-4 rounded-full bg-brand border-4 border-surface" />
                        <p className="text-sm font-bold text-ink">{act.event}</p>
                        <p className="text-xs text-ink-subtle mt-1">{new Date(act.date).toLocaleDateString()}</p>
                      </div>
                    ))}
                    {(!activeTeam.activity_timeline || activeTeam.activity_timeline.length === 0) && (
                      <p className="text-sm text-ink-subtle italic">No activity recorded yet.</p>
                    )}
                  </div>
                </CardBody>
              </Card>

              <div className="grid sm:grid-cols-2 gap-4">
                <Card className="border-surface-border shadow-sm">
                  <CardHeader title="Quarterly Goals" />
                  <CardBody className="pt-0">
                    <ul className="space-y-2 text-sm text-ink-muted list-disc list-inside">
                      {(activeTeam.quarterly_goals || []).length > 0 ? activeTeam.quarterly_goals.map((g: string, i: number) => (
                        <li key={i}>{g}</li>
                      )) : <li>No goals set.</li>}
                    </ul>
                  </CardBody>
                </Card>
                <Card className="border-surface-border shadow-sm">
                  <CardHeader title="Monthly Goals" />
                  <CardBody className="pt-0">
                    <ul className="space-y-2 text-sm text-ink-muted list-disc list-inside">
                      {(activeTeam.monthly_goals || []).length > 0 ? activeTeam.monthly_goals.map((g: string, i: number) => (
                        <li key={i}>{g}</li>
                      )) : <li>No goals set.</li>}
                    </ul>
                  </CardBody>
                </Card>
              </div>
            </div>

            <div className="space-y-6">
              <Card className="border-surface-border shadow-sm">
                <CardHeader title="Upcoming Meetings" />
                <CardBody className="pt-0 space-y-3">
                  {((meetings || []).filter(m => m.team_id === activeTeam.id)).length === 0 ? (
                    <p className="text-sm text-ink-subtle italic text-center py-4">No scheduled meetings.</p>
                  ) : (
                    (meetings || []).filter(m => m.team_id === activeTeam.id).map(m => (
                      <div key={m.id} className="p-3 rounded-xl border border-surface-border bg-surface">
                        <p className="font-bold text-sm text-ink">{m.title}</p>
                        <p className="text-xs text-ink-muted mt-1">{new Date(m.scheduled_at).toLocaleString()}</p>
                      </div>
                    ))
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {/* TAB: RESOURCES */}
        {activeTab === "resources" && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border-surface-border shadow-sm">
              <CardHeader title="Knowledge Base" />
              <CardBody className="pt-0 space-y-4">
                {knowledgeBase.length === 0 ? (
                  <EmptyState message="No knowledge base articles." />
                ) : (
                  knowledgeBase.map(item => (
                    <div key={item.id} className="p-4 rounded-xl border border-surface-border bg-surface shadow-sm">
                      <h4 className="font-bold text-sm text-ink">{item.title}</h4>
                      <p className="text-xs text-ink-muted mt-2 whitespace-pre-line">{item.body}</p>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>

            <div className="space-y-6">
              <Card className="border-surface-border shadow-sm">
                <CardHeader title="Learning Roadmap" />
                <CardBody className="pt-0">
                  <p className="text-sm text-ink-muted mb-4">Required courses for this department.</p>
                  <ul className="space-y-2">
                    {(activeTeam.learning_roadmap || []).length > 0 ? activeTeam.learning_roadmap.map((c: any, i: number) => (
                      <li key={i} className="flex justify-between items-center text-sm p-3 bg-surface border border-surface-border rounded-xl">
                        <span>{c.title}</span>
                        <Badge tone="info">Required</Badge>
                      </li>
                    )) : <li className="text-sm text-ink-subtle italic">No required courses.</li>}
                  </ul>
                </CardBody>
              </Card>

              <Card className="border-surface-border shadow-sm">
                <CardHeader title="Pinned Resources & Files" />
                <CardBody className="pt-0 space-y-2">
                  {(activeTeam.pinned_resources || []).length > 0 ? activeTeam.pinned_resources.map((r: any, i: number) => (
                    <a key={i} href={r.url} target="_blank" className="block p-3 text-sm font-medium text-brand hover:underline bg-surface border border-surface-border rounded-xl">
                      🔗 {r.title}
                    </a>
                  )) : <p className="text-sm text-ink-subtle italic">No pinned resources.</p>}
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {/* TAB: PERFORMANCE */}
        {activeTab === "performance" && (
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <Card className="border-surface-border shadow-sm text-center">
                  <CardBody className="py-6">
                    <span className="block text-3xl font-bold text-ink mb-1">{completionRate}%</span>
                    <span className="text-xs text-ink-subtle font-bold uppercase tracking-wider">Completion Rate</span>
                  </CardBody>
                </Card>
                <Card className="border-surface-border shadow-sm text-center">
                  <CardBody className="py-6">
                    <span className="block text-3xl font-bold text-ink mb-1">{teamTasks.length}</span>
                    <span className="text-xs text-ink-subtle font-bold uppercase tracking-wider">Total Tasks</span>
                  </CardBody>
                </Card>
                <Card className="border-surface-border shadow-sm text-center">
                  <CardBody className="py-6">
                    <span className="block text-3xl font-bold text-ink mb-1">{teamMembers.length}</span>
                    <span className="text-xs text-ink-subtle font-bold uppercase tracking-wider">Active Members</span>
                  </CardBody>
                </Card>
              </div>

              <Card className="border-surface-border shadow-sm">
                <CardHeader title="Key Performance Indicators (KPIs)" />
                <CardBody className="pt-0 grid gap-3 sm:grid-cols-2">
                  {(activeTeam.kpis || []).map((kpi: string, i: number) => (
                    <div key={i} className="p-4 rounded-xl border border-surface-border bg-surface text-sm font-medium text-ink">
                      {kpi}
                    </div>
                  ))}
                  {(!activeTeam.kpis || activeTeam.kpis.length === 0) && (
                    <p className="text-sm text-ink-subtle col-span-full">No KPIs defined.</p>
                  )}
                </CardBody>
              </Card>
            </div>
            
            <div className="space-y-6">
              <Card className="border-surface-border shadow-sm">
                <CardHeader title="Department Reports" />
                <CardBody className="pt-0 space-y-2">
                  {(activeTeam.reports || []).length > 0 ? activeTeam.reports.map((rep: any, i: number) => (
                    <div key={i} className="p-3 border border-surface-border rounded-xl text-sm">
                      <p className="font-bold">{rep.title}</p>
                      <p className="text-xs text-ink-muted mt-1">{rep.date}</p>
                    </div>
                  )) : <p className="text-sm text-ink-subtle italic">No reports generated yet.</p>}
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {/* TAB: DISCUSSION */}
        {activeTab === "discussion" && (
          <Card className="border-surface-border shadow-sm max-w-4xl mx-auto">
            <CardHeader title="Team Discussion Board" description="Communicate openly with your department." />
            <CardBody className="space-y-4 pt-0">
              <div className="space-y-4 min-h-[400px] max-h-[500px] overflow-y-auto border border-surface-border rounded-2xl p-4 bg-surface-subtle/30 text-sm shadow-inner no-scrollbar">
                {discussionMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-ink-subtle opacity-70 mt-20">
                    <span className="text-5xl mb-4">💬</span>
                    <p className="italic font-medium">No messages. Start the discussion!</p>
                  </div>
                ) : (
                  discussionMessages.map((msg) => (
                    <div key={msg.id} className="flex gap-3 text-start items-start group">
                      <div className="h-10 w-10 rounded-full bg-brand/10 text-brand flex items-center justify-center font-bold shrink-0 text-sm shadow-sm">
                        {msg.avatar}
                      </div>
                      <div className="p-3.5 rounded-2xl rounded-tl-sm bg-surface border border-surface-border max-w-lg space-y-1.5 shadow-sm group-hover:border-brand/30 transition-colors">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-ink text-xs">{msg.sender}</span>
                          <span className="text-[10px] text-ink-subtle font-mono">{msg.time}</span>
                        </div>
                        <p className="text-ink-muted leading-relaxed whitespace-pre-line text-sm">{msg.body}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handlePostDiscussion} className="flex gap-3 bg-surface p-2 rounded-2xl border border-surface-border shadow-sm focus-within:border-brand/50 transition-colors">
                <input
                  type="text"
                  required
                  value={newDiscMsg}
                  onChange={(e) => setNewDiscMsg(e.target.value)}
                  placeholder="Type message for the team..."
                  className="flex-1 bg-transparent px-3 py-2 text-sm text-ink focus:outline-none"
                />
                <Button type="submit" variant="primary" className="shadow-sm rounded-xl px-6">
                  Send
                </Button>
              </form>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
}
