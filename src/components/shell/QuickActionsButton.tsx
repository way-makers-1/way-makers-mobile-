"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea, Select } from "@/components/ui/Input";
import { TasksIcon, BellIcon } from "@/components/ui/Icon";

export function QuickActionsButton() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { createTask, users } = useStore();

  const [isOpen, setIsOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<"task" | "announcement" | null>(null);

  // Form states
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssigneeId, setTaskAssigneeId] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskCoins, setTaskCoins] = useState("100");

  const [announcementBody, setAnnouncementBody] = useState("");
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);

  if (!user) return null;

  // Roles verification
  const isLeadOrAdmin = ["team_lead", "admin", "super_admin", "owner"].includes(user.role);
  const isAdminOrSuper = ["admin", "super_admin", "owner"].includes(user.role);

  // Hide completely for normal members as they have no create permissions
  if (!isLeadOrAdmin) return null;

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskAssigneeId) return;

    setIsSubmittingTask(true);
    try {
      await createTask({
        title: taskTitle.trim(),
        description: "Created via Quick Actions",
        assignee_id: taskAssigneeId,
        creator_id: user.id,
        team_id: user.team_id || "team-pioneers",
        workspace_id: "ws-general",
        due_date: taskDueDate || null,
        coins_reward: parseInt(taskCoins) || 100,
        priority: "medium",
      });

      setTaskTitle("");
      setTaskAssigneeId("");
      setTaskDueDate("");
      setTaskCoins("100");
      setActiveModal(null);
      setIsOpen(false);
      alert("Task created successfully!");
    } catch {
      alert(
        "Couldn't create the task. Please try again.",
      );
    } finally {
      setIsSubmittingTask(false);
    }
  };

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementBody.trim()) return;

    // Simulate announcement creation
    alert("Announcement posted in team space successfully!");
    setAnnouncementBody("");
    setActiveModal(null);
    setIsOpen(false);
  };


  return (
    <>
      {/* Floating Action Button */}
      <div className="fixed bottom-6 end-6 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-haspopup="true"
          aria-label={"Quick Actions"}
          className="h-14 w-14 rounded-full bg-brand text-white flex items-center justify-center text-2xl shadow-raised hover:bg-brand-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand transition-all transform hover:scale-105"
        >
          {isOpen ? "[X]" : "＋"}
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute bottom-16 end-0 bg-surface border border-surface-border rounded-xl shadow-raised p-2 w-56 space-y-1 text-xs text-start">
            <p className="px-3 py-1.5 font-bold text-ink-subtle uppercase tracking-wider border-b border-surface-border/50 mb-1">
              {"Create New Item"}
            </p>
            
            {isLeadOrAdmin && (
              <>
                <button
                  onClick={() => { setActiveModal("task"); setIsOpen(false); }}
                  className="w-full flex items-center gap-2 text-start px-3 py-2 rounded-lg hover:bg-surface-subtle text-ink font-semibold"
                >
                  <TasksIcon size={16} className="text-brand shrink-0" />
                  <span>{"Create Task"}</span>
                </button>
                <button
                  onClick={() => { setActiveModal("announcement"); setIsOpen(false); }}
                  className="w-full flex items-center gap-2 text-start px-3 py-2 rounded-lg hover:bg-surface-subtle text-ink font-semibold"
                >
                  <BellIcon size={16} className="text-brand shrink-0" />
                  <span>{"Create Announcement"}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* MODAL: Create Task */}
      <Modal
        open={activeModal === "task"}
        onClose={() => setActiveModal(null)}
        title={"Quick Create Task"}
      >
        <form onSubmit={handleCreateTask} className="space-y-4 text-start text-slate-800">
          <Input
            required
            label={"Task Title"}
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />

          <Select
            required
            label={"Assignee"}
            value={taskAssigneeId}
            onChange={(e) => setTaskAssigneeId(e.target.value)}
            options={[
              { value: "", label: "Choose member..." },
              ...users
                .filter(u => u.team_id === user.team_id)
                .map(u => ({ value: u.id, label: u.full_name }))
            ]}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              type="date"
              label={"Due Date"}
              value={taskDueDate}
              onChange={(e) => setTaskDueDate(e.target.value)}
            />
            <Input
              type="number"
              required
              label={"Coins Reward"}
              value={taskCoins}
              onChange={(e) => setTaskCoins(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setActiveModal(null)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmittingTask}>
              {isSubmittingTask ? t("common.saving") : t("common.create")}
            </Button>
          </div>
        </form>
      </Modal>

{/* MODAL: Create Announcement */}
      <Modal
        open={activeModal === "announcement"}
        onClose={() => setActiveModal(null)}
        title={"Post Quick Announcement"}
      >
        <form onSubmit={handleCreateAnnouncement} className="space-y-4 text-start text-slate-800">
          <Textarea
            required
            label={"Announcement Body"}
            value={announcementBody}
            onChange={(e) => setAnnouncementBody(e.target.value)}
            rows={4}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setActiveModal(null)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit">
              {"Post"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
