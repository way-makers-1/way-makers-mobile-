"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { SearchIcon, CloseIcon } from "@/components/ui/Icon";
import { Badge } from "@/components/ui/Badge";
import { mockCourses, mockTeams } from "@/lib/data/mock-data";

interface SearchResult {
  id: string;
  title: string;
  category: "tasks" | "courses" | "teams" | "members" | "files" | "notifications";
  link: string;
}

export function GlobalSearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { tasks, users, notifications, attachments } = useStore();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setResults([]);
    }
  }, [isOpen]);

  // Handle Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isOpen && e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Run Search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const q = query.toLowerCase();
    const matches: SearchResult[] = [];

    // 1. Search Tasks
    tasks.forEach(t => {
      const title = t.title;
      if (title.toLowerCase().includes(q)) {
        matches.push({ id: t.id, title, category: "tasks", link: "/tasks" });
      }
    });


    // 3. Search Teams
    mockTeams.forEach(tm => {
      const title = tm.name;
      if (title.toLowerCase().includes(q)) {
        const idShort = tm.id === "team-pioneers" ? "alpha" : tm.id === "team-builders" ? "beta" : tm.id;
        matches.push({ id: tm.id, title, category: "teams", link: `/teams/${idShort}` });
      }
    });

    // 4. Search Members
    users.forEach(u => {
      const title = u.full_name;
      if (title.toLowerCase().includes(q)) {
        matches.push({ id: u.id, title, category: "members", link: "/profile" });
      }
    });

    // 5. Search Notifications
    notifications.forEach(n => {
      if (n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)) {
        matches.push({ id: n.id, title: `${n.title} — ${n.body}`, category: "notifications", link: "/notifications" });
      }
    });

    // 6. Search Real Files & Attachments
    tasks.forEach(task => {
      const atts = attachments(task.id) || [];
      atts.forEach(f => {
        if (f.file_name && f.file_name.toLowerCase().includes(q)) {
          matches.push({ id: f.id, title: f.file_name, category: "files", link: "/files" });
        }
      });
    });

    setResults(matches);
  }, [query, tasks, users, notifications, attachments]);

  const handleResultClick = (link: string) => {
    onClose();
    router.push(link);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/60 backdrop-blur-sm">
      <div
        className="w-full max-w-2xl bg-surface border border-surface-border rounded-xl shadow-raised overflow-hidden flex flex-col max-h-[500px]"
        role="dialog"
        aria-modal="true"
        aria-label={"Global Search"}
      >
        {/* Search Input Bar */}
        <div className="relative border-b border-surface-border p-4 flex items-center gap-2">
          <SearchIcon size={20} className="text-ink-subtle shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={"Search tasks, courses, teams, members, files..."}
            className="w-full bg-transparent border-none text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
          <button
            onClick={onClose}
            aria-label={t("common.close")}
            className="h-8 w-8 flex items-center justify-center text-ink-subtle hover:text-ink rounded-lg focus:outline-none hover:bg-surface-subtle"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        {/* Results list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {query.trim() === "" ? (
            <p className="text-xs text-ink-subtle text-center py-8">
              {"Type to start searching across the platform..."}
            </p>
          ) : results.length === 0 ? (
            <p className="text-xs text-ink-subtle text-center py-8">
              {"No results found matching your search."}
            </p>
          ) : (
            <div className="space-y-2 text-start">
              <p className="text-[10px] font-bold text-ink-subtle uppercase tracking-wider px-1">
                {`Search Results (${results.length})`}
              </p>
              <ul className="space-y-1.5" role="list">
                {results.map((res) => (
                  <li key={res.id}>
                    <button
                      onClick={() => handleResultClick(res.link)}
                      className="w-full flex items-center justify-between p-3 rounded-lg border border-surface-border hover:border-brand/40 bg-surface hover:bg-surface-subtle/30 text-xs font-semibold focus:outline-none text-start transition-colors gap-3"
                    >
                      <span className="truncate text-ink-muted flex-1">{res.title}</span>
                      <Badge tone={res.category === "tasks" ? "warning" : res.category === "courses" ? "success" : "info"} className="text-[9px] uppercase tracking-wide shrink-0">
                        {res.category}
                      </Badge>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Keyboard shortcut footer hint */}
        <div className="bg-surface-subtle border-t border-surface-border px-4 py-2 flex justify-between items-center text-[10px] text-ink-subtle">
          <span>{"Press Esc to close"}</span>
          <span>{"Press Enter to navigate"}</span>
        </div>
      </div>
    </div>
  );
}
