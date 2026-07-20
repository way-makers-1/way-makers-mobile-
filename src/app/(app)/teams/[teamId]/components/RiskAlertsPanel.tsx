import { cn } from "@/lib/utils/cn";

interface RiskAlertsPanelProps {
  riskAlerts: {
    member: any;
    isOverloaded: boolean;
    isInactive: boolean;
    activeCount: number;
  }[];
}

export function RiskAlertsPanel({ riskAlerts }: RiskAlertsPanelProps) {
  if (riskAlerts.length === 0) return null;

  return (
    <div className="relative overflow-hidden bg-danger/5 border border-danger/20 p-5 rounded-2xl text-start shadow-sm mb-6 group">
      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
        <svg className="w-24 h-24 text-danger" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L1 21h22L12 2zm1 14h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>
      </div>
      
      <div className="relative z-10 space-y-4">
        <h3 className="text-sm font-bold text-danger flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-danger"></span>
          </span>
          Team Workload & Risk Alerts
        </h3>
        
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {riskAlerts.map(({ member, isOverloaded, isInactive, activeCount }) => (
            <div key={member.id} className="p-3 bg-surface/80 backdrop-blur-sm border border-danger/20 rounded-xl flex items-center gap-3 text-xs transition-transform hover:-translate-y-1 hover:shadow-sm">
              <div className="h-10 w-10 rounded-full bg-danger/10 text-danger flex items-center justify-center font-bold shrink-0">
                {member.full_name?.charAt(0) || "M"}
              </div>
              <div className="flex-1 min-w-0">
                <strong className="text-ink truncate block">{member.full_name}</strong>
                <div className="flex flex-col gap-0.5 mt-1">
                  {isOverloaded && (
                    <span className="text-[10px] text-danger font-medium flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      Overloaded ({activeCount} active tasks)
                    </span>
                  )}
                  {isInactive && (
                    <span className="text-[10px] text-warning font-medium flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      Low reliability score ({(member.reliability_score || 100)}%)
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
