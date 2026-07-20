"use client";

import { useStore } from "@/components/providers/StoreProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Settings, Users, CheckCircle, Clock, ShieldAlert, BarChart3, Edit, Zap } from "lucide-react";
import { useState } from "react";
import { Input, Textarea } from "@/components/ui/Input";
import { cn } from "@/lib/utils/cn";

interface LeaderWorkspaceProps {
  activeTeam: any;
  teamTasks: any[];
  completedTasks: any[];
  teamMembers: any[];
  avgCommitment: number;
  riskAlerts: any[];
  announcements: any[];
  setAnnouncements: (anns: any[]) => void;
  submissionsMap: Record<string, any>;
}

export function LeaderWorkspace({
  activeTeam,
  teamTasks,
  completedTasks,
  teamMembers,
  avgCommitment,
  riskAlerts,
  announcements,
  setAnnouncements,
  submissionsMap,
}: LeaderWorkspaceProps) {
  const { updateTaskStatus } = useStore();
  const [activeTab, setActiveTab] = useState<"overview" | "members" | "settings">("overview");

  return (
    <div className="space-y-6 animate-fade-in">
      <div role="tablist" className="flex gap-4 border-b border-surface-border pb-px overflow-x-auto no-scrollbar">
        <button role="tab" aria-selected={activeTab === "overview"} onClick={() => setActiveTab("overview")} className={cn("pb-3 px-4 text-sm font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-2", activeTab === "overview" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink hover:border-surface-border")}>
          <BarChart3 className="w-4 h-4" /> Overview
        </button>
        <button role="tab" aria-selected={activeTab === "members"} onClick={() => setActiveTab("members")} className={cn("pb-3 px-4 text-sm font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-2", activeTab === "members" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink hover:border-surface-border")}>
          <Users className="w-4 h-4" /> Team Members
        </button>
        <button role="tab" aria-selected={activeTab === "settings"} onClick={() => setActiveTab("settings")} className={cn("pb-3 px-4 text-sm font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-2", activeTab === "settings" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink hover:border-surface-border")}>
          <Settings className="w-4 h-4" /> Workspace Settings
        </button>
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <div className="grid sm:grid-cols-3 gap-4">
              <Card className="border-brand/30 bg-brand/5 shadow-sm text-center">
                <CardBody className="py-6">
                  <span className="block text-3xl font-bold text-ink mb-1">{teamTasks.length}</span>
                  <span className="text-xs text-ink-subtle font-bold uppercase tracking-wider">Total Tasks</span>
                </CardBody>
              </Card>
              <Card className="border-green-500/30 bg-green-500/5 shadow-sm text-center">
                <CardBody className="py-6">
                  <span className="block text-3xl font-bold text-ink mb-1">{completedTasks.length}</span>
                  <span className="text-xs text-ink-subtle font-bold uppercase tracking-wider">Completed Tasks</span>
                </CardBody>
              </Card>
              <Card className="border-amber-500/30 bg-amber-500/5 shadow-sm text-center">
                <CardBody className="py-6">
                  <span className="block text-3xl font-bold text-ink mb-1">{teamTasks.filter(t => t.status === 'submitted').length}</span>
                  <span className="text-xs text-ink-subtle font-bold uppercase tracking-wider">Pending Review</span>
                </CardBody>
              </Card>
            </div>

            <Card className="border-surface-border shadow-sm">
              <CardHeader title="Tasks Pending Review" description="Submitted work awaiting leader approval." />
              <CardBody className="pt-0">
                {teamTasks.filter(t => t.status === 'submitted').length === 0 ? (
                  <p className="text-ink-subtle italic py-8 text-center bg-surface-subtle/50 rounded-2xl">No tasks pending review.</p>
                ) : (
                  <div className="space-y-4">
                    {teamTasks.filter(t => t.status === 'submitted').map(task => {
                      const assignee = teamMembers.find(m => m.id === task.assignee_id);
                      return (
                        <div key={task.id} className="p-4 rounded-xl border border-warning/30 bg-warning/5 shadow-sm flex flex-col sm:flex-row justify-between gap-4 sm:items-center">
                          <div>
                            <p className="font-bold text-ink">{task.title}</p>
                            <p className="text-sm text-ink-muted mt-1">Submitted by {assignee?.full_name || 'Unknown'}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => updateTaskStatus(task.id, 'accepted')} className="bg-success text-white border-success hover:bg-success/90 shadow-sm">
                              <CheckCircle className="w-4 h-4 mr-1" /> Accept
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => updateTaskStatus(task.id, 'revision')}>
                              Request Revision
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-danger/30 bg-danger/5 shadow-sm">
              <CardHeader title="Risk Alerts" icon={<ShieldAlert className="w-4 h-4 text-danger" />} />
              <CardBody className="pt-0 space-y-3">
                {riskAlerts.length === 0 ? (
                  <p className="text-ink-subtle italic text-sm">No critical risks identified.</p>
                ) : (
                  riskAlerts.map((risk, i) => (
                    <div key={i} className="p-3 bg-surface border border-danger/20 rounded-xl">
                      <p className="font-bold text-sm text-ink">{risk.member.full_name}</p>
                      <ul className="list-disc list-inside text-xs text-danger font-medium mt-1">
                        {risk.isOverloaded && <li>Overloaded ({risk.activeCount} active tasks)</li>}
                        {risk.isInactive && <li>Low reliability ({risk.member.reliability_score}%)</li>}
                      </ul>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>

            <Card className="border-surface-border shadow-sm">
              <CardHeader title="Leader Quick Actions" icon={<Zap className="w-4 h-4 text-amber-500" />} />
              <CardBody className="pt-0 grid gap-2">
                <Button variant="primary" href="/tasks?modal=new" className="w-full text-sm shadow-sm">Assign New Task</Button>
                <Button variant="outline" href="/meetings" className="w-full text-sm">Schedule Meeting</Button>
                <Button variant="outline" className="w-full text-sm">Post Announcement</Button>
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "members" && (
        <Card className="border-surface-border shadow-sm">
          <CardHeader title="Team Members List" description="Manage department personnel and track individual performance." />
          <CardBody className="pt-0">
            <div className="overflow-x-auto rounded-2xl border border-surface-border">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-surface-subtle text-ink-subtle font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-4 border-b border-surface-border">Member</th>
                    <th className="p-4 border-b border-surface-border text-center">Role</th>
                    <th className="p-4 border-b border-surface-border text-center">Reliability</th>
                    <th className="p-4 border-b border-surface-border text-center">Coins</th>
                    <th className="p-4 border-b border-surface-border text-center">Active Tasks</th>
                    <th className="p-4 border-b border-surface-border text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border bg-surface/50">
                  {teamMembers.map(m => {
                    const activeCount = teamTasks.filter(t => t.assignee_id === m.id && t.status !== 'accepted').length;
                    return (
                      <tr key={m.id} className="hover:bg-surface transition-colors">
                        <td className="p-4 font-bold text-ink">{m.full_name}</td>
                        <td className="p-4 text-center">
                          <Badge tone={m.role === 'team_lead' ? 'info' : 'neutral'} className="text-[10px]">{m.role}</Badge>
                        </td>
                        <td className="p-4 text-center font-mono font-bold text-ink">
                          <span className={m.reliability_score < 70 ? 'text-danger' : 'text-success'}>
                            {m.reliability_score || 100}%
                          </span>
                        </td>
                        <td className="p-4 text-center font-mono text-warning font-bold">🪙 {m.coins_balance || 0}</td>
                        <td className="p-4 text-center font-mono font-bold">{activeCount}</td>
                        <td className="p-4 text-right">
                          <Button size="sm" variant="outline" className="text-xs px-3">View Profile</Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}

      {activeTab === "settings" && (
        <Card className="border-surface-border shadow-sm max-w-3xl">
          <CardHeader title="Workspace Configuration" description="Manage department metadata, visibility, and rules." />
          <CardBody className="pt-0 space-y-6 text-sm">
            <div className="space-y-4 bg-surface p-5 rounded-2xl border border-surface-border">
              <h3 className="font-bold text-ink uppercase tracking-wider text-xs">General Information</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Department Name" defaultValue={activeTeam.name} />
                <Input label="Department Code" defaultValue={activeTeam.code || ""} placeholder="e.g. ENG" />
              </div>
              <Textarea label="Department Mission" defaultValue={activeTeam.mission || ""} rows={3} />
              <div className="grid sm:grid-cols-2 gap-4">
                <Textarea label="Internal Rules" defaultValue={(activeTeam.internal_rules || []).join('\n')} rows={3} placeholder="One rule per line" />
                <Textarea label="Required Skills" defaultValue={(activeTeam.required_skills || []).join('\n')} rows={3} placeholder="One skill per line" />
              </div>
            </div>

            <div className="space-y-4 bg-surface p-5 rounded-2xl border border-surface-border">
              <h3 className="font-bold text-ink uppercase tracking-wider text-xs">Settings & Visibility</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-ink-subtle mb-2">Recruitment Status</label>
                  <select className="w-full bg-surface-subtle border border-surface-border rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand">
                    <option value="open">Open (Accepting Members)</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-subtle mb-2">Visibility</label>
                  <select className="w-full bg-surface-subtle border border-surface-border rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand">
                    <option value="public">Public (Visible to all)</option>
                    <option value="private">Private (Hidden)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button variant="primary" className="shadow-sm">Save Configuration</Button>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
