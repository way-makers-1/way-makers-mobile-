import { cn } from "@/lib/utils/cn";

interface TeamStatsGridProps {
  memberCount: number;
  capacity: number;
  completedTasksCount: number;
  totalTasksCount: number;
  teamCoins: number;
  avgCommitment: number;
}

export function TeamStatsGrid({
  memberCount,
  capacity,
  completedTasksCount,
  totalTasksCount,
  teamCoins,
  avgCommitment,
}: TeamStatsGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Members Stat */}
      <div className="relative overflow-hidden rounded-2xl bg-surface p-5 border border-surface-border shadow-sm group hover:border-brand/30 hover:shadow-md transition-all">
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
          <svg className="w-16 h-16 text-brand" fill="currentColor" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
        </div>
        <div className="relative z-10 flex flex-col gap-1">
          <span className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">Active Members</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-ink">{memberCount}</span>
            <span className="text-sm font-medium text-ink-muted">/ {capacity || 10}</span>
          </div>
          <div className="w-full bg-surface-border h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-brand h-full rounded-full transition-all" style={{ width: `${Math.min((memberCount / (capacity || 10)) * 100, 100)}%` }}></div>
          </div>
        </div>
      </div>

      {/* Completion Rate Stat */}
      <div className="relative overflow-hidden rounded-2xl bg-surface p-5 border border-surface-border shadow-sm group hover:border-brand/30 hover:shadow-md transition-all">
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
          <svg className="w-16 h-16 text-brand" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
        </div>
        <div className="relative z-10 flex flex-col gap-1">
          <span className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">Tasks Completed</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-ink">{completedTasksCount}</span>
            <span className="text-sm font-medium text-ink-muted">/ {totalTasksCount}</span>
          </div>
          <div className="w-full bg-surface-border h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-success h-full rounded-full transition-all" style={{ width: `${Math.min(totalTasksCount > 0 ? (completedTasksCount / totalTasksCount) * 100 : 0, 100)}%` }}></div>
          </div>
        </div>
      </div>

      {/* Coins Stat */}
      <div className="relative overflow-hidden rounded-2xl bg-surface p-5 border border-surface-border shadow-sm group hover:border-brand/30 hover:shadow-md transition-all">
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
          <svg className="w-16 h-16 text-warning" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
        </div>
        <div className="relative z-10 flex flex-col gap-1">
          <span className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">KPI Targets</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-warning">{teamCoins.toLocaleString()}</span>
            <span className="text-sm font-medium text-ink-muted">pts</span>
          </div>
        </div>
      </div>

      {/* Reliability Stat */}
      <div className="relative overflow-hidden rounded-2xl bg-surface p-5 border border-surface-border shadow-sm group hover:border-brand/30 hover:shadow-md transition-all">
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
          <svg className="w-16 h-16 text-success" fill="currentColor" viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
        </div>
        <div className="relative z-10 flex flex-col gap-1">
          <span className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">Avg Commitment</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-ink">{avgCommitment}%</span>
          </div>
          <div className="w-full bg-surface-border h-1.5 rounded-full mt-3 overflow-hidden">
            <div className={cn("h-full rounded-full transition-all", avgCommitment >= 90 ? "bg-success" : avgCommitment >= 75 ? "bg-warning" : "bg-danger")} style={{ width: `${avgCommitment}%` }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}
