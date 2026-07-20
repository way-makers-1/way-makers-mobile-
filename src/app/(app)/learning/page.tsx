"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { AccessibleSelect } from "@/components/ui/AccessibleSelect";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { SearchIcon, ClockIcon, CoinIcon } from "@/components/ui/Icon";
import type { Course } from "@/lib/types";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { sound } from "@/lib/utils/sound";
import { cn } from "@/lib/utils/cn";
import { getStoreCourses, getStoreUsers, getStoreTeams } from "@/lib/data/store";
import { LearningTimer } from "@/components/learning/LearningTimer";
import { CourseNotesDrawer } from "@/components/learning/CourseNotesDrawer";
import { FinalReportSubmission } from "@/components/learning/FinalReportSubmission";

const AVAILABLE_CATEGORIES = [
  { id: "leadership", nameEn: "Leadership" },
  { id: "marketing", nameEn: "Marketing" },
  { id: "economics", nameEn: "Economics" },
  { id: "english", nameEn: "English" },
  { id: "development", nameEn: "Development" },
  { id: "design", nameEn: "Design" },
  { id: "general", nameEn: "General" }
];

const DURATION_OPTIONS = [
  { id: "1 hour", en: "1 hour" },
  { id: "2 hours", en: "2 hours" },
  { id: "3-5 hours", en: "3 - 5 hours" },
  { id: "6-10 hours", en: "6 - 10 hours" },
  { id: "1-2 weeks", en: "1 - 2 weeks" },
  { id: "3-4 weeks", en: "3 - 4 weeks" },
  { id: "1 month", en: "1 month" },
  { id: "2-3 months", en: "2 - 3 months" },
  { id: "4-6 months", en: "4 - 6 months" },
  { id: "Self-paced", en: "Self-paced / Open" }
];

