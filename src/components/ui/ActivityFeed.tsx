"use client";

import { useStore } from "@/components/providers/StoreProvider";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";

export function ActivityFeed() {
  const { ledger, tasks } = useStore();

  // Combine ledger coin entries and completed tasks as events
  const events: { id: string; title: string; category: string; time: string; icon: string }[] = [];

  // 1. Add coins ledger entries
  ledger.slice(0, 5).forEach((entry) => {
    let icon = "🪙";
    let cat = "Coins";
    if (entry.source_type === "task_completed") {
      icon = "[LIST]";
      cat = "Task";
    } else if (entry.source_type === "lesson_completed") {
      icon = "[LIB]";
      cat = "Learning";
    }

    events.push({
      id: entry.id,
      title: entry.note || `Earned ${entry.amount} coins`,
      category: cat,
      time: new Date(entry.created_at).toLocaleDateString(),
      icon,
    });
  });

  // 2. Add completed tasks
  tasks.filter(t => t.status === "accepted").slice(0, 3).forEach((task) => {
    events.push({
      id: `task-evt-${task.id}`,
      title: `Completed task: ${task.title}`,
      category: "Task",
      time: task.completed_at ? new Date(task.completed_at).toLocaleDateString() : new Date().toLocaleDateString(),
      icon: "[OK]",
    });
  });

  // Sort by date descending
  events.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  return (
    <Card>
      <CardHeader
        title="Live Activity Feed"
      />
      <CardBody className="space-y-4">
        {events.length === 0 ? (
          <p className="text-xs text-ink-subtle italic text-center py-6">
            No activities logged yet.
          </p>
        ) : (
          <ul className="space-y-4 text-start" role="list">
            {events.slice(0, 5).map((evt) => (
              <li key={evt.id} className="flex gap-3 items-start text-xs border-b border-surface-border/50 pb-3 last:border-0 last:pb-0">
                <span className="text-lg shrink-0" aria-hidden="true">{evt.icon}</span>
                <div className="min-w-0 flex-1 leading-relaxed">
                  <div className="flex justify-between items-center mb-0.5">
                    <Badge tone="info" className="text-[9px] px-1 py-0 h-4">
                      {evt.category}
                    </Badge>
                    <span className="text-[10px] text-ink-subtle">{evt.time}</span>
                  </div>
                  <p className="text-ink font-medium">{evt.title}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
