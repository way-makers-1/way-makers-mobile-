import { PageHeader } from "@/components/ui/PageHeader";
import { cn } from "@/lib/utils/cn";
import { Badge } from "@/components/ui/Badge";
import { Target, ShieldAlert, CheckCircle, Activity } from "lucide-react";

interface TeamHeaderProps {
  activeTeam: any;
  isLead: boolean;
  viewMode: "member" | "leader";
  setViewMode: (mode: "member" | "leader") => void;
}

export function TeamHeader({ activeTeam, isLead, viewMode, setViewMode }: TeamHeaderProps) {
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand/10 via-surface to-brand/5 border border-brand/20 p-8 shadow-lg shadow-brand/5 animate-in fade-in slide-in-from-bottom-4 duration-700">
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-brand/10 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 rounded-full bg-blue-500/10 blur-3xl pointer-events-none"></div>
        
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-medium text-brand">
              <span className="opacity-70 hover:opacity-100 transition-opacity cursor-pointer">Team Spaces</span>
              <span className="opacity-50">/</span>
              <span className="font-semibold">{activeTeam.name}</span>
            </div>
            
            <div className="flex items-center gap-2">
              <Badge tone="info" className="uppercase tracking-wider font-bold">
                {activeTeam.code || activeTeam.icon || "DEPT"}
              </Badge>
              <Badge tone={activeTeam.health_status === "healthy" ? "success" : "warning"} className="uppercase tracking-wider font-bold flex items-center gap-1">
                <Activity className="w-3 h-3" /> {activeTeam.health_status || "Unknown"}
              </Badge>
            </div>
          </div>

          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight flex items-center gap-3">
              {activeTeam.name}
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-ink-muted leading-relaxed mt-2">
              {activeTeam.description}
            </p>
          </div>

          {activeTeam.mission && (
            <div className="mt-6 p-4 bg-surface/50 backdrop-blur-md rounded-2xl border border-surface-border inline-block max-w-3xl">
              <div className="flex items-start gap-3">
                <Target className="w-5 h-5 text-brand mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-ink mb-1 uppercase tracking-wider">Department Mission</h4>
                  <p className="text-sm text-ink-muted italic leading-relaxed">"{activeTeam.mission}"</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {isLead && (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-surface/60 backdrop-blur-xl border border-surface-border p-4 rounded-2xl shadow-sm gap-4 transition-all hover:bg-surface hover:border-brand/30 animate-in fade-in">
          <div>
            <span className="block font-bold text-sm text-ink flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand"></span>
              </span>
              Supervisor Console
            </span>
            <span className="block text-xs text-ink-muted mt-1">
              Toggle between team overview control panel and normal workspace.
            </span>
          </div>
          <div className="flex gap-2 w-full sm:w-auto bg-surface-subtle p-1 rounded-xl border border-surface-border">
            <button
              onClick={() => setViewMode("leader")}
              className={cn(
                "flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                viewMode === "leader"
                  ? "bg-surface text-brand shadow-sm border border-surface-border"
                  : "text-ink-subtle hover:text-ink hover:bg-surface/50"
              )}
            >
              Leader View
            </button>
            <button
              onClick={() => setViewMode("member")}
              className={cn(
                "flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                viewMode === "member"
                  ? "bg-surface text-brand shadow-sm border border-surface-border"
                  : "text-ink-subtle hover:text-ink hover:bg-surface/50"
              )}
            >
              Member View
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
