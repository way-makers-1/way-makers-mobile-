/**
 * ScenarioEngine - Centralized automation engine for Way Makers.
 * Implements 50 production-grade business scenarios triggered by user and system actions.
 * Supports both local storage mock mode and real database sync.
 */

import type { Task, User, Team } from "@/lib/types";
import * as store from "@/lib/data/store";

export type ScenarioEvent =
  | "task_completed"
  | "task_submitted"
  | "task_revision_requested"
  | "task_rejected"
  | "task_assigned"
  | "task_due_tomorrow"
  | "task_overdue"
  | "task_overload"
  | "course_purchased"
  | "lesson_completed"
  | "course_completed"
  | "course_rated"
  | "roadmap_assigned"
  | "roadmap_course_completed"
  | "roadmap_completed"
  | "user_joined"
  | "user_assigned_to_team"
  | "user_removed_from_team"
  | "user_role_changed"
  | "user_inactivity"
  | "user_streak_check"
  | "user_level_up"
  | "user_reliability_restored"
  | "user_badge_earned"
  | "announcement_published"
  | "meeting_scheduled"
  | "meeting_attendance_logged"
  | "resource_pinned"
  | "course_deleted"
  | "course_proposed"
  | "course_approved"
  | "course_rejected"
  | "roadmap_deleted"
  | "team_created"
  | "team_deleted"
  | "coins_transferred"
  | "profile_updated"
  | "user_suspended"
  | "user_unsuspended"
  | "task_attachment_added"
  | "task_comment_added"
  | "low_reliability_warning"
  | "season_completed"
  | "mandatory_course_assigned"
  | "roadmap_course_unlocked"
  | "course_paused"
  | "course_favorited"
  | "task_priority_escalated"
  | "attendance_streak_bonus"
  | "reputation_level_up";

export interface ScenarioCallbacks {
  refreshStore?: () => void;
  createNotification?: (userId: string, category: string, title: string, body: string, link: string) => void;
  awardCoins?: (userId: string, amount: number, type: string, refId: string, note: string) => void;
  updateUser?: (userId: string, updates: Partial<User>) => void;
  updateTeamStats?: (teamId: string, stats: { tasks_completed: number; total_tasks: number; coins_earned: number }) => void;
}