export default function MyLearningPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  
  // Custom learning APIs from centralized Store
  const { 
    roadmaps, 
    roadmapAssignments, 
    mandatoryCourses, 
    courseProgress, 
    buyCourse, 
    updateCourseProgress, 
    toggleCourseFavorite, 
    updateCourseStatus 
  } = useStore();

  const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";

  // Navigation states
  const [activeSubTab, setActiveSubTab] = useState<"library" | "roadmap" | "submit">("library");
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<any[]>([]);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "not_started" | "in_progress" | "completed" | "paused" | "favorite">("all");

  // Modals / Details states
  const [activeLearningCourse, setActiveLearningCourse] = useState<Course | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error">("success");

  // Form states for course proposal
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [category, setCategory] = useState("general");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [duration, setDuration] = useState("");
  const [totalHours, setTotalHours] = useState(5);
  const [lessonsCount, setSessionsCount] = useState(5);
  const [language, setLanguage] = useState("ar");
  const [directLink, setDirectLink] = useState("");
  const [deadline, setDeadline] = useState("");
  
  // Targeted visibility for proposed course
  const [visibility, setVisibility] = useState<"all" | "team" | "employee">("all");
  const [targetId, setTargetId] = useState("");

  const triggerToast = (msg: string, type: "success" | "error" = "success") => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const getCategoryLabel = (cat: string) => {
    const found = AVAILABLE_CATEGORIES.find(c => c.id === cat.toLowerCase());
    if (found) {
      return found.nameEn;
    }
    return cat;
  };

  const getPublisherName = (course: Course) => {
    if (course.creator) {
      return course.creator.full_name;
    }
    return course.instructor_name || ("Way Makers Member");
  };

  const getPublisherTeam = (course: Course) => {
    if (course.creator?.team) {
      return course.creator.team.name;
    }
    return course.instructor_team || ("Way Makers Platform");
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const userId = user?.id || "";
      if (isMock) {
        const allCourses = getStoreCourses();
        const allUsers = getStoreUsers();
        const allTeams = getStoreTeams();

        const mappedCourses = allCourses.map(c => {
          const creatorUser = allUsers.find(u => u.id === c.creator_id);
          const creatorTeam = creatorUser?.team_id ? allTeams.find(t => t.id === creatorUser.team_id) : null;
          
          // Check purchase history in courseProgress list
          const hasProg = courseProgress.some(p => p.user_id === userId && p.course_id === c.id);
          
          return {
            ...c,
            creator: creatorUser ? {
              id: creatorUser.id,
              full_name: creatorUser.full_name,
              team: creatorTeam ? {
                id: creatorTeam.id,
                name: creatorTeam.name
              } : null
            } : null,
            is_purchased: hasProg || c.buyers?.includes(userId) || c.creator_id === userId
          };
        });

        setCourses(mappedCourses);
      } else {
        const coursesRes = await fetch("/api/marketplace", { cache: "no-store" });
        if (coursesRes.ok) {
          const coursesData = await coursesRes.json();
          setCourses(coursesData.courses || []);
        } else {
          throw new Error("Failed to load course information");
        }

        const sessionsRes = await fetch("/api/learning/sessions");
        if (sessionsRes.ok) {
          const sessionsData = await sessionsRes.json();
          setSessions(sessionsData.sessions || []);
        }
      }
    } catch (e: unknown) {
      console.error(e);
      triggerToast((e as Error).message || "Error loading learning list", "error");
    } finally {
      setLoading(false);
    }
  }, [isMock, user, courseProgress]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle course proposal submission
  const handleSubmitCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !directLink) {
      triggerToast("Please fill in mandatory fields", "error");
      return;
    }

    let audience: string[] = ["all"];
    if (visibility === "team" && targetId) {
      audience = [targetId];
    } else if (visibility === "employee" && targetId) {
      audience = [targetId];
    }

    const payload = {
      title: title,
      description: description,
      category: category,
      skill_level: difficulty,
      estimated_duration: duration || `${totalHours} hours`,
      total_hours: Number(totalHours) || 0,
      lessons_count: Number(lessonsCount) || 5,
      language: language,
      cover_image_url: null,
      direct_link: directLink,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      price_type: price > 0 ? "coins" as const : "free" as const,
      price_coins: Number(price) || 0,
      status: "pending_review" as const,
      creator_id: user?.id || "",
      buyers: [],
      target_audience: audience,
      instructor_name: user?.full_name || "Instructor",
      instructor_team: "Way Makers",
      learning_outcomes: [],
      required_skills: []
    };

    try {
      if (isMock) {
        // Direct simulation create
        const storeMock = require("@/lib/data/store");
        storeMock.createStoreCourse(payload);
      } else {
        const res = await fetch("/api/marketplace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error((await res.json()).error);
      }

      triggerToast(
        "Pathway proposed successfully! Pending admin approval.",
        "success"
      );

      setTitle("");
      setDescription("");
      setPrice(0);
      setCategory("general");
      setDifficulty("beginner");
      setDuration("");
      setTotalHours(5);
      setSessionsCount(5);
      setLanguage("ar");
      setDirectLink("");
      setDeadline("");
      setVisibility("all");
      setTargetId("");

      setActiveSubTab("library");
      await loadData();
    } catch (err: unknown) {
      triggerToast("Error submitting course proposal", "error");
    }
  };

  const handleOpenCourse = (course: Course) => {
    if (course.deadline && new Date() > new Date(course.deadline)) {
      triggerToast("This course is past its deadline and is now blocked.", "error");
      return;
    }
    let url = course.direct_link;
    if (url) {
      if (!/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const handleStudyCourse = (course: Course) => {
    if (course.deadline && new Date() > new Date(course.deadline)) {
      triggerToast("This course is past its deadline and is now blocked.", "error");
      return;
    }
    setActiveLearningCourse(course);
  };

  const handleToggleSession = async (courseId: string, index: number, isChecked: boolean, totalSessions: number) => {
    const userId = user?.id || "";
    const progress = courseProgress.find(p => p.user_id === userId && p.course_id === courseId) || {
      lessons_completed: 0,
      completed: false
    };

    let newCount = progress.lessons_completed;
    if (isChecked) {
      newCount = Math.min(totalSessions, newCount + 1);
    } else {
      newCount = Math.max(0, newCount - 1);
    }

    const isFinished = newCount >= totalSessions;

    try {
      await updateCourseProgress(courseId, newCount, isFinished);
      if (isFinished && !progress.completed) {
        sound.playPurchase();
        triggerToast("Congratulations! You completed the course ", "success");
      }
    } catch (e: unknown) {
      triggerToast((e as Error).message || "Failed to update progress", "error");
    }
  };

  // Get favorites array
  const favoritesList = useMemo(() => {
    if (typeof window === "undefined" || !user) return [];
    try {
      const data = localStorage.getItem(`wm_favorites_${user.id}`);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }, [user]);

  // Display only owned/purchased/created courses filtered by active tab
  const filteredOwnedCourses = useMemo(() => {
    return courses.filter((c) => {
      const isOwned = c.is_purchased || c.creator_id === user?.id;
      if (!isOwned) return false;

      // Status filters
      const progressRecord = courseProgress.find(p => p.user_id === user?.id && p.course_id === c.id);
      const studyStatus = progressRecord?.study_status || "not_started";
      const isFav = favoritesList.includes(c.id);

      let matchesStatus = true;
      if (statusFilter === "not_started") {
        matchesStatus = !progressRecord || progressRecord.lessons_completed === 0;
      } else if (statusFilter === "in_progress") {
        matchesStatus = progressRecord && progressRecord.lessons_completed > 0 && !progressRecord.completed;
      } else if (statusFilter === "completed") {
        matchesStatus = progressRecord && progressRecord.completed;
      } else if (statusFilter === "paused") {
        matchesStatus = studyStatus === "paused";
      } else if (statusFilter === "favorite") {
        matchesStatus = isFav;
      }

      // Search filters
      const titleText = c.title;
      const matchesSearch = titleText.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            c.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      const difficultyLevel = c.skill_level || c.difficulty || "beginner";
      const matchesDifficulty = !selectedDifficulty || difficultyLevel === selectedDifficulty;
      const matchesLanguage = !selectedLanguage || c.language === selectedLanguage;

      return matchesStatus && matchesSearch && matchesDifficulty && matchesLanguage;
    });
  }, [courses, user, courseProgress, searchQuery, selectedDifficulty, selectedLanguage, statusFilter, favoritesList]);

  // Recommendation Engine logic
  const recommendedCourses = useMemo(() => {
    if (!user) return [];
    
    // Filter out already owned/purchased/created courses
    const nonOwned = courses.filter(c => !c.is_purchased && c.creator_id !== user.id && c.status === "approved");
    
    // Categories of owned courses to match interest
    const ownedCategories = courses
      .filter(c => c.is_purchased || c.creator_id === user.id)
      .map(c => c.category);

    const scored = nonOwned.map(c => {
      let score = 0;
      let reasonEn = "Recommended course";

      // 1. Team affiliation
      const isCreatorInTeam = c.creator?.team?.id === user.team_id || c.instructor_team === user.team_id;
      const targetsTeam = c.target_audience && c.target_audience.includes(user.team_id || "");
      if (isCreatorInTeam || targetsTeam) {
        score += 5;
        reasonEn = "Recommended for your Team";
      }
      // 2. Previous purchase category match
      else if (ownedCategories.includes(c.category)) {
        score += 3;
        reasonEn = "Based on your interests";
      }
      // 3. Featured / popular
      else if (c.is_featured || (c.purchases_count && c.purchases_count > 0)) {
        score += 2;
        reasonEn = "Popular Platform Course";
      }

      return {
        course: c,
        score,
        reason: reasonEn
      };
    });

    // Sort by score and grab top 3
    return scored
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [courses, user]);

  // Active roadmap progress tracking
  const activeRoadmapInfo = useMemo(() => {
    if (!user) return null;
    const assignment = roadmapAssignments.find(a => a.user_id === user.id);
    if (!assignment) return null;

    const roadmap = roadmaps.find(r => r.id === assignment.roadmap_id);
    if (!roadmap) return null;

    const courseIds = roadmap.course_ids || [];
    const roadmapCourses: Course[] = [];
    let completedCount = 0;
    let remainingHours = 0;
    let nextCourse: Course | null = null;

    courseIds.forEach((cid: string) => {
      const c = courses.find(item => item.id === cid);
      if (c) {
        roadmapCourses.push(c);
        const progress = courseProgress.find(p => p.user_id === user.id && p.course_id === cid);
        if (progress && progress.completed) {
          completedCount++;
        } else {
          remainingHours += c.total_hours || 3;
          if (!nextCourse) nextCourse = c;
        }
      }
    });

    const completionPercent = courseIds.length > 0 ? Math.round((completedCount / courseIds.length) * 100) : 0;

    return {
      roadmap,
      courses: roadmapCourses,
      completionPercent,
      completedCount,
      totalCount: courseIds.length,
      remainingCount: courseIds.length - completedCount,
      remainingHours,
      nextCourse: nextCourse as Course | null
    };
  }, [user, roadmaps, roadmapAssignments, courses, courseProgress]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className={cn(
          "fixed bottom-4 end-4 z-50 rounded-lg px-4 py-3 text-sm font-medium shadow-lg animate-bounce text-white",
          toastType === "success" ? "bg-emerald-600" : "bg-rose-600"
        )}>
          {toastType === "success" ? "[OK]️" : "[X]"} {toastMsg}
        </div>
      )}

      {/* Title & Stats & Intelligence */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-start">
        <div>
          <h2 className="text-2xl font-bold text-ink">Training Center</h2>
          <p className="mt-1 text-ink-muted">Your organizational training and certification pathways.</p>
        </div>
      </div>

      {/* Sub-tab navigation */}
      <div className="flex gap-2 border-b border-surface-border pb-px text-start">
        <button
          onClick={() => setActiveSubTab("library")}
          className={cn(
            "pb-3 text-sm font-semibold border-b-2 px-1 transition-all",
            activeSubTab === "library" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink"
          )}
        >
          My Pathways
        </button>
        {activeRoadmapInfo && (
          <button
            onClick={() => setActiveSubTab("roadmap")}
            className={cn(
              "pb-3 text-sm font-semibold border-b-2 px-1 transition-all",
              activeSubTab === "roadmap" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink"
            )}
          >
            Active Roadmap
          </button>
        )}
        <button
          onClick={() => setActiveSubTab("submit")}
          className={cn(
            "pb-3 text-sm font-semibold border-b-2 px-1 transition-all",
            activeSubTab === "submit" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink"
          )}
        >
          Propose New Course
        </button>
      </div>

      {/* Learning Progress Intelligence Banner */}
      {sessions.length > 0 && (
        <div className="bg-gradient-to-r from-brand/10 to-transparent border border-brand/20 p-4 rounded-2xl text-start space-y-2 mt-4 mb-4">
          <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
            🧠 Learning Progress Intelligence
          </h3>
          <div className="grid gap-4 sm:grid-cols-4 mt-2">
            <div className="bg-surface border border-surface-border p-3 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-ink-muted">Total Time</span>
              <p className="text-lg font-bold text-ink font-mono">
                {Math.round(sessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0) / 3600)}h
              </p>
            </div>
            <div className="bg-surface border border-surface-border p-3 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-ink-muted">Sessions</span>
              <p className="text-lg font-bold text-ink font-mono">{sessions.length}</p>
            </div>
            <div className="bg-surface border border-surface-border p-3 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-ink-muted">Avg Session</span>
              <p className="text-lg font-bold text-ink font-mono">
                {Math.round((sessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0) / sessions.length) / 60)}m
              </p>
            </div>
            <div className="bg-surface border border-surface-border p-3 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-ink-muted">Top Time</span>
              <p className="text-sm font-bold text-ink">
                {new Date(sessions[0]?.start_time).getHours() >= 18 ? "Evening Learner 🌙" : "Daytime Learner ☀️"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB: MY LEARNING LIBRARY */}
      {activeSubTab === "library" && (
        <>
          {/* Recommendation Banner */}
          {recommendedCourses.length > 0 && (
            <div className="bg-brand/5 border border-brand/20 p-4 rounded-2xl text-start space-y-3">
              <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                Personalized Course Recommendations
              </h3>
              <div className="grid gap-4 sm:grid-cols-3">
                {recommendedCourses.map(({ course, reason }) => (
                  <div key={course.id} className="p-3 bg-surface border border-surface-border/80 rounded-xl flex flex-col justify-between items-start gap-2 hover:border-brand/40 transition-colors">
                    <div>
                      <Badge tone="info" className="text-[9px] font-bold mb-1.5">{reason}</Badge>
                      <h4 className="font-bold text-xs text-ink line-clamp-1">{course.title}</h4>
                      <p className="text-[10px] text-ink-muted line-clamp-2 mt-1">{course.description}</p>
                    </div>
                    <Button href="/marketplace" size="sm" variant="outline" className="w-full text-[10px] h-8 mt-1">
                       · Get Course
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px] text-start">
              <SearchIcon size={18} className="absolute top-1/2 start-3 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={"Search my courses..."}
                className="w-full rounded-lg border border-surface-border bg-surface py-2.5 ps-10 pe-3 text-sm text-ink focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>
            
            <AccessibleSelect
              aria-label="Filter by Status"
              value={statusFilter}
              onChange={setStatusFilter as any}
              className="w-full sm:w-auto"
              options={[
                { value: "all", label: "All Statuses" },
                { value: "not_started", label: "Not Started" },
                { value: "in_progress", label: "In Progress" },
                { value: "completed", label: "Completed" },
                { value: "paused", label: "Paused" },
                { value: "favorite", label: "Favorites ️" }
              ]}
            />

            <AccessibleSelect
              aria-label="Filter by Difficulty"
              value={selectedDifficulty}
              onChange={setSelectedDifficulty}
              className="w-full sm:w-auto"
              options={[
                { value: "", label: "All Difficulties" },
                { value: "beginner", label: "Beginner" },
                { value: "intermediate", label: "Intermediate" },
                { value: "advanced", label: "Advanced" }
              ]}
            />

            <AccessibleSelect
              aria-label="Filter by Language"
              value={selectedLanguage}
              onChange={setSelectedLanguage}
              className="w-full sm:w-auto"
              options={[
                { value: "", label: "All Languages" },
                { value: "ar", label: "Arabic" },
                { value: "en", label: "English" }
              ]}
            />
          </div>

          {/* Owned Courses Grid */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              <div className="col-span-full py-16 text-center text-ink-subtle">
                {t("common.loading")}
              </div>
            ) : filteredOwnedCourses.length === 0 ? (
              <div className="col-span-full py-16 text-center text-ink-subtle border border-dashed rounded-2xl bg-surface/50">
                {"No matching courses found under this filter."}
              </div>
            ) : (
              filteredOwnedCourses.map((course) => {
                const title = course.title;
                const progressRecord = courseProgress.find(p => p.course_id === course.id) || {
                  lessons_completed: 0,
                  completed: false,
                  purchase_date: course.created_at,
                  study_status: "not_started"
                };

                const lessonsCount = course.lessons_count || 5;
                const lessonsCompleted = progressRecord.lessons_completed || 0;
                const progressPercent = Math.round((lessonsCompleted / lessonsCount) * 100);
                const purchaseDateStr = progressRecord.purchase_date 
                  ? new Date(progressRecord.purchase_date).toLocaleDateString("en-US")
                  : "N/A";
                
                const isFavorite = favoritesList.includes(course.id);
                const currentStatus = progressRecord.completed ? "completed" : (lessonsCompleted > 0 ? "in_progress" : "not_started");

                return (
                  <Card key={course.id} className="relative overflow-hidden flex flex-col justify-between border border-surface-border hover:shadow-premium transition-all duration-300">
                    <CardHeader
                      title={title}
                      description={`${getCategoryLabel(course.category)} · ${getPublisherTeam(course)}`}
                      action={
                        <button 
                          onClick={() => toggleCourseFavorite(course.id)} 
                          className="text-lg hover:scale-110 transition-transform p-1"
                          title={"Favorite"}
                        >
                          {isFavorite ? "️" : ""}
                        </button>
                      }
                      icon="[EDU]"
                    />
                    <CardBody className="space-y-4 pt-0 text-start">
                      <div className="text-xs text-ink-muted space-y-1.5">
                        <div className="flex justify-between">
                          <span>{"Instructor:"}</span>
                          <span className="font-bold text-ink">{getPublisherName(course)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>{"Language:"}</span>
                          <span className="font-semibold text-ink uppercase">{course.language || "ar"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>{"Purchase Date:"}</span>
                          <span className="font-semibold text-ink">{purchaseDateStr}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>{"Total Hours:"}</span>
                          <span className="font-semibold text-ink">{course.total_hours || 3}h</span>
                        </div>
                      </div>

                      {/* Visual Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-ink-subtle">{"Progress:"}</span>
                          <span className="font-bold text-brand">{lessonsCompleted} / {lessonsCount} ({progressPercent}%)</span>
                        </div>
                        <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-surface-border/50">
                          <div className="bg-brand h-full transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                        </div>
                      </div>
                    </CardBody>

                    <CardBody className="pt-0 space-y-3">
                      <div className="flex items-center justify-between border-t border-surface-border/50 pt-3">
                        <div className="flex items-center gap-1.5">
                          <Badge tone={progressRecord.completed ? "success" : (lessonsCompleted > 0 ? "info" : "neutral")}>
                            {progressRecord.completed ? ("Completed") : (lessonsCompleted > 0 ? ("In Progress") : ("Not Started"))}
                          </Badge>
                          {progressRecord.study_status === "paused" && (
                            <Badge tone="warning">{"Paused"}</Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* Pause/Resume Toggle */}
                          {!progressRecord.completed && (
                            <button
                              onClick={() => updateCourseStatus(course.id, progressRecord.study_status === "paused" ? "in_progress" : "paused")}
                              className="text-xs text-ink-subtle hover:text-brand px-1.5 py-1 border border-surface-border rounded-lg bg-surface hover:bg-surface-subtle"
                              title={progressRecord.study_status === "paused" ? ("Resume study") : ("Pause study")}
                            >
                              {progressRecord.study_status === "paused" ? "▶️" : "️"}
                            </button>
                          )}
                          <Button size="sm" variant="outline" onClick={() => handleOpenCourse(course)}>
                            [LINK] {"Link"}
                          </Button>
                          <Button 
                            size="sm" 
                            variant="primary" 
                            onClick={() => handleStudyCourse(course)}
                            disabled={course.deadline ? new Date() > new Date(course.deadline) : false}
                          >
                            {(course.deadline && new Date() > new Date(course.deadline)) ? "[BLOCKED] Past Deadline" : "[LIB] Study"}
                          </Button>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                );
              })
            )}
          </div>
        </>
      )}

      {/* TAB: ROADMAP PROGRESS VIEW */}
      {activeSubTab === "roadmap" && activeRoadmapInfo && (
        <div className="space-y-6 text-start">
          <Card className="border-brand/30 bg-brand/[0.01]">
            <CardHeader
              title={`Assigned Roadmap: ${activeRoadmapInfo.roadmap.title}`}
              description={activeRoadmapInfo.roadmap.description}
            />
            <CardBody className="grid gap-6 md:grid-cols-3 border-t border-surface-border/50 pt-4">
              <div className="space-y-1.5">
                <span className="text-xs text-ink-subtle block">{"Roadmap Completion"}</span>
                <strong className="text-2xl text-ink font-mono">{activeRoadmapInfo.completionPercent}%</strong>
                <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-surface-border/50 mt-1">
                  <div className="bg-brand h-full transition-all duration-300" style={{ width: `${activeRoadmapInfo.completionPercent}%` }} />
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-ink-subtle block">{"Remaining Courses"}</span>
                <strong className="text-xl text-ink font-mono">{activeRoadmapInfo.remainingCount} / {activeRoadmapInfo.totalCount}</strong>
                <p className="text-[10px] text-ink-muted mt-0.5">{`Estimated remaining time: ${activeRoadmapInfo.remainingHours} hours`}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-ink-subtle block">{"Next Recommended Action"}</span>
                {activeRoadmapInfo.nextCourse ? (
                  <div>
                    <strong className="text-xs text-brand block truncate">{activeRoadmapInfo.nextCourse.title}</strong>
                    <Button 
                      size="sm" 
                      variant="primary" 
                      className="h-7 text-[10px] mt-1.5" 
                      onClick={() => handleStudyCourse(activeRoadmapInfo.nextCourse!)}
                      disabled={activeRoadmapInfo.nextCourse?.deadline ? new Date() > new Date(activeRoadmapInfo.nextCourse.deadline) : false}
                    >
                      {(activeRoadmapInfo.nextCourse?.deadline && new Date() > new Date(activeRoadmapInfo.nextCourse.deadline)) ? "[BLOCKED] Past Deadline" : "[LIB] Study Course"}
                    </Button>
                  </div>
                ) : (
                  <strong className="text-success text-sm block font-bold"> {"You finished this roadmap!"}</strong>
                )}
              </div>
            </CardBody>
          </Card>

          {/* Roadmap Steps list */}
          <div className="relative border-s-2 border-brand/20 ms-4 space-y-8 py-2">
            {activeRoadmapInfo.courses.map((course, idx) => {
              const stepNum = idx + 1;
              const progress = courseProgress.find(p => p.user_id === user?.id && p.course_id === course.id);
              const isCompleted = progress?.completed || false;
              const isUnlocked = idx === 0 || (courseProgress.find(p => p.user_id === user?.id && p.course_id === activeRoadmapInfo.courses[idx - 1]?.id)?.completed);

              return (
                <div key={course.id} className="relative ps-6">
                  {/* Step bullet indicator */}
                  <div className={cn(
                    "absolute -start-[11px] top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-bold shadow-sm",
                    isCompleted 
                      ? "bg-emerald-600 border-emerald-500 text-white" 
                      : (isUnlocked ? "bg-brand border-brand text-white animate-pulse" : "bg-surface border-surface-border text-ink-subtle")
                  )}>
                    {isCompleted ? "[OK]" : stepNum}
                  </div>

                  <div className={cn(
                    "p-4 rounded-xl border bg-surface flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all duration-300",
                    isUnlocked ? "border-surface-border hover:border-brand/40" : "border-surface-border/55 opacity-60"
                  )}>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-ink">{course.title}</h4>
                        {!isUnlocked && <span className="text-xs">[LOCK] {"Locked"}</span>}
                      </div>
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-xl">{course.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isUnlocked ? (
                        <>
                          <Button 
                            size="sm" 
                            variant={isCompleted ? "outline" : "primary"} 
                            onClick={() => handleStudyCourse(course)}
                            disabled={course.deadline ? new Date() > new Date(course.deadline) : false}
                          >
                            {(course.deadline && new Date() > new Date(course.deadline)) ? "[BLOCKED] Past Deadline" : (isCompleted ? "Review [LIB]" : "Study Course ")}
                          </Button>
                        </>
                      ) : (
                        <span className="text-[10px] text-ink-subtle italic">{"Complete previous step to unlock"}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: SUBMIT NEW COURSE PROPOSAL */}
      {activeSubTab === "submit" && (
        <Card className="text-start">
          <CardHeader
            title={"Propose New Course to Platform"}
            description={"Submit pathway details for administrative approval."}
          />
          <CardBody>
            <form onSubmit={handleSubmitCourse} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-1">
                <Input
                  label={"Pathway Title *"}
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Audio Engineering Basics"
                />
              </div>

              <div className="bg-surface-subtle p-3 rounded-lg border border-surface-border grid gap-2 sm:grid-cols-2 text-xs text-ink-muted">
                <div>
                  <span className="font-semibold block mb-0.5">{"Publisher (Way Makers Member):"}</span>
                  <span className="text-ink font-bold">{user?.full_name || "You"}</span>
                </div>
                <div>
                  <span className="font-semibold block mb-0.5">{"Publisher Team:"}</span>
                  <span className="text-ink font-bold">{user?.team_id ? (getStoreTeams().find(t => t.id === user.team_id)?.name || "Team") : "Way Makers"}</span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-1">
                <Textarea
                  label={"Pathway Description *"}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write an engaging summary for buyers..."
                  rows={3}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-ink-muted uppercase">
                    {"Category *"}
                  </label>
                  <AccessibleSelect
                    aria-label="Category *"
                    value={category}
                    onChange={setCategory}
                    required
                    options={AVAILABLE_CATEGORIES.map((cat) => ({ value: cat.id, label: cat.nameEn }))}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-ink-muted uppercase">
                    {"Difficulty"}
                  </label>
                  <AccessibleSelect
                    aria-label="Difficulty"
                    value={difficulty}
                    onChange={setDifficulty as any}
                    options={[
                      { value: "beginner", label: "Beginner" },
                      { value: "intermediate", label: "Intermediate" },
                      { value: "advanced", label: "Advanced" }
                    ]}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-ink-muted uppercase">
                    {"Pathway Language *"}
                  </label>
                  <AccessibleSelect
                    aria-label="Pathway Language *"
                    value={language}
                    onChange={setLanguage}
                    required
                    options={[
                      { value: "ar", label: "Arabic" },
                      { value: "en", label: "English" }
                    ]}
                  />
                </div>
                <Input
                  label={"Purchase Price (Coins 🪙) *"}
                  type="number"
                  min="0"
                  required
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-ink-muted uppercase">
                    {"Estimated Duration *"}
                  </label>
                  <AccessibleSelect
                    aria-label="Estimated Duration *"
                    value={duration}
                    onChange={setDuration}
                    required
                    options={[
                      { value: "", label: "-- Select Duration --" },
                      ...DURATION_OPTIONS.map((opt) => ({ value: opt.id, label: opt.en })),
                      ...(!DURATION_OPTIONS.some(opt => opt.id === duration) && duration ? [{ value: duration, label: duration }] : [])
                    ]}
                  />
                </div>
                <Input
                  label={"Total Hours *"}
                  type="number"
                  min="1"
                  required
                  value={totalHours}
                  onChange={(e) => setTotalHours(Number(e.target.value) || 5)}
                />
                <Input
                  label={"Sessions Count *"}
                  type="number"
                  min="1"
                  required
                  value={lessonsCount}
                  onChange={(e) => setSessionsCount(Number(e.target.value) || 5)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={"Direct Course URL *"}
                  required
                  placeholder="https://..."
                  value={directLink}
                  onChange={(e) => setDirectLink(e.target.value)}
                />

                <Input
                  label={"Pathway Deadline"}
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>

              {/* Targeting for Proposed Course */}
              <div className="border-t border-surface-border pt-4 space-y-4">
                <h4 className="text-sm font-semibold text-ink">
                  {"Target Visibility & Scope"}
                </h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-ink-muted uppercase">
                      {"Who can see this course?"}
                    </label>
                    <AccessibleSelect
                      aria-label="Who can see this course?"
                      value={visibility}
                      onChange={(val) => {
                        setVisibility(val as any);
                        setTargetId("");
                      }}
                      options={[
                        { value: "all", label: "All Employees" },
                        { value: "team", label: "Specific Team" },
                        { value: "employee", label: "Specific Employee" }
                      ]}
                    />
                  </div>

                  {visibility !== "all" && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-ink-muted uppercase">
                        {visibility === "team"
                          ? ("Select Target Team")
                          : ("Select Target Member")}
                      </label>
                      <AccessibleSelect
                        aria-label={visibility === "team" ? "Select Target Team" : "Select Target Member"}
                        value={targetId}
                        onChange={setTargetId}
                        required
                        options={[
                          { value: "", label: "-- Select --" },
                          ...(visibility === "team"
                            ? getStoreTeams().map((t: any) => ({ value: t.id, label: t.name }))
                            : getStoreUsers().map((u: any) => ({ value: u.id, label: `${u.full_name} (${u.email})` })))
                        ]}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-surface-border/50">
                <Button type="submit" variant="primary" className="gap-1">
                  [OUT] {"Submit Course for Review"}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* CONTINUOUS STUDY / CHECKLIST MODAL */}
      {activeLearningCourse && (
        <Modal
          open={!!activeLearningCourse}
          onClose={() => setActiveLearningCourse(null)}
          title={`Study Course: ${activeLearningCourse.title}`}
        >
          <div className="space-y-4 text-start max-h-[70vh] overflow-y-auto px-1">
            <p className="text-xs text-ink-muted leading-relaxed">
              {"You can open the course contents link, and check off each lesson below as you complete them to track your progress."}
            </p>

            <div className="flex justify-between items-center bg-surface-subtle p-3 rounded-lg border border-surface-border">
              <span className="text-xs font-semibold text-ink-muted">{"Pathway Link:"}</span>
              <Button size="sm" onClick={() => handleOpenCourse(activeLearningCourse)}>
                [LINK] {"Open Original Course"}
              </Button>
            </div>

            <LearningTimer courseId={activeLearningCourse.id} />

            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold text-ink-muted uppercase">{"Pathway Sessions Checklist"}</h4>
              <div className="grid gap-2 border border-surface-border/50 p-3 rounded-lg bg-surface/50">
                {Array.from({ length: activeLearningCourse.lessons_count || 5 }).map((_, idx) => {
                  const lessonNum = idx + 1;
                  const progress = courseProgress.find(p => p.user_id === user?.id && p.course_id === activeLearningCourse.id) || {
                    lessons_completed: 0
                  };
                  const isCompleted = lessonNum <= progress.lessons_completed;

                  return (
                    <label key={idx} className={cn(
                      "flex items-center justify-between p-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-all hover:bg-surface-subtle",
                      isCompleted 
                        ? "bg-brand/[0.03] border-brand/30 text-brand" 
                        : "bg-surface border-surface-border text-ink-muted"
                    )}>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isCompleted}
                          onChange={(e) => handleToggleSession(
                            activeLearningCourse.id, 
                            idx, 
                            e.target.checked,
                            activeLearningCourse.lessons_count || 5
                          )}
                          className="w-4 h-4 rounded text-brand focus:ring-brand accent-brand"
                        />
                        <span>
                          {`Session ${lessonNum}: Learning content`}
                        </span>
                      </div>
                      {isCompleted && <span className="text-[10px] bg-brand/10 px-1.5 py-0.5 rounded font-bold">{"Done"}</span>}
                    </label>
                  );
                })}
              </div>
            </div>

            {(() => {
              const progress = courseProgress.find(p => p.user_id === user?.id && p.course_id === activeLearningCourse.id);
              const allSessionsDone = (progress?.lessons_completed || 0) >= (activeLearningCourse.lessons_count || 5);
              if (allSessionsDone) {
                return <FinalReportSubmission courseId={activeLearningCourse.id} progress={progress} />;
              }
              return null;
            })()}

            <CourseNotesDrawer courseId={activeLearningCourse.id} />

            <div className="flex gap-2 justify-end pt-4 border-t border-surface-border">
              <Button onClick={() => setActiveLearningCourse(null)}>
                {"Close"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
