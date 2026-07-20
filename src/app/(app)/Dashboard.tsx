"use client";

import { useAuth } from "@/components/providers/AuthProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  TasksIcon,
  BellIcon,
  TeamsIcon,
  LearningIcon,
  CalendarIcon,
  TrendUpIcon,
  AwardIcon,
} from "@/components/ui/Icon";

/**
 * Root Page (/) — Way Makers 5.0 Cockpit
 * Acts as a focused command center indicating "Where am I?", "What should I do?", and "What comes next?".
 * Removes all heavy feeds in favor of singular metrics with deep links.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const { tasks, notifications, meetings } = useStore();

  const name = user?.full_name || "Member";

  // 1. Tasks Metrics
  const myTasks = tasks.filter(
    (t) => t.assignee_id === user?.id && t.status !== "accepted"
  );
  
  const tasksDueToday = myTasks.filter((t) => {
    if (!t.due_date) return false;
    const due = new Date(t.due_date);
    const today = new Date();
    return due.toDateString() === today.toDateString();
  }).length;

  // 2. Unread Notifications
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  // 3. Upcoming Meetings
  const upcomingMeetings = meetings.filter((m: any) => {
    if (!m.scheduled_at) return false;
    return new Date(m.scheduled_at) > new Date();
  }).length;

  // 4. Commitment/Reliability Metrics (Placeholder logic until engine is built)
  const commitmentScore = user?.commitment_score ?? 100;
  const lifecycleStatus = user?.lifecycle_status || "Trial Member";
  const personalProgress = user?.learning_completion_rate ?? 0;
  const teamProgress = 88; // Example team progress

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Cockpit Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-surface-border pb-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-brand-fg font-extrabold text-lg shadow-sm">
            W
          </span>
          <div className="text-start leading-tight">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Platform Cockpit
            </h1>
            <p className="text-xs text-ink-muted leading-relaxed">
              {`Welcome back, ${name} — Status: ${lifecycleStatus}`}
            </p>
          </div>
        </div>
      </div>

      {/* Primary Action Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Active Tasks */}
        <Card>
          <CardHeader
            title="Active Tasks"
            icon={<TasksIcon size={18} className="text-brand" />}
            className="pb-2"
          />
          <CardBody className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-ink">{myTasks.length}</span>
              <span className="text-sm text-ink-muted">pending</span>
            </div>
            <div className="pt-2">
              <Button href="/tasks" variant="outline" size="sm" fullWidth>
                Open Action Items &rarr;
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Due Today */}
        <Card>
          <CardHeader
            title="Due Today"
            icon={<TasksIcon size={18} className="text-warning" />}
            action={tasksDueToday > 0 ? <Badge tone="danger">Urgent</Badge> : null}
            className="pb-2"
          />
          <CardBody className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className={`text-4xl font-extrabold ${tasksDueToday > 0 ? 'text-destructive' : 'text-ink'}`}>
                {tasksDueToday}
              </span>
              <span className="text-sm text-ink-muted">tasks</span>
            </div>
            <div className="pt-2">
              <Button href="/tasks" variant="outline" size="sm" fullWidth>
                Open Action Items &rarr;
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Unread Notifications */}
        <Card>
          <CardHeader
            title="Alerts"
            icon={<BellIcon size={18} className="text-brand" />}
            action={unreadNotifications > 0 ? <Badge tone="brand">{unreadNotifications} New</Badge> : null}
            className="pb-2"
          />
          <CardBody className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-ink">{unreadNotifications}</span>
              <span className="text-sm text-ink-muted">unread</span>
            </div>
            <div className="pt-2">
              <Button href="/notifications" variant="outline" size="sm" fullWidth>
                Open Alerts &rarr;
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Upcoming Meetings */}
        <Card>
          <CardHeader
            title="Meetings"
            icon={<CalendarIcon size={18} className="text-brand" />}
            className="pb-2"
          />
          <CardBody className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-ink">{upcomingMeetings}</span>
              <span className="text-sm text-ink-muted">scheduled</span>
            </div>
            <div className="pt-2">
              <Button href="/meetings" variant="outline" size="sm" fullWidth>
                Open Meetings &rarr;
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Progress & Commitment Metrics */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Commitment Score */}
        <Card>
          <CardHeader
            title="Commitment Score"
            icon={<AwardIcon size={18} className="text-warning" />}
            className="pb-2"
          />
          <CardBody className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-ink">{commitmentScore}%</span>
              <span className="text-sm text-ink-muted">commitment</span>
            </div>
            <div className="pt-2">
              <Button href="/profile" variant="outline" size="sm" fullWidth>
                Open Profile &rarr;
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Personal Learning Progress */}
        <Card>
          <CardHeader
            title="Learning Progress"
            icon={<LearningIcon size={18} className="text-brand" />}
            className="pb-2"
          />
          <CardBody className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-ink">{personalProgress}%</span>
              <span className="text-sm text-ink-muted">completion</span>
            </div>
            <div className="pt-2">
              <Button href="/learning" variant="outline" size="sm" fullWidth>
                Open Training Center &rarr;
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Team Progress */}
        <Card>
          <CardHeader
            title="Team Health"
            icon={<TeamsIcon size={18} className="text-brand" />}
            action={user?.team_id ? <Badge tone="info">Active</Badge> : <Badge tone="neutral">No Team</Badge>}
            className="pb-2"
          />
          <CardBody className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-ink">{user?.team_id ? `${teamProgress}%` : 'N/A'}</span>
              <span className="text-sm text-ink-muted">velocity</span>
            </div>
            <div className="pt-2">
              <Button href="/teams" variant="outline" size="sm" fullWidth>
                Open Operations Center &rarr;
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
      
    </div>
  );
}