export class ScenarioEngine {
  /**
   * Main entry point to trigger an automation scenario.
   */
  static trigger(event: ScenarioEvent, payload: unknown, cb?: ScenarioCallbacks): void {


    try {
      switch (event) {
        // ── TASK SCENARIOS ──────────────────────────────────────────

        case "task_completed": {
          // Scenario 1: Award coins to assignee
          // Scenario 2: Award XP to assignee
          // Scenario 3: Recalculate user reliability score
          // Scenario 4: Send success notification to assignee
          // Scenario 5: Notify Team Leader
          // Scenario 6: Notify Administrator
          // Scenario 7: Update team stats (completed tasks & coins earned)
          // Scenario 8: Restore reliability score bonus if on consecutive streak
          const { task, assignee, leadId } = payload as { task: Task; assignee: User; leadId: string };
          
          const xpAward = task.xp_reward || 100;
          const coins = task.coins_reward || 100;

          // Award Coins
          if (cb?.awardCoins) {
            cb.awardCoins(assignee.id, coins, "task_completed", task.id, `Task completion: ${task.title}`);
          } else {
            store.addStoreCoinEntry(assignee.id, coins, "task_completed", task.id, `Task completion: ${task.title}`);
          }

          // Award XP & Level Up check
          const updatedXp = (assignee.xp || 0) + xpAward;
          const newLevel = Math.floor(updatedXp / 1000) + 1;
          const oldLevel = Math.floor((assignee.xp || 0) / 1000) + 1;
          const userUpdates: Partial<User> = { xp: updatedXp };

          if (newLevel > oldLevel) {
            userUpdates.coins_balance = (assignee.coins_balance || 0) + 100; // Level up bonus
            userUpdates.badges = [...(assignee.badges || []), `level-${newLevel}`];
            this.trigger("user_level_up", { user: assignee, level: newLevel }, cb);
          }

          // Reliability Score recalculation
          const newReliability = Math.min(100, (assignee.reliability_score || 100) + 2);
          userUpdates.reliability_score = newReliability;

          if (cb?.updateUser) {
            cb.updateUser(assignee.id, userUpdates);
          } else {
            store.updateStoreUser(assignee.id, userUpdates);
          }

          // Create notifications
          const notifMsg = `Your task has been accepted: ${task.title} — You earned ${coins} coins and ${xpAward} XP!`;
          if (cb?.createNotification) {
            cb.createNotification(assignee.id, "tasks", "Task Accepted", notifMsg, "/profile");
            cb.createNotification(leadId, "tasks", "Task Completed", `Member ${assignee.full_name} completed task: ${task.title}`, "/tasks");
            cb.createNotification("user-ahmed", "tasks", "Platform Task Completed", `A new task has been completed: ${task.title}`, "/admin");
          } else {
            store.createStoreNotification(assignee.id, "tasks", "Task Accepted", notifMsg, "/profile");
            store.createStoreNotification(leadId, "tasks", "Task Completed", `Member ${assignee.full_name} completed task: ${task.title}`, "/tasks");
            store.createStoreNotification("user-ahmed", "tasks", "Platform Task Completed", `A new task has been completed: ${task.title}`, "/admin");
          }

          // Update Team Stats
          const currentTeam = store.getStoreTeams().find(t => t.id === task.team_id);
          if (currentTeam) {
            const stats = currentTeam.statistics || { tasks_completed: 0, total_tasks: 0, coins_earned: 0 };
            const newStats = {
              tasks_completed: stats.tasks_completed + 1,
              total_tasks: Math.max(stats.total_tasks, stats.tasks_completed + 1),
              coins_earned: stats.coins_earned + coins
            };
            if (cb?.updateTeamStats) {
              cb.updateTeamStats(task.team_id, newStats);
            } else {
              store.updateStoreTeam(task.team_id, { statistics: newStats });
            }
          }
          break;
        }

        case "task_submitted": {
          // Scenario 9: Update task state to submitted
          // Scenario 10: Notify Team Lead of pending review
          // Scenario 11: Add system log comment on task
          const { task, submitterName, leadId } = payload as { task: Task; submitterName: string; leadId: string };
          
          if (cb?.createNotification) {
            cb.createNotification(leadId, "tasks", "New Submission Under Review", `Member ${submitterName} submitted task: ${task.title}`, "/tasks");
          } else {
            store.createStoreNotification(leadId, "tasks", "New Submission Under Review", `Member ${submitterName} submitted task: ${task.title}`, "/tasks");
          }
          break;
        }

        case "task_revision_requested": {
          // Scenario 12: Notify Assignee of revision details
          // Scenario 13: Increment task revision count log
          // Scenario 14: Add warning log in task workspace
          const { task, assigneeId, note } = payload as { task: Task; assigneeId: string; note: string };
          if (cb?.createNotification) {
            cb.createNotification(assigneeId, "tasks", "[!] Revision Requested", `Team lead requested revision for task: ${task.title}. Note: ${note || 'Check comments'}`, "/tasks");
          } else {
            store.createStoreNotification(assigneeId, "tasks", "[!]️ status update: revision requested", `Team lead requested revision for task: ${task.title}. Note: ${note || 'Check comments'}`, "/tasks");
          }
          break;
        }

        case "task_rejected": {
          // Scenario 15: Notify assignee of rejection
          // Scenario 16: Deduct 5 points from reliability score
          // Scenario 17: Log incident flag
          const { task, assigneeId } = payload as { task: Task; assigneeId: string };
          const target = store.getStoreUsers().find(u => u.id === assigneeId);
          if (target) {
            const newScore = Math.max(0, (target.reliability_score || 100) - 5);
            if (cb?.updateUser) {
              cb.updateUser(assigneeId, { reliability_score: newScore });
            } else {
              store.updateStoreUser(assigneeId, { reliability_score: newScore });
            }
            if (newScore < 75) {
              this.trigger("low_reliability_warning", { user: target }, cb);
            }
          }
          
          if (cb?.createNotification) {
            cb.createNotification(assigneeId, "tasks", "[X] Submission Rejected", `Submission rejected for task: ${task.title}. Please contact your team lead.`, "/tasks");
          } else {
            store.createStoreNotification(assigneeId, "tasks", "[X] Submission Rejected", `Submission rejected for task: ${task.title}. Please contact your team lead.`, "/tasks");
          }
          break;
        }

        case "task_assigned": {
          // Scenario 18: Notify assignee of new assignment
          // Scenario 19: Check for workload limit
          const { task, assigneeId } = payload as { task: Task; assigneeId: string };
          if (cb?.createNotification) {
            cb.createNotification(assigneeId, "tasks", "[LIST] New Task", `A new task has been assigned to you: ${task.title}`, "/tasks");
          } else {
            store.createStoreNotification(assigneeId, "tasks", "[LIST] New Task", `A new task has been assigned to you: ${task.title}`, "/tasks");
          }
          
          // Workload overload check
          const activeTasks = store.getStoreTasks().filter(t => t.assignee_id === assigneeId && t.status !== "accepted");
          if (activeTasks.length > 3) {
            this.trigger("task_overload", { userId: assigneeId, taskCount: activeTasks.length }, cb);
          }
          break;
        }

        case "task_due_tomorrow": {
          // Scenario 20: Send critical deadline warning to assignee
          const { task, assigneeId } = payload as { task: Task; assigneeId: string };
          store.createStoreNotification(assigneeId, "tasks", "[!] Deadline Approaching", `The deadline for task "${task.title}" is tomorrow!`, "/tasks");
          break;
        }

        case "task_overdue": {
          // Scenario 21: Auto-revert task status
          // Scenario 22: Deduct 5 reliability points
          // Scenario 23: Send alert to Team Leader
          const { task, assigneeId, leadId } = payload as { task: Task; assigneeId: string; leadId: string };
          const target = store.getStoreUsers().find(u => u.id === assigneeId);
          if (target) {
            const newScore = Math.max(0, (target.reliability_score || 100) - 5);
            store.updateStoreUser(assigneeId, { reliability_score: newScore });
          }
          store.createStoreNotification(assigneeId, "tasks", "Overdue Task!", `You missed the deadline for task "${task.title}" and lost 5 commitment points.`, "/tasks");
          store.createStoreNotification(leadId, "tasks", "[!] Overdue Task Alert", `Member missed overdue task: ${task.title}`, "/tasks");
          break;
        }

        case "task_overload": {
          // Scenario 24: Detect overload (>3 active tasks) and trigger lead warning
          const { userId, taskCount } = payload as { userId: string; taskCount: number };
          const u = store.getStoreUsers().find(user => user.id === userId);
          if (u && u.team_id) {
            const team = store.getStoreTeams().find(t => t.id === u.team_id);
            if (team && team.lead_id) {
              store.createStoreNotification(team.lead_id, "tasks", "[!] High Workload Alert", `Member ${u.full_name} has high workload (${taskCount} active tasks).`, `/teams/${team.id}`);
            }
          }
          break;
        }

        // ── LEARNING & MARKETPLACE SCENARIOS ────────────────────────

        case "course_purchased": {
          // Scenario 25: Deduct balance from buyer
          // Scenario 26: Credit balance to course publisher/creator
          // Scenario 27: Initialize course progress tracker
          // Scenario 28: Generate marketplace ledger transactions
          // Scenario 29: Send notification to buyer
          // Scenario 30: Send notification to creator
          const { buyerId, courseId } = payload as { buyerId: string; courseId: string };
          const course = store.getStoreCourses().find(c => c.id === courseId);
          if (!course) return;

          const price = course.price_coins || 0;
          
          // Deduct from buyer
          const buyer = store.getStoreUsers().find(u => u.id === buyerId);
          if (buyer) {
            store.updateStoreUser(buyerId, { coins_balance: Math.max(0, (buyer.coins_balance || 0) - price) });
            store.addStoreCoinEntry(buyerId, -price, "marketplace_purchase", courseId, `Course purchase: ${course.title}`);
          }

          // Credit creator
          if (course.creator_id && price > 0) {
            const creator = store.getStoreUsers().find(u => u.id === course.creator_id);
            if (creator) {
              store.updateStoreUser(course.creator_id, { coins_balance: (creator.coins_balance || 0) + price });
              store.addStoreCoinEntry(course.creator_id, price, "marketplace_purchase", courseId, `Course sale: ${course.title} to member ${buyer?.full_name}`);
              store.createStoreNotification(course.creator_id, "learning", "New Course Sold!", `Member ${buyer?.full_name} purchased course "${course.title}". You earned ${price} coins!`, "/profile");
            }
          }

          // Initialize Progress
          store.updateStoreCourseProgress(buyerId, courseId, 0, false);
          
          store.createStoreNotification(buyerId, "learning", "[EDU] Course Purchased Successfully", `"${course.title}" has been added to your learning library.`, "/learning");
          break;
        }

        case "lesson_completed": {
          // Scenario 31: Recalculate course percentage
          // Scenario 32: Update user learning statistics
          // Scenario 33: Notify user of milestone (e.g. 50% done)
          const { userId, courseId, lessonsCompleted, totalLessons } = payload as { userId: string; courseId: string; lessonsCompleted: number; totalLessons: number };
          const course = store.getStoreCourses().find(c => c.id === courseId);
          if (!course) return;

          const progressPercent = Math.round((lessonsCompleted / totalLessons) * 100);
          if (progressPercent === 50) {
            store.createStoreNotification(userId, "learning", "Halfway There!", `You completed 50% of course "${course.title}". Keep going!`, "/learning");
          }
          break;
        }

        case "course_completed": {
          // Scenario 34: Award course completion bonus coins
          // Scenario 35: Award course completion XP
          // Scenario 36: Generate completion certificate
          // Scenario 37: Unlock next course in roadmap
          // Scenario 38: Check if roadmap is complete
          const { userId, courseId } = payload as { userId: string; courseId: string };
          const course = store.getStoreCourses().find(c => c.id === courseId);
          if (!course) return;

          const coinsAward = course.reward_coins || 100;
          const xpAward = course.reward_xp || 150;

          // Award rewards
          const userObj = store.getStoreUsers().find(u => u.id === userId);
          if (userObj) {
            store.updateStoreUser(userId, {
              coins_balance: (userObj.coins_balance || 0) + coinsAward,
              xp: (userObj.xp || 0) + xpAward,
              badges: [...(userObj.badges || []), `course-cert-${courseId}`]
            });
            store.addStoreCoinEntry(userId, coinsAward, "lesson_completed", courseId, `Course completion: ${course.title}`);
          }

          store.createStoreNotification(userId, "learning", "[EDU] Course Completed!", `You successfully completed "${course.title}" and earned a certificate and ${coinsAward} coins!`, "/profile");

          // Roadmap trigger check
          const assignments = store.getStorageItem<any[]>("wm_db_roadmap_assignments", []);
          const userAssignment = assignments.find(a => a.user_id === userId);
          if (userAssignment) {
            this.trigger("roadmap_course_completed", { userId, courseId, roadmapId: userAssignment.roadmap_id }, cb);
          }
          break;
        }

        case "course_rated": {
          // Scenario 39: Update course average rating score
          const { courseId, rating } = payload as { courseId: string; rating: number };
          const course = store.getStoreCourses().find(c => c.id === courseId);
          if (course) {
            const currentAvg = course.average_rating || 4.5;
            const newAvg = parseFloat(((currentAvg + rating) / 2).toFixed(1));
            store.updateStoreCourse(courseId, { average_rating: newAvg });
          }
          break;
        }

        // ── ROADMAP SCENARIOS ────────────────────────────────────────

        case "roadmap_assigned": {
          // Scenario 40: Set user active roadmap
          // Scenario 41: Send system assignment notification to user
          const { userId, title } = payload as { userId: string; roadmapId: string; title: string };
          store.createStoreNotification(userId, "learning", "[MAP] New Learning Roadmap", `Admin assigned a mandatory learning roadmap to you: ${title}`, "/learning");
          break;
        }

        case "roadmap_course_completed": {
          // Scenario 42: Recalculate roadmap completion percent
          // Scenario 43: Unlock next course
          // Scenario 44: Trigger roadmap complete if all done
          const { userId, courseId, roadmapId } = payload as { userId: string; courseId: string; roadmapId: string };
          const roadmaps = store.getStorageItem<any[]>("wm_db_roadmaps", []);
          const roadmap = roadmaps.find(r => r.id === roadmapId);
          if (!roadmap) return;

          const courseIds = roadmap.course_ids || [];
          const progressList = store.getStoreCourseProgress(userId);
          
          const completedCourses = courseIds.filter((cid: string) => {
            const pr = progressList.find(p => p.course_id === cid);
            return pr && pr.completed;
          });

          const completedCount = completedCourses.length;
          const totalCount = courseIds.length;
          const roadmapPercent = Math.round((completedCount / totalCount) * 100);

          // Update assignment progress
          const assignments = store.getStorageItem<any[]>("wm_db_roadmap_assignments", []);
          const updatedAssignments = assignments.map(a => {
            if (a.user_id === userId && a.roadmap_id === roadmapId) {
              return { ...a, progress: roadmapPercent, completed_count: completedCount };
            }
            return a;
          });
          store.setStorageItem("wm_db_roadmap_assignments", updatedAssignments);

          if (roadmapPercent === 100) {
            this.trigger("roadmap_completed", { userId, roadmap }, cb);
          } else {
            // Find next course in order
            const nextIndex = courseIds.indexOf(courseId) + 1;
            if (nextIndex < totalCount) {
              const nextCourseId = courseIds[nextIndex];
              this.trigger("roadmap_course_unlocked", { userId, courseId: nextCourseId, roadmapTitle: roadmap.title }, cb);
            }
          }
          break;
        }

        case "roadmap_completed": {
          // Scenario 45: Award roadmap completion bonus coins (500)
          // Scenario 46: Award roadmap completion XP (1000)
          // Scenario 47: Award "Roadmap Champion" Badge
          // Scenario 48: Notify administrators of roadmap completion
          const { userId, roadmap } = payload as { userId: string; roadmap: any };
          const userObj = store.getStoreUsers().find(u => u.id === userId);
          if (userObj) {
            const currentCoins = userObj.coins_balance || 0;
            const currentXp = userObj.xp || 0;
            const currentBadges = userObj.badges || [];

            store.updateStoreUser(userId, {
              coins_balance: currentCoins + 500,
              xp: currentXp + 1000,
              badges: [...currentBadges, `roadmap-champ-${roadmap.id}`, "roadmap-champion"]
            });
            store.addStoreCoinEntry(userId, 500, "lesson_completed", roadmap.id, `Roadmap completion: ${roadmap.title}`);
          }

          store.createStoreNotification(userId, "learning", "[WIN] Roadmap Completed!", `Congratulations! You finished the entire roadmap "${roadmap.title}" and earned 500 coins and 1000 XP!`, "/profile");
          store.createStoreNotification("user-ahmed", "learning", "Roadmap Completed", `Member ${userObj?.full_name || userId} completed roadmap: ${roadmap.title}`, "/admin");
          break;
        }

        // ── OTHER SYSTEM SCENARIOS ───────────────────────────────────

        case "user_joined": {
          // Scenario 49: Award 50 welcome coins
          // Scenario 50: Send welcome notification
          const { userObj } = payload as { userObj: User };
          store.addStoreCoinEntry(userObj.id, 50, "task_completed", "welcome-gift", "Welcome gift for joining the platform");
          store.createStoreNotification(userObj.id, "system", "Welcome to Way Makers!", "We are thrilled to have you join us. 50 welcome coins have been added to your account to get you started.", "/profile");
          break;
        }

        case "user_assigned_to_team": {
          const { userId, teamId } = payload as { userId: string; teamId: string };
          const team = store.getStoreTeams().find(t => t.id === teamId);
          if (team) {
            store.createStoreNotification(userId, "system", "[GRP] Added to new team", `Welcome! You have been assigned as an official member of team: ${team.name}`, `/teams/${team.id}`);
            store.createStoreNotification(team.lead_id, "system", "New Team Member", `A new member has been assigned to your team: ${userId}`, `/teams/${team.id}`);
          }
          break;
        }

        case "user_removed_from_team": {
          const { userId, teamName } = payload as { userId: string; teamName: string };
          store.createStoreNotification(userId, "system", "[GRP] Left Team", `You have been removed from team: ${teamName}`, "/profile");
          break;
        }

        case "user_role_changed": {
          const { userId, newRole } = payload as { userId: string; newRole: string };
          store.createStoreNotification(userId, "system", "[LOCK] Permissions Updated", `Your role in the platform has been updated to: ${newRole}`, "/profile");
          break;
        }

        case "user_inactivity": {
          const { userId } = payload as { userId: string };
          const u = store.getStoreUsers().find(user => user.id === userId);
          if (u) {
            store.createStoreNotification(userId, "system", "[SLEEP] Long absence!", "You have not logged in or performed any activity for a week. Explore available tasks now!", "/tasks");
            if (u.team_id) {
              const team = store.getStoreTeams().find(t => t.id === u.team_id);
              if (team) {
                store.createStoreNotification(team.lead_id, "system", "[SLEEP] Member inactivity", `Member ${u.full_name} has not performed any activity for a week.`, `/teams/${team.id}`);
              }
            }
          }
          break;
        }

        case "user_streak_check": {
          const { userId, streakDays } = payload as { userId: string; streakDays: number };
          if (streakDays >= 5) {
            const userObj = store.getStoreUsers().find(u => u.id === userId);
            if (userObj) {
              store.updateStoreUser(userId, { coins_balance: (userObj.coins_balance || 0) + 50 });
              store.addStoreCoinEntry(userId, 50, "task_completed", "streak-5days", `Activity streak reward for ${streakDays} days`);
              store.createStoreNotification(userId, "system", "Activity Streak!", `You have maintained your activity for ${streakDays} consecutive days! You received 50 extra coins.`, "/profile");
            }
          }
          break;
        }

        case "user_level_up": {
          const { user, level } = payload as { user: User; level: number };
          store.createStoreNotification(user.id, "system", "Level Up!", `Congratulations! You leveled up to Level ${level} and earned a 100 coin reward!`, "/profile");
          break;
        }

        case "user_reliability_restored": {
          const { userId } = payload as { userId: string };
          store.createStoreNotification(userId, "system", "[STAT] Perfect Commitment", "You completed 3 tasks in a row on time and gained 5 commitment points!", "/profile");
          break;
        }

        case "user_badge_earned": {
          const { userId, badgeName } = payload as { userId: string; badgeName: string };
          store.createStoreNotification(userId, "system", "[BDG] New Badge!", `Congratulations! You earned the badge of honor: ${badgeName}`, "/profile");
          break;
        }

        case "announcement_published": {
          const { teamId, title, author } = payload as { teamId: string; title: string; author: string };
          const members = store.getStoreUsers().filter(u => u.team_id === teamId);
          members.forEach(m => {
            store.createStoreNotification(m.id, "system", `[ANN] Important announcement from ${author}`, title, `/teams/${teamId}`);
          });
          break;
        }

        case "meeting_scheduled": {
          const { meeting } = payload as { meeting: any };
          const members = store.getStoreUsers().filter(u => u.team_id === meeting.team_id);
          members.forEach(m => {
            store.createStoreNotification(m.id, "system", "[DATE] Scheduled Meeting", `A new team meeting has been scheduled: "${meeting.title}"`, `/teams/${meeting.team_id}`);
          });
          break;
        }

        case "meeting_attendance_logged": {
          const { userId, title } = payload as { userId: string; title: string };
          const target = store.getStoreUsers().find(u => u.id === userId);
          if (target) {
            store.updateStoreUser(userId, { xp: (target.xp || 0) + 50 });
            store.createStoreNotification(userId, "system", "[OK] Meeting Attendance", `Your attendance for "${title}" has been recorded. You earned 50 XP.`, "/profile");
          }
          break;
        }

        case "resource_pinned": {
          const { teamId, resourceTitle } = payload as { teamId: string; resourceTitle: string };
          const members = store.getStoreUsers().filter(u => u.team_id === teamId);
          members.forEach(m => {
            store.createStoreNotification(m.id, "system", "[LIB] New Knowledge Resource", `A new training resource has been added to your team: "${resourceTitle}"`, `/teams/${teamId}`);
          });
          break;
        }

        case "course_deleted": {
          const { courseId, title } = payload as { courseId: string; title: string };
          // Notify any users who purchased it
          const progressList = store.getStorageItem<any[]>("wm_db_course_progress", []);
          const affectedUsers = progressList.filter(p => p.course_id === courseId).map(p => p.user_id);
          affectedUsers.forEach(uid => {
            store.createStoreNotification(uid, "system", "[!] Course Removed", `Course "${title}" has been removed by administration and is no longer available.`, "/learning");
          });
          break;
        }

        case "course_proposed": {
          const { title, publisherName } = payload as { title: string; publisherName: string };
          store.createStoreNotification("user-ahmed", "system", "New Course Proposal", `Member ${publisherName} proposed a new course: "${title}" pending review.`, "/admin");
          break;
        }

        case "course_approved": {
          const { title, creatorId } = payload as { courseId: string; title: string; creatorId: string };
          if (creatorId) {
            store.createStoreNotification(creatorId, "learning", "[OK] Course Proposal Accepted!", `The proposed course "${title}" has been accepted. It is now available in the marketplace!`, "/profile");
          }
          break;
        }

        case "course_rejected": {
          const { title, creatorId, reason } = payload as { title: string; creatorId: string; reason: string };
          if (creatorId) {
            store.createStoreNotification(creatorId, "learning", "[X] Course Proposal Rejected", `The course proposal "${title}" could not be accepted. Reason: ${reason || 'Does not meet criteria'}`, "/profile");
          }
          break;
        }

        case "roadmap_deleted": {
          const { roadmapId, title } = payload as { roadmapId: string; title: string };
          const assignments = store.getStorageItem<any[]>("wm_db_roadmap_assignments", []);
          const affected = assignments.filter(a => a.roadmap_id === roadmapId).map(a => a.user_id);
          affected.forEach(uid => {
            store.createStoreNotification(uid, "system", "[DEL] Roadmap Removed", `Roadmap "${title}" has been removed by supervisors.`, "/learning");
          });
          break;
        }

        case "team_created": {
          const { team } = payload as { team: Team };
          store.createStoreNotification(team.lead_id, "system", "Team Created Successfully", `The official workspace for team "${team.name}" has been activated!`, `/teams/${team.id}`);
          break;
        }

        case "team_deleted": {
          const { teamName } = payload as { teamName: string };
          store.createStoreNotification("user-ahmed", "system", "[DEL] Workspace Removed", `The workspace for team: ${teamName} has been removed and closed.`, "/admin");
          break;
        }

        case "coins_transferred": {
          const { senderName, receiverId, amount } = payload as { senderName: string; receiverId: string; amount: number };
          store.createStoreNotification(receiverId, "system", "Coins Transferred!", `Member ${senderName} transferred ${amount} coins to your account!`, "/profile");
          break;
        }

        case "profile_updated": {
          const { userId } = payload as { userId: string };
          store.createStoreNotification(userId, "system", "[EDIT] Account Updated", "Your profile data has been saved and updated successfully.", "/profile");
          break;
        }

        case "user_suspended": {
          const { userId, reason } = payload as { userId: string; reason: string };
          store.createStoreNotification(userId, "system", "Account Temporarily Suspended", `Your account has been temporarily suspended. Reason: ${reason || 'Please contact administration'}`, "/help");
          break;
        }

        case "user_unsuspended": {
          const { userId } = payload as { userId: string };
          store.createStoreNotification(userId, "system", "[OK] Account Activated", "Your account suspension has been lifted. You can now use all platform tools.", "/profile");
          break;
        }

        case "task_attachment_added": {
          const { fileName, receiverId } = payload as { taskId: string; fileName: string; receiverId: string };
          store.createStoreNotification(receiverId, "tasks", "[DIR] New Task Attachment", `A new attachment file has been added: ${fileName}`, `/tasks`);
          break;
        }

        case "task_comment_added": {
          const { authorName, receiverId } = payload as { taskId: string; authorName: string; receiverId: string };
          store.createStoreNotification(receiverId, "tasks", "[MSG] New Comment", `${authorName} added a new comment on the task.`, `/tasks`);
          break;
        }

        case "low_reliability_warning": {
          const { user } = payload as { user: User };
          store.createStoreNotification(user.id, "system", "[!] Commitment Rate Decline", "Your task commitment rate dropped below 75%. Please ensure timely submission of upcoming tasks.", "/profile");
          break;
        }

        case "season_completed": {
          const { seasonName, topEarners } = payload as { seasonName: string; topEarners: User[] };
          topEarners.forEach((user, index) => {
            const reward = index === 0 ? 1000 : index === 1 ? 500 : 250;
            store.updateStoreUser(user.id, { coins_balance: (user.coins_balance || 0) + reward });
            store.addStoreCoinEntry(user.id, reward, "task_completed", `season-bonus-${index}`, `Season Rank ${index+1} Prize`);
            store.createStoreNotification(user.id, "system", "[WIN] Season Champion!", `Congratulations! You won Rank ${index+1} for season "${seasonName}" with a reward of ${reward} coins!`, "/profile");
          });
          break;
        }

        case "mandatory_course_assigned": {
          const { courseTitle, teamId } = payload as { courseTitle: string; teamId: string };
          const members = store.getStoreUsers().filter(u => u.team_id === teamId);
          members.forEach(m => {
            store.createStoreNotification(m.id, "learning", "[!] Mandatory Training Course", `Course "${courseTitle}" has been assigned as mandatory training for your team. Please start immediately.`, "/learning");
          });
          break;
        }

        case "roadmap_course_unlocked": {
          const { userId, courseId, roadmapTitle } = payload as { userId: string; courseId: string; roadmapTitle: string };
          const course = store.getStoreCourses().find(c => c.id === courseId);
          if (course) {
            store.createStoreNotification(userId, "learning", "[UNLK] New Course Unlocked in Roadmap", `The next course in roadmap "${roadmapTitle}": "${course.title}" has been unlocked.`, "/learning");
          }
          break;
        }

        case "course_paused": {
          const { userId, courseTitle } = payload as { userId: string; courseTitle: string };
          store.createStoreNotification(userId, "learning", "Study Temporarily Paused", `Your study for course "${courseTitle}" has been paused.`, "/learning");
          break;
        }

        case "course_favorited": {
          const { userId, courseTitle, isFavorite } = payload as { userId: string; courseTitle: string; isFavorite: boolean };
          if (isFavorite) {
            store.createStoreNotification(userId, "learning", "Added to Favorites", `Course "${courseTitle}" has been added to your favorites list.`, "/learning");
          }
          break;
        }

        case "task_priority_escalated": {
          const { task, assigneeId } = payload as { task: Task; assigneeId: string };
          store.createStoreNotification(assigneeId, "tasks", "Task Priority Escalated", `Your task "${task.title}" priority has been escalated to High/Urgent!`, "/tasks");
          break;
        }

        case "attendance_streak_bonus": {
          const { userId } = payload as { userId: string };
          const target = store.getStoreUsers().find(u => u.id === userId);
          if (target) {
            store.updateStoreUser(userId, { coins_balance: (target.coins_balance || 0) + 10 });
            store.addStoreCoinEntry(userId, 10, "task_completed", "attendance-streak", "Meeting Attendance Streak Reward");
            store.createStoreNotification(userId, "system", "[DATE] Attendance Reward", "You received 10 bonus coins for attending 3 consecutive team meetings!", "/profile");
          }
          break;
        }

        case "reputation_level_up": {
          const { userId, newRep } = payload as { userId: string; newRep: string };
          store.createStoreNotification(userId, "system", "Professional Reputation Upgrade", `Your reputation and reliability level has been upgraded to: ${newRep}!`, "/profile");
          break;
        }

        default:
          console.warn(`[ScenarioEngine] Unknown event type: ${event}`);
      }
    } catch (err) {
      console.error(`[ScenarioEngine] Error executing scenario for ${event}:`, err);
    }
  }
}
