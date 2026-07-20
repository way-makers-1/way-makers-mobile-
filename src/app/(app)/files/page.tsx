"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { useStore } from "@/components/providers/StoreProvider";
import { SearchIcon, TrophyIcon, TasksIcon, TeamsIcon, ActivityIcon, LearningIcon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils/cn";

type FileCategory = "all" | "certificates" | "tasks" | "teams" | "meetings" | "education";

interface FileItem {
  id: string;
  name: string;
  category: FileCategory;
  size: string;
  uploader: string;
  date: string;
  url?: string;
}

export default function FilesCenterPage() {
  const { t } = useI18n();
  const { tasks, users, attachments } = useStore();

  const [activeCategory, setActiveCategory] = useState<FileCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Map real task attachments from the store into FileItem layout (Zero mock data!)
  const allFiles: FileItem[] = tasks.flatMap((task) => {
    const taskAtts = attachments(task.id) || [];
    return taskAtts.map((att) => {
      const uploaderUser = users.find((u) => u.id === att.uploader_id);
      const uploaderName = uploaderUser ? uploaderUser.full_name : (att.uploader_id === "System" ? "System" : "Way Makers Member");
      const sizeMb = (att.file_size / (1024 * 1024)).toFixed(2);
      const formattedSize = att.file_size > 1024 * 1024 ? `${sizeMb} MB` : `${Math.round(att.file_size / 1024 || 1)} KB`;
      return {
        id: att.id,
        name: att.file_name,
        category: "tasks" as FileCategory,
        size: formattedSize,
        uploader: uploaderName,
        date: att.created_at ? new Date(att.created_at).toLocaleDateString("en-CA") : new Date().toLocaleDateString("en-CA"),
        url: att.file_url || "#",
      };
    });
  });

  // Filter based on active category & search query
  const filteredFiles = allFiles.filter((file) => {
    const matchesCategory = activeCategory === "all" || file.category === activeCategory;
    const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories: { key: FileCategory; labelEn: string }[] = [
    { key: "all", labelEn: "All Files" },
    { key: "certificates", labelEn: "Certificates" },
    { key: "tasks", labelEn: "Task Attachments" },
    { key: "teams", labelEn: "Team Files" },
    { key: "meetings", labelEn: "Meeting Files" },
    { key: "education", labelEn: "Educational Files" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page Header */}
      <PageHeader
        title={"Files Center"}
        description={"Upload, organize, and share documents, manage department cloud assets, and track recent file modification history."}
        breadcrumbs={[{ label: "Files Center" }]}
      />

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <SearchIcon
            size={18}
            className="absolute top-1/2 start-3 -translate-y-1/2 text-ink-subtle"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={"Search file name..."}
            className="w-full rounded-lg border border-surface-border bg-surface py-2 ps-10 pe-3 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-surface-border bg-surface-subtle/50 p-1">
        {categories.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={cn(
              "rounded-md py-1.5 px-3 text-xs font-semibold transition-all",
              activeCategory === cat.key
                ? "bg-surface text-ink shadow-sm border border-surface-border"
                : "text-ink-muted hover:text-ink hover:bg-surface-subtle"
            )}
          >
            {cat.labelEn}
          </button>
        ))}
      </div>

      {/* Files List/Grid */}
      {filteredFiles.length === 0 ? (
        <Card>
          <CardBody className="py-12">
            <p className="text-sm text-ink-muted text-center italic">
              {"No files found matching criteria."}
            </p>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredFiles.map((file) => (
            <Card key={file.id} className="hover:border-brand/40 transition-colors">
              <CardBody className="p-4 space-y-4 text-start">
                <div className="flex items-start justify-between gap-2">
                  <div className="h-10 w-10 rounded-lg bg-surface-subtle border border-surface-border flex items-center justify-center text-lg shrink-0">
                    {file.category === "certificates" ? <TrophyIcon size={18} className="text-brand" /> : file.category === "tasks" ? <TasksIcon size={18} className="text-brand" /> : file.category === "teams" ? <TeamsIcon size={18} className="text-brand" /> : file.category === "meetings" ? <ActivityIcon size={18} className="text-brand" /> : <LearningIcon size={18} className="text-brand" />}
                  </div>
                  <Badge tone="info" className="text-[9px] uppercase tracking-wide px-1 py-0 h-4">
                    {file.category}
                  </Badge>
                </div>

                <div className="space-y-1">
                  <h3 className="font-semibold text-xs text-ink line-clamp-2 leading-relaxed h-8 font-mono">{file.name}</h3>
                  <p className="text-[10px] text-ink-subtle">
                    {`Uploaded by: ${file.uploader}`}
                  </p>
                </div>

                <div className="flex justify-between items-center text-[10px] text-ink-subtle border-t border-surface-border/50 pt-3">
                  <span>{file.size} · {file.date}</span>
                  <a
                    href={file.url && file.url !== "#" ? file.url : `data:application/octet-stream;charset=utf-8,${encodeURIComponent("Way Makers Cloud File Content: " + file.name)}`}
                    download={file.name}
                    target={file.url && file.url !== "#" && !file.url.startsWith("data:") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="text-brand hover:underline font-bold text-xs"
                  >
                    {"Direct Download"}
                  </a>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
