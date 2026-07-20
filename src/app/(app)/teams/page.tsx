"use client";

import { useI18n } from "@/components/providers/I18nProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { useStore } from "@/components/providers/StoreProvider";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/components/providers/AuthProvider";
import { useMemo, useState } from "react";
import { Search, Users, CheckCircle, TrendingUp, ShieldAlert, Zap, Building2, Briefcase } from "lucide-react";

export default function TeamsPage() {
  const { t } = useI18n();
  const { teams, users, tasks } = useStore();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const userRole = user?.role || "employee";
  const userTeamId = user?.team_id || null;

  const visibleTeams = useMemo(() => {
    let filtered = teams;
    if (!user) {
      filtered = teams.filter((t) => t.id !== "team-administration");
    } else {
      const canSeeManagement =
        ["owner", "super_admin", "admin", "team_lead"].includes(user.role || "") ||
        user.team_id === "team-administration";
      if (!canSeeManagement) {
        filtered = teams.filter((t) => t.id !== "team-administration");
      }
    }
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(t => 
        t.name.toLowerCase().includes(q) || 
        t.description.toLowerCase().includes(q) ||
        t.code?.toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [teams, user, searchQuery]);

  const departments = visibleTeams.filter(t => t.id === "team-administration" || t.name.includes("Department"));
  const operations = visibleTeams.filter(t => t.id !== "team-administration" && !t.name.includes("Department"));

  const isAdmin = ["owner", "admin", "super_admin"].includes(userRole);

  const renderTeamCard = (team: any, idx: number) => {
    const membersCount = users.filter((u) => u.team_id === team.id).length;
    const completedTasks = tasks.filter((t) => t.team_id === team.id && t.status === "accepted").length;
    const isMyTeam = team.id === userTeamId;
    const delay = (idx % 10) * 50;
    
    return (
      <Card
        key={team.id}
        as="article"
        aria-labelledby={`team-name-${team.id}`}
        className={`group relative overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:shadow-brand/10 hover:-translate-y-1 animate-in fade-in slide-in-from-bottom-4 ${isMyTeam ? "border-brand/50 bg-brand/5" : "border-surface-border/60 bg-surface/60 hover:bg-surface hover:border-brand/30"} backdrop-blur-xl`}
        style={{ animationDelay: `${delay}ms` }}
      >
        {isMyTeam && (
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-brand to-blue-500" />
        )}
        <div className="p-6 border-b border-surface-border/40">
          <div className="flex justify-between items-start mb-4">
            <div aria-hidden="true" className="w-12 h-12 rounded-2xl bg-surface border border-surface-border flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
              <span className="text-xl font-bold text-brand">{team.code || team.icon || team.name.substring(0, 2).toUpperCase()}</span>
            </div>
            {isMyTeam && (
              <Badge tone="success" className="text-[10px] uppercase tracking-wider font-bold animate-pulse">
                My Base
              </Badge>
            )}
          </div>
          <h3 id={`team-name-${team.id}`} className="font-bold text-ink text-lg leading-tight group-hover:text-brand transition-colors">
            {team.name}
          </h3>
          <p className="text-xs text-ink-muted mt-2 line-clamp-2 min-h-[32px]">
            {team.description}
          </p>
        </div>
        
        <CardBody className="p-6 pt-4 flex-1 flex flex-col justify-between bg-surface/20">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-surface/50 border border-surface-border/30">
              <div className="flex items-center gap-1 text-ink-subtle">
                <Users className="w-3.5 h-3.5" />
                <span className="text-[10px] uppercase font-semibold tracking-wider">Members</span>
              </div>
              <span className="font-bold text-ink text-lg">{membersCount}</span>
            </div>
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-surface/50 border border-surface-border/30">
              <div className="flex items-center gap-1 text-ink-subtle">
                <CheckCircle className="w-3.5 h-3.5 text-green-500/70" />
                <span className="text-[10px] uppercase font-semibold tracking-wider">Output</span>
              </div>
              <span className="font-bold text-ink text-lg">{completedTasks}</span>
            </div>
          </div>

          <Button
            href={`/teams/${team.id}`}
            fullWidth
            size="sm"
            variant={isMyTeam ? "primary" : "outline"}
            aria-label={`Enter Operations Center for ${team.name}`}
            className={!isMyTeam ? "group-hover:bg-brand group-hover:text-white group-hover:border-brand transition-colors" : ""}
          >
            Operations Center <Zap aria-hidden="true" className="w-3.5 h-3.5 ml-1" />
          </Button>
        </CardBody>
      </Card>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand/10 via-surface to-brand/5 p-8 border border-brand/20 shadow-lg shadow-brand/5">
        <div className="absolute top-0 right-0 -mt-16 -mr-16 h-64 w-64 rounded-full bg-brand/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 -mb-16 -ml-16 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
        
        <div className="relative z-10">
          <PageHeader
            title="Organizational Structure"
            description="Explore Way Makers 5.0 operational departments and executing teams."
            breadcrumbs={[{ label: "Organization" }]}
          />
          
          <div className="mt-8 flex flex-col sm:flex-row gap-4 items-center max-w-xl">
            <div className="relative w-full group">
              <Search aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-subtle group-focus-within:text-brand transition-colors" />
              <input 
                type="text" 
                id="team-search"
                aria-label="Search departments by name or code"
                placeholder="Search teams..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-surface/80 backdrop-blur-md border border-surface-border rounded-full py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all shadow-sm"
              />
            </div>
            {isAdmin && (
              <Badge tone="info" className="whitespace-nowrap px-4 py-2 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-600 backdrop-blur-md flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                Governance Active
              </Badge>
            )}
          </div>
        </div>
      </div>

      {visibleTeams.length === 0 && (
        <div className="col-span-full py-24 text-center text-ink-subtle border border-dashed border-surface-border rounded-3xl bg-surface/30 backdrop-blur-sm">
          <div className="w-16 h-16 bg-surface-border/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-ink-muted" />
          </div>
          <p className="text-lg font-semibold mb-2 text-ink">
            No departments found.
          </p>
        </div>
      )}

      {departments.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-surface-border pb-2">
            <Building2 className="text-brand w-5 h-5" />
            <h2 className="text-xl font-bold text-ink">Administrative Departments</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {departments.map(renderTeamCard)}
          </div>
        </div>
      )}

      {operations.length > 0 && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center gap-2 border-b border-surface-border pb-2">
            <Briefcase className="text-blue-500 w-5 h-5" />
            <h2 className="text-xl font-bold text-ink">Operational Teams</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {operations.map(renderTeamCard)}
          </div>
        </div>
      )}
    </div>
  );
}
