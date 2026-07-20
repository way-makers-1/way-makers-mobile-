"use client";

import { AccessibleSelect } from "@/components/ui/AccessibleSelect";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea } from "@/components/ui/Input";
import { CoinIcon, SearchIcon, ClockIcon, CheckIcon } from "@/components/ui/Icon";
import { sound } from "@/lib/utils/sound";
import { cn } from "@/lib/utils/cn";
import { getStoreCourses, buyStoreCourse, createStoreCourse, updateStoreCourse, deleteStoreCourse, getStoreUsers, getStoreTeams } from "@/lib/data/store";
import type { Course } from "@/lib/types";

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

export default function MarketplacePage() {
  const { t } = useI18n();
  const { user, refreshUser } = useAuth();
  const { teams, refreshStore } = useStore();
  const router = useRouter();

  const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";

  // Navigation states
  const [activeTab, setActiveTab] = useState<"catalog" | "publish" | "admin">("catalog");
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("");
  const [selectedPrice, setSelectedPrice] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("");

  // Modal / Detail states
  const [purchaseCourse, setPurchaseCourse] = useState<Course | null>(null);
  const [selectedCourseDetails, setSelectedCourseDetails] = useState<Course | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Toast notifications
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error">("success");

  // Form states for Course Publish/Edit
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [skillLevel, setSkillLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [duration, setDuration] = useState("");
  const [totalHours, setTotalHours] = useState(0);
  const [lessonsCount, setLessonsCount] = useState(5);
  const [language, setLanguage] = useState("ar");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [learningOutcomes, setLearningOutcomes] = useState("");
  const [targetAudienceInput, setTargetAudienceInput] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [directLink, setDirectLink] = useState("");
  const [deadline, setDeadline] = useState("");
  const [publishDate, setPublishDate] = useState("");
  const [priceType, setPriceType] = useState<"free" | "coins" | "preview">("free");
  const [priceCoins, setPriceCoins] = useState(0);

  // Target team / scope settings
  const [targetScope, setTargetScope] = useState<"all" | "one" | "multiple">("all");
  const [selectedSingleTeam, setSelectedSingleTeam] = useState("");
  const [selectedMultipleTeams, setSelectedMultipleTeams] = useState<string[]>([]);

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
    return course.instructor_name || "Way Makers Member";
  };

  const getPublisherTeam = (course: Course) => {
    if (course.creator?.team) {
      return course.creator.team.name;
    }
    return course.instructor_team || "Way Makers Platform";
  };

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      if (isMock) {
        // Mock fallback using localStorage
        const allCourses = getStoreCourses();
        const allUsers = getStoreUsers();
        const allTeams = getStoreTeams();
        const userId = user?.id || "";
        const role = user?.role || "member";
        const isAdmin = role === "admin" || role === "owner" || role === "super_admin";
        
        const mapped = allCourses.map((c) => {
          const creatorUser = allUsers.find(u => u.id === c.creator_id);
          const creatorTeam = creatorUser?.team_id ? allTeams.find(t => t.id === creatorUser.team_id) : null;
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
            is_purchased: c.buyers?.includes(userId) || c.creator_id === userId
          };
        }).filter((c) => {
          if (isAdmin || c.creator_id === userId) return true;
          const isPublished = !c.published_at || new Date(c.published_at) <= new Date();
          return c.status === "approved" && isPublished;
        });
        
        setCourses(mapped);
      } else {
        // Real API call
        const res = await fetch("/api/marketplace", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load marketplace courses");
        const data = await res.json();
        setCourses(data.courses || []);
      }
    } catch (e: unknown) {
      triggerToast((e as Error).message || "Error loading courses", "error");
    } finally {
      setLoading(false);
    }
  }, [isMock, user]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleOpenCourse = (course: Course) => {
    const url = course.direct_link;
    if (!url) return;
    // CRITICAL: The URL is opened EXACTLY as stored — no preprocessing, no
    // prefix addition, no encoding, no decoding, no normalization.
    // This preserves coupon codes, affiliate params, tracking tokens, etc.
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handlePurchase = async () => {
    if (!purchaseCourse) return;
    setPurchasing(true);
    try {
      const price = purchaseCourse.price_type === "coins" ? purchaseCourse.price_coins || 0 : 0;
      if (user && (user.coins_balance || 0) < price) {
        throw new Error("Insufficient coins balance");
      }

      if (isMock) {
        const res = buyStoreCourse(user?.id || "", purchaseCourse.id);
        if (!res.success) throw new Error(res.error);
      } else {
        const res = await fetch("/api/marketplace/purchase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId: purchaseCourse.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Purchase failed");
      }

      sound.playPurchase();
      triggerToast(
        `Course "${purchaseCourse.title}" purchased successfully!`,
        "success"
      );

      setPurchaseCourse(null);
      setSelectedCourseDetails(null);
      refreshUser();
      refreshStore();
      router.refresh();
      await loadCourses();
    } catch (e: unknown) {
      triggerToast((e as Error).message || "Purchase failed", "error");
    } finally {
      setPurchasing(false);
    }
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !directLink || totalHours === undefined || totalHours === null || lessonsCount === undefined || lessonsCount === null) {
      triggerToast("Please fill in all mandatory fields (Title, Description, URL, Hours, Lessons)", "error");
      return;
    }

    // Determine target audience list from scope selection
    let audience: string[] = ["all"];
    if (targetScope === "one" && selectedSingleTeam) {
      audience = [selectedSingleTeam];
    } else if (targetScope === "multiple" && selectedMultipleTeams.length > 0) {
      audience = [...selectedMultipleTeams];
    }

    const payload: any = {
      title,
      description,
      category,
      skill_level: skillLevel,
      estimated_duration: duration || `${totalHours} hours`,
      total_hours: Number(totalHours) || 0,
      lessons_count: Number(lessonsCount) || 0,
      language,
      required_skills: requiredSkills.split(",").map(s => s.trim()).filter(Boolean),
      learning_outcomes: learningOutcomes.split("\n").map(s => s.trim()).filter(Boolean),
      target_audience: audience,
      cover_image_url: coverImageUrl || null,
      direct_link: directLink,
      deadline: deadline || null,
      price_type: priceType,
      price_coins: priceType === "coins" ? Number(priceCoins) || 0 : 0,
    };

    if (isAdmin && publishDate) {
      try {
        payload.published_at = new Date(publishDate).toISOString();
      } catch(e) {}
    }

    try {
      if (isMock) {
        if (editingCourse) {
          updateStoreCourse(editingCourse.id, payload);
        } else {
          createStoreCourse({
            ...payload,
            creator_id: user?.id || "",
            // Fallback instructor fields in database in mock mode
            instructor_name: user?.full_name || "Instructor",
            instructor_team: user?.team_id ? (teams.find(t => t.id === user.team_id)?.name || "Team") : "Way Makers",
            status: user?.role === "admin" || user?.role === "owner" ? "approved" : "pending_review",
            buyers: []
          });
        }
      } else {
        const endpoint = "/api/marketplace";
        const method = editingCourse ? "PATCH" : "POST";
        const body = editingCourse ? { courseId: editingCourse.id, updates: payload } : payload;

        const res = await fetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) throw new Error((await res.json()).error);
      }

      triggerToast(
        (editingCourse ? "Course updated successfully!" : (isAdmin ? "Course published successfully!" : "Thank you for publishing this course, please wait for approval from the administration")),
        "success"
      );

      setShowPublishModal(false);
      setEditingCourse(null);
      resetForm();
      router.refresh();
      await loadCourses();
    } catch (e: unknown) {
      triggerToast((e as Error).message || "Failed to publish course", "error");
    }
  };

  const handleAdminAction = async (courseId: string, updates: Partial<Course>) => {
    try {
      if (isMock) {
        updateStoreCourse(courseId, updates);
      } else {
        const res = await fetch("/api/marketplace", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId, updates }),
        });
        if (!res.ok) throw new Error((await res.json()).error);
      }
      triggerToast("Course status updated!", "success");
      await loadCourses();
    } catch (e: unknown) {
      triggerToast((e as Error).message || "Failed to perform action", "error");
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!window.confirm("Are you sure you want to delete this course?")) return;
    try {
      if (isMock) {
        deleteStoreCourse(courseId);
      } else {
        const res = await fetch(`/api/marketplace?courseId=${courseId}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error((await res.json()).error);
      }
      triggerToast("Course deleted successfully", "success");
      await loadCourses();
    } catch (e: unknown) {
      triggerToast((e as Error).message || "Failed to delete course", "error");
    }
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setTitle(course.title);
    setDescription(course.description);
    setCategory(course.category || "general");
    setSkillLevel(course.skill_level || course.difficulty || "beginner");
    setDuration(course.estimated_duration || "");
    setTotalHours(course.total_hours || 0);
    setLessonsCount(course.lessons_count || 5);
    setLanguage(course.language || "ar");
    setRequiredSkills(course.required_skills?.join(", ") || "");
    setLearningOutcomes(course.learning_outcomes?.join("\n") || "");
    setCoverImageUrl(course.cover_image_url || "");
    setDirectLink(course.direct_link || "");
    setDeadline(course.deadline || "");
    setPriceType(course.price_type || "free");
    setPriceCoins(course.price_coins || 0);

    // Map audience back to scope states
    const aud = course.target_audience || [];
    if (aud.length === 0 || aud.includes("all")) {
      setTargetScope("all");
    } else if (aud.length === 1) {
      setTargetScope("one");
      setSelectedSingleTeam(aud[0]);
    } else {
      setTargetScope("multiple");
      setSelectedMultipleTeams(aud);
    }

    setShowPublishModal(true);
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCategory("general");
    setSkillLevel("beginner");
    setDuration("");
    setTotalHours(0);
    setLessonsCount(5);
    setLanguage("ar");
    setRequiredSkills("");
    setLearningOutcomes("");
    setCoverImageUrl("");
    setDirectLink("");
    setDeadline("");
    setPriceType("free");
    setPriceCoins(0);
    setTargetScope("all");
    setSelectedSingleTeam("");
    setSelectedMultipleTeams([]);
  };

  const toggleMultipleTeamSelection = (teamId: string) => {
    setSelectedMultipleTeams((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );
  };

  const isAdmin = user?.role === "admin" || user?.role === "owner" || user?.role === "super_admin";

  // Filtering catalog
  const catalogCourses = courses.filter((c) => {
    const titleText = c.title;
    const descText = c.description;
    const matchesSearch = titleText.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          descText.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          getPublisherName(c).toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.category.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = !selectedCategory || c.category === selectedCategory;
    const matchesLevel = !selectedLevel || (c.skill_level || c.difficulty) === selectedLevel;
    const matchesPrice = !selectedPrice || c.price_type === selectedPrice;
    const matchesLanguage = !selectedLanguage || c.language === selectedLanguage;

    return matchesSearch && matchesCategory && matchesLevel && matchesPrice && matchesLanguage;
  });

  // Extract unique categories
  const categories = Array.from(new Set(courses.map(c => c.category)));

  // Analytics helper (only for admin)
  const totalRevenue = courses.reduce((acc, cur) => acc + (cur.purchases_count || 0) * (cur.price_coins || 0), 0);
  const totalPurchases = courses.reduce((acc, cur) => acc + (cur.purchases_count || 0), 0);
  const totalViews = courses.reduce((acc, cur) => acc + (cur.views_count || 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 text-start">
      {/* Toast Notification */}
      {toastMsg && (
        <div className={cn(
          "fixed bottom-4 end-4 z-[100] rounded-lg px-4 py-3 text-sm font-medium shadow-lg animate-bounce text-white",
          toastType === "success" ? "bg-emerald-600" : "bg-rose-600"
        )}>
          {toastType === "success" ? "[OK]✔" : "[X]"} {toastMsg}
        </div>
      )}

      {/* Header and Coins Status */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">{t("marketplace.title")}</h2>
          <p className="mt-1 text-ink-muted">{t("marketplace.subtitle")}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-xl bg-brand/5 border border-brand/10 p-3">
            <CoinIcon className="text-brand shrink-0" size={22} />
            <div>
              <p className="text-[10px] font-semibold text-brand uppercase tracking-wider">
                {"Your Coins"}
              </p>
              <p className="text-lg font-bold text-ink">{user?.coins_balance ?? 0}</p>
            </div>
          </div>
          <Button onClick={() => { resetForm(); setEditingCourse(null); setShowPublishModal(true); }} className="bg-brand text-brand-fg">
            + {"Publish Course"}
          </Button>
        </div>
      </div>

      {/* Tabs Control */}
      <div className="flex gap-2 border-b border-surface-border pb-px">
        <button
          onClick={() => setActiveTab("catalog")}
          className={cn(
            "pb-3 text-sm font-semibold border-b-2 px-1 transition-all",
            activeTab === "catalog" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink"
          )}
        >
          Browse Catalog
        </button>
        <button
          onClick={() => setActiveTab("publish")}
          className={cn(
            "pb-3 text-sm font-semibold border-b-2 px-1 transition-all",
            activeTab === "publish" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink"
          )}
        >
          My Courses
        </button>
        {isAdmin && (
          <button
            onClick={() => setActiveTab("admin")}
            className={cn(
              "pb-3 text-sm font-semibold border-b-2 px-1 transition-all",
              activeTab === "admin" ? "border-brand text-brand" : "border-transparent text-ink-subtle hover:text-ink"
            )}
          >
            Admin Console
          </button>
        )}
      </div>

      {/* TAB 1: CATALOG */}
      {activeTab === "catalog" && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="grid gap-3 sm:grid-cols-5 bg-surface-subtle p-4 rounded-xl border border-surface-border">
            <div className="relative">
              <SearchIcon className="absolute top-1/2 start-3 -translate-y-1/2 text-ink-subtle" size={16} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={"Search course..."}
                className="w-full rounded-lg border border-surface-border bg-surface py-2 ps-9 pe-3 text-sm text-ink focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>
            
            <AccessibleSelect
              aria-label="Filter by Category"
              value={selectedCategory}
              onChange={setSelectedCategory}
              className="w-full"
              options={[
                { value: "", label: "All Categories" },
                ...categories.map((cat) => ({ value: cat, label: getCategoryLabel(cat) }))
              ]}
            />

            <AccessibleSelect
              aria-label="Filter by Level"
              value={selectedLevel}
              onChange={setSelectedLevel}
              className="w-full"
              options={[
                { value: "", label: "All Levels" },
                { value: "beginner", label: "Beginner" },
                { value: "intermediate", label: "Intermediate" },
                { value: "advanced", label: "Advanced" }
              ]}
            />

            <AccessibleSelect
              aria-label="Filter by Language"
              value={selectedLanguage}
              onChange={setSelectedLanguage}
              className="w-full"
              options={[
                { value: "", label: "All Languages" },
                { value: "ar", label: "Arabic" },
                { value: "en", label: "English" }
              ]}
            />

            <AccessibleSelect
              aria-label="Filter by Price"
              value={selectedPrice}
              onChange={setSelectedPrice}
              className="w-full"
              options={[
                { value: "", label: "All Prices" },
                { value: "free", label: "Free" },
                { value: "coins", label: "Coins Only" },
                { value: "preview", label: "Free Preview" }
              ]}
            />
          </div>

          {/* Catalog list */}
          {catalogCourses.length === 0 ? (
            <Card>
              <CardBody className="py-12 text-center text-ink-subtle">
                {"No courses matching filters."}
              </CardBody>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {catalogCourses.map((course) => {
                const isOwned = course.is_purchased || course.creator_id === user?.id;
                const level = course.skill_level || course.difficulty || "beginner";
                const hasDeadlinePassed = course.enrollment_deadline ? new Date() > new Date(course.enrollment_deadline) : false;
                
                return (
                  <Card key={course.id} className={cn(
                    "hover:shadow-raised transition-all flex flex-col justify-between border relative overflow-hidden",
                    course.is_featured ? "border-brand/40 bg-brand/[0.02]" : "border-surface-border"
                  )}>
                    <CardBody className="p-5 flex flex-col justify-between h-full space-y-4">
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-bold text-brand bg-brand/10 uppercase tracking-widest px-2.5 py-0.5 rounded-full">
                            {getCategoryLabel(course.category)}
                          </span>
                            {course.is_featured && (
                              <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                                 {"Featured"}
                              </span>
                            )}
                            {(isAdmin || course.creator_id === user?.id) && course.published_at && new Date(course.published_at) > new Date() && (
                              <span className="text-[10px] font-bold text-orange-600 bg-orange-600/10 px-2 py-0.5 rounded-full" title={new Date(course.published_at).toLocaleString()}>
                                 ⏳ {"Scheduled"}
                              </span>
                            )}
                        </div>

                        {/* Thumbnail or placeholder */}
                        <div className="h-36 bg-slate-900 border border-surface-border/50 rounded-lg flex items-center justify-center relative overflow-hidden">
                          {course.cover_image_url ? (
                            <img src={course.cover_image_url} alt={course.title} className="object-cover w-full h-full" />
                          ) : (
                            <div className="text-5xl select-none">[EDU]</div>
                          )}
                          <div className="absolute top-2 end-2 flex flex-col gap-1 items-end">
                            <Badge tone={course.language === "ar" ? "info" : "warning"} className="text-[10px]">
                              {course.language === "ar" ? "Arabic" : "English"}
                            </Badge>
                            {course.enrollment_deadline && (
                              <Badge tone={hasDeadlinePassed ? "danger" : "info"} className="text-[10px] whitespace-nowrap bg-surface shadow-sm">
                                {hasDeadlinePassed ? "Expired" : `⏳ ${new Date(course.enrollment_deadline).toLocaleDateString()}`}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedCourseDetails(course)}
                          className="text-base font-bold text-ink hover:text-brand text-start focus:outline-none focus-visible:underline line-clamp-1 transition-colors w-full"
                          aria-label={`Course details: ${course.title}`}
                        >
                          {course.title}
                        </button>
                        <p className="text-xs text-ink-muted line-clamp-2">
                          {course.description}
                        </p>
                      </div>

                      <div className="space-y-3 pt-3 border-t border-surface-border">
                        {/* Meta indicators */}
                        <div className="flex items-center justify-between text-[11px] text-ink-muted">
                          <span className="flex items-center gap-1">
                            <ClockIcon size={12} />
                            {course.estimated_duration || `${course.total_hours}h`}
                          </span>
                          <span>
                            {course.lessons_count} {"lessons"}
                          </span>
                          <span className="capitalize bg-surface-subtle px-1.5 py-0.5 rounded text-[10px]">
                            {t(`learning.difficulty.${level}`)}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-xs text-ink-muted">
                          <span>{`By ${getPublisherName(course)}`}</span>
                          <span className="text-[10px] text-ink-subtle italic">{getPublisherTeam(course)}</span>
                        </div>

                        {/* Price & Primary Actions */}
                        <div className="flex items-center justify-between pt-2">
                          <div>
                            {course.price_type === "free" ? (
                              <Badge tone="success" className="text-xs font-semibold">{"Free"}</Badge>
                            ) : course.price_type === "preview" ? (
                              <Badge tone="warning" className="text-xs font-semibold">{"Free Preview"}</Badge>
                            ) : (
                              <span className="flex items-center gap-1 font-bold text-brand text-sm">
                                <CoinIcon size={16} />
                                {course.price_coins}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Button onClick={() => setSelectedCourseDetails(course)} size="sm" variant="outline">
                              [SCH] {"Details"}
                            </Button>
                            {isOwned ? (
                              <Button onClick={() => handleOpenCourse(course)} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold" size="sm">
                                [UNLK] {"Open Link"}
                              </Button>
                            ) : (
                              <Button 
                                onClick={() => setPurchaseCourse(course)} 
                                className={cn("text-brand-fg font-semibold", hasDeadlinePassed ? "bg-surface-border text-ink-muted" : "bg-brand")} 
                                size="sm"
                                disabled={hasDeadlinePassed}
                              >
                                 {hasDeadlinePassed ? "Expired" : "Buy"}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY COURSES */}
      {activeTab === "publish" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-ink">{"My Published Courses"}</h3>
          </div>

          {courses.filter(c => c.creator_id === user?.id).length === 0 ? (
            <Card>
              <CardBody className="py-12 text-center text-ink-subtle">
                {"You haven't published any courses yet."}
              </CardBody>
            </Card>
          ) : (
            <div className="grid gap-4">
              {courses.filter(c => c.creator_id === user?.id).map((course) => (
                <Card key={course.id} className="border-surface-border bg-surface/50">
                  <CardBody className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-bold text-ink">{course.title}</h4>
                        <Badge tone={
                          course.status === "approved" ? "success" : 
                          course.status === "pending_review" ? "warning" : "danger"
                        }>
                          {course.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-muted">{course.category} • {course.estimated_duration} • {course.price_type}</p>
                      
                      {/* Creator stats */}
                      <div className="flex items-center gap-4 pt-2 text-[11px] text-brand font-medium">
                        <span> {`Views: ${course.views_count || 0}`}</span>
                        <span> {`Purchases: ${course.purchases_count || 0}`}</span>
                        <span> {`Rating: ${course.average_rating || 0}`}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button onClick={() => openEditModal(course)} size="sm" variant="outline">
                        [EDIT]️ {"Edit"}
                      </Button>
                      <Button onClick={() => handleDeleteCourse(course.id)} size="sm" className="bg-rose-600 text-white hover:bg-rose-500">
                        [DEL]️ {"Delete"}
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ADMIN CONSOLE */}
      {activeTab === "admin" && isAdmin && (
        <div className="space-y-6">
          {/* Global Analytics Section */}
          <div className="grid gap-4 sm:grid-cols-4">
            <Card className="bg-surface-subtle">
              <CardBody className="p-4">
                <p className="text-xs text-ink-muted">{"Total Coin Revenue"}</p>
                <p className="text-xl font-bold text-brand mt-1">🪙 {totalRevenue.toLocaleString()}</p>
              </CardBody>
            </Card>
            <Card className="bg-surface-subtle">
              <CardBody className="p-4">
                <p className="text-xs text-ink-muted">{"Total Course Purchases"}</p>
                <p className="text-xl font-bold text-ink mt-1"> {totalPurchases}</p>
              </CardBody>
            </Card>
            <Card className="bg-surface-subtle">
              <CardBody className="p-4">
                <p className="text-xs text-ink-muted">{"Total Platform Views"}</p>
                <p className="text-xl font-bold text-ink mt-1"> {totalViews}</p>
              </CardBody>
            </Card>
            <Card className="bg-surface-subtle">
              <CardBody className="p-4">
                <p className="text-xs text-ink-muted">{"Total Courses"}</p>
                <p className="text-xl font-bold text-ink mt-1">[LIB] {courses.length}</p>
              </CardBody>
            </Card>
          </div>

          <h3 className="text-lg font-bold text-ink">{"Manage Platform Courses"}</h3>

          <div className="grid gap-4">
            {courses.map((course) => (
              <Card key={course.id} className="border-surface-border">
                <CardBody className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-ink">{course.title}</h4>
                      <Badge tone={course.status === "approved" ? "success" : course.status === "rejected" ? "danger" : "warning"}>
                        {course.status}
                      </Badge>
                      {course.is_featured && (
                        <span className="text-[10px] bg-amber-500/15 text-amber-500 px-2 py-0.5 rounded font-bold">Featured</span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted">
                      {`Publisher: ${getPublisherName(course)} (${getPublisherTeam(course)}) • Category: ${getCategoryLabel(course.category)}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {course.status !== "approved" && (
                      <Button onClick={() => handleAdminAction(course.id, { status: "approved" })} size="sm" className="bg-emerald-600 text-white hover:bg-emerald-500">
                        [OK]️ {"Approve"}
                      </Button>
                    )}
                    {course.status !== "rejected" && (
                      <Button onClick={() => handleAdminAction(course.id, { status: "rejected" })} size="sm" className="bg-rose-600 text-white hover:bg-rose-500">
                        [X] {"Reject"}
                      </Button>
                    )}
                    <Button onClick={() => handleAdminAction(course.id, { is_featured: !course.is_featured })} size="sm" variant="outline">
                       {course.is_featured ? ("Unfeature") : ("Feature")}
                    </Button>
                    {course.status !== "archived" && (
                      <Button onClick={() => handleAdminAction(course.id, { status: "archived" })} size="sm" variant="outline">
                        [PKG] {"Archive"}
                      </Button>
                    )}
                    <Button onClick={() => openEditModal(course)} size="sm" variant="outline" className="border-brand text-brand hover:bg-brand/10">
                      [EDIT]️ {"Edit"}
                    </Button>
                    <Button onClick={() => handleDeleteCourse(course.id)} size="sm" className="bg-slate-800 text-white hover:bg-slate-700">
                      [DEL]️
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* CONFIRM PURCHASE MODAL */}
      {purchaseCourse && (
        <Modal
          open={!!purchaseCourse}
          onClose={() => setPurchaseCourse(null)}
          title={"Confirm Course Purchase"}
        >
          <div className="space-y-4 text-center">
            <p className="text-sm text-ink-muted">
              {`You are about to purchase the course "${purchaseCourse.title}".`}
            </p>
            <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border flex justify-between items-center">
              <span className="text-xs text-ink-muted">{"Course Cost:"}</span>
              <span className="flex items-center gap-1 font-bold text-brand">
                <CoinIcon size={18} />
                {purchaseCourse.price_coins || 0}
              </span>
            </div>
            
            <div className="flex gap-2 justify-end pt-4 border-t border-surface-border">
              <Button onClick={() => setPurchaseCourse(null)} variant="outline">
                {"Cancel"}
              </Button>
              <Button 
                onClick={handlePurchase} 
                disabled={purchasing || (user?.coins_balance ?? 0) < (purchaseCourse.price_coins || 0)}
                className="bg-brand text-brand-fg font-semibold"
              >
                {purchasing ? ("Buying...") : ("Confirm")}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* DEDICATED COURSE DETAILS MODAL */}
      {selectedCourseDetails && (
        <Modal
          open={!!selectedCourseDetails}
          onClose={() => setSelectedCourseDetails(null)}
          title={"Course Details"}
        >
          <div className="space-y-6 max-h-[80vh] overflow-y-auto px-2">
            <div className="relative h-44 bg-slate-900 rounded-xl border border-surface-border overflow-hidden flex items-center justify-center">
              {selectedCourseDetails.cover_image_url ? (
                <img src={selectedCourseDetails.cover_image_url} alt={selectedCourseDetails.title} className="w-full h-full object-cover" />
              ) : (
                <div className="text-6xl select-none">[EDU]</div>
              )}
              <div className="absolute top-3 end-3 flex gap-2">
                <Badge tone="success">
                  {getCategoryLabel(selectedCourseDetails.category)}
                </Badge>
                <Badge tone="info">
                  {selectedCourseDetails.language === "ar" ? "Arabic" : "English"}
                </Badge>
              </div>
            </div>

            <div className="space-y-2 text-start">
              <h3 className="text-xl font-bold text-ink">
                {selectedCourseDetails.title}
              </h3>
              <div className="text-xs text-ink-muted space-y-1">
                <div>
                  <span className="font-semibold">{"Publisher (Way Makers Member): "}</span>
                  <span>{getPublisherName(selectedCourseDetails)}</span>
                </div>
                <div>
                  <span className="font-semibold">{"Publisher Team: "}</span>
                  <span>{getPublisherTeam(selectedCourseDetails)}</span>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 bg-surface-subtle p-3 rounded-lg border border-surface-border text-center text-xs text-ink-muted">
              <div>
                <span className="block font-bold text-ink text-sm">{selectedCourseDetails.estimated_duration}</span>
                {"Duration"}
              </div>
              <div>
                <span className="block font-bold text-ink text-sm">{selectedCourseDetails.lessons_count}</span>
                {"Lessons"}
              </div>
              <div>
                <span className="block font-bold text-ink text-sm capitalize">{t(`learning.difficulty.${selectedCourseDetails.skill_level || selectedCourseDetails.difficulty || "beginner"}`)}</span>
                {"Difficulty"}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-ink">{"About Course"}</h4>
              <p className="text-xs text-ink-muted leading-relaxed">
                {selectedCourseDetails.description}
              </p>
            </div>

            {selectedCourseDetails.learning_outcomes && selectedCourseDetails.learning_outcomes.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-ink">{"What you will learn"}</h4>
                <ul className="grid gap-2 sm:grid-cols-2 text-xs text-ink-muted">
                  {selectedCourseDetails.learning_outcomes.map((outcome, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-brand shrink-0">[OK]️</span>
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedCourseDetails.required_skills && selectedCourseDetails.required_skills.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-ink">{"Required Skills"}</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCourseDetails.required_skills.map((skill, idx) => (
                    <Badge key={idx} tone="neutral" className="text-[10px]">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Target Audience restrictions display */}
            {selectedCourseDetails.target_audience && selectedCourseDetails.target_audience.length > 0 && !selectedCourseDetails.target_audience.includes("all") && (
              <div className="space-y-2 bg-rose-950/20 border border-rose-500/10 p-3 rounded-lg">
                <h4 className="text-xs font-bold text-rose-400">{"Restricted Audience"}</h4>
                <div className="flex flex-wrap gap-1.5 mt-1 text-[10px] text-rose-300">
                  {selectedCourseDetails.target_audience.map((audId, idx) => {
                    const matchedTeam = teams.find(t => t.id === audId);
                    return (
                      <span key={idx} className="bg-rose-900/30 px-2 py-0.5 rounded border border-rose-500/20">
                        {matchedTeam ? matchedTeam.name : audId}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-surface-border">
              <div>
                <span className="text-xs text-ink-subtle block">{"Price:"}</span>
                {selectedCourseDetails.price_type === "free" ? (
                  <span className="text-emerald-500 font-bold text-sm">{"Free"}</span>
                ) : (
                  <span className="flex items-center gap-1 font-bold text-brand text-sm">
                    <CoinIcon size={16} />
                    {selectedCourseDetails.price_coins || 0}
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <Button onClick={() => setSelectedCourseDetails(null)} variant="outline">
                  {"Close"}
                </Button>

                {selectedCourseDetails.is_purchased || selectedCourseDetails.creator_id === user?.id ? (
                  <Button onClick={() => handleOpenCourse(selectedCourseDetails)} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">
                     {"Launch Course"}
                  </Button>
                ) : (
                  <Button onClick={() => setPurchaseCourse(selectedCourseDetails)} className="bg-brand text-brand-fg font-semibold">
                     {"Acquire Course"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* PUBLISH / EDIT COURSE MODAL */}
      {showPublishModal && (
        <Modal
          open={showPublishModal}
          onClose={() => { setShowPublishModal(false); setEditingCourse(null); }}
          title={editingCourse ? ("Edit Course details") : ("Publish New Course")}
        >
          <form onSubmit={handlePublishSubmit} noValidate className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
            <Input
              label={"Course Title *"}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <div className="bg-surface-subtle p-3 rounded-lg border border-surface-border grid gap-2 sm:grid-cols-2 text-xs text-ink-muted">
              <div>
                <span className="font-semibold block mb-0.5">{"Publisher (Way Makers Member):"}</span>
                <span className="text-ink font-bold">{user?.full_name || "You"}</span>
              </div>
              <div>
                <span className="font-semibold block mb-0.5">{"Publisher Team:"}</span>
                <span className="text-ink font-bold">{user?.team_id ? (teams.find(t => t.id === user.team_id)?.name || "Team") : "Way Makers"}</span>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <AccessibleSelect
                aria-label="Category"
                value={category}
                onChange={setCategory}
                required
                options={AVAILABLE_CATEGORIES.map((cat) => ({ value: cat.id, label: cat.nameEn }))}
              />
              <AccessibleSelect
                aria-label="Skill Level"
                value={skillLevel}
                onChange={setSkillLevel as any}
                options={[
                  { value: "beginner", label: "Beginner" },
                  { value: "intermediate", label: "Intermediate" },
                  { value: "advanced", label: "Advanced" }
                ]}
              />
              <div>
                <AccessibleSelect
                  aria-label="Language"
                  value={language}
                  onChange={setLanguage}
                  required
                  options={[
                    { value: "ar", label: "Arabic" },
                    { value: "en", label: "English" }
                  ]}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <AccessibleSelect
                aria-label="Estimated Duration"
                value={duration}
                onChange={setDuration}
                required
                options={[
                  { value: "", label: "-- Select Duration --" },
                  ...DURATION_OPTIONS.map((opt) => ({ value: opt.id, label: opt.en })),
                  ...(!DURATION_OPTIONS.some(opt => opt.id === duration) && duration ? [{ value: duration, label: duration }] : [])
                ]}
              />
              <Input
                label={"Total Hours *"}
                required
                type="number"
                value={totalHours}
                onChange={(e) => setTotalHours(Number(e.target.value) || 0)}
              />
              <Input
                label={"Lessons Count *"}
                required
                type="number"
                value={lessonsCount}
                onChange={(e) => setLessonsCount(Number(e.target.value) || 5)}
              />
            </div>

            {/* Scope / Target selection */}
            <div className="border-t border-surface-border pt-3 space-y-3 text-start">
              <label className="block text-xs font-bold text-ink-muted uppercase">{"Publishing Scope & Audience"}</label>
              <div className="grid gap-4 md:grid-cols-3">
                <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input type="radio" checked={targetScope === "all"} onChange={() => setTargetScope("all")} name="pub-scope" />
                  {"Entire Platform"}
                </label>
                <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input type="radio" checked={targetScope === "one"} onChange={() => setTargetScope("one")} name="pub-scope" />
                  {"One Team"}
                </label>
                <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input type="radio" checked={targetScope === "multiple"} onChange={() => setTargetScope("multiple")} name="pub-scope" />
                  {"Multiple Teams"}
                </label>
              </div>

              {targetScope === "one" && (
                <div className="mt-2">
                  <AccessibleSelect
                    aria-label="Select Target Team"
                    value={selectedSingleTeam}
                    onChange={setSelectedSingleTeam}
                    required
                    options={[
                      { value: "", label: "-- Select --" },
                      ...teams.map((t) => ({ value: t.id, label: t.name_en || t.name }))
                    ]}
                  />
                </div>
              )}

              {targetScope === "multiple" && (
                <div className="mt-2 bg-slate-900 border border-surface-border p-3 rounded-lg grid gap-2 sm:grid-cols-2">
                  {teams.map((t) => {
                    const isChecked = selectedMultipleTeams.includes(t.id);
                    return (
                      <label key={t.id} className="flex items-center gap-2 text-xs text-ink-muted hover:text-ink cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleMultipleTeamSelection(t.id)}
                        />
                        {t.name}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <Textarea
              label={"Course Description *"}
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            {/* Direct Course URL — CRITICAL: stored and opened byte-for-byte as entered */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-ink-muted uppercase">
                {"Direct Course URL *"}
              </label>
              <input
                type="text"
                required
                placeholder="https://udemy.com/course/example?couponCode=SAVE50"
                value={directLink}
                onChange={(e) => setDirectLink(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-1 focus:ring-brand font-mono"
                dir="ltr"
                spellCheck={false}
                autoComplete="off"
              />
              {directLink && (
                <div className="text-[10px] text-ink-subtle bg-surface-subtle border border-surface-border rounded p-2 mt-1 break-all font-mono">
                  <span className="text-emerald-500 font-bold">[OK] {"URL that will be stored & opened:"}</span><br />
                  {directLink}
                </div>
              )}
                  <p className="text-[10px] text-ink-subtle">
                {"Stored character-for-character as you typed — supports Udemy coupons, affiliate links, tracking params, and all URL formats"}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Input
                  label={"Course Deadline"}
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
                <p className="text-[10px] text-ink-subtle">
                  {"If set, the course will be blocked after this date."}
                </p>
              </div>

              {isAdmin && (
                <div>
                  <Input
                    label={"Schedule Publish Date (Admin Only)"}
                    type="datetime-local"
                    value={publishDate}
                    onChange={(e) => setPublishDate(e.target.value)}
                  />
                  <p className="text-[10px] text-ink-subtle">
                    {"If set to a future date, the course will remain hidden from normal users until then."}
                  </p>
                </div>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <AccessibleSelect
                aria-label="Price Type"
                value={priceType}
                onChange={setPriceType as any}
                options={[
                  { value: "free", label: "Free" },
                  { value: "coins", label: "Coins Only" },
                  { value: "preview", label: "Free Preview" }
                ]}
              />
              {priceType === "coins" && (
                <Input
                  label={"Price (Coins)"}
                  type="number"
                  value={priceCoins}
                  onChange={(e) => setPriceCoins(Number(e.target.value) || 0)}
                />
              )}
            </div>

            <Input
              label={"Cover Image URL"}
              placeholder="https://..."
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
            />

            <Input
              label={"Required Skills (comma separated)"}
              placeholder="Javascript, React"
              value={requiredSkills}
              onChange={(e) => setRequiredSkills(e.target.value)}
            />

            <Textarea
              label={"Learning Outcomes (one per line)"}
              rows={3}
              value={learningOutcomes}
              onChange={(e) => setLearningOutcomes(e.target.value)}
            />

            <div className="flex gap-2 justify-end pt-4 border-t border-surface-border">
              <Button onClick={() => { setShowPublishModal(false); setEditingCourse(null); }} type="button" variant="outline">
                {"Cancel"}
              </Button>
              <Button type="submit" className="bg-brand text-brand-fg font-semibold">
                {editingCourse ? ("Save Changes") : ("Publish Course")}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
