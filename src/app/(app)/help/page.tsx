"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { hubForPath } from "@/lib/config/hubs";
import { cn } from "@/lib/utils/cn";

/**
 * Help Center — placeholder shell (Phase 6 full implementation).
 * FAQ, support requests, bug reports, feature suggestions.
 */

type HelpTab = "faq" | "support" | "bug" | "suggestion";

const MOCK_FAQ = [
  {
    id: "faq-1",
    question: "How do I sign in?",
    answer: "Use your email and password on the login page, or use a demo account.",
  },
  {
    id: "faq-2",
    question: "What are Way Makers Coins?",
    answer: "Way Makers Coins are digital currency earned by completing tasks and milestones. They can be redeemed in the Marketplace.",
  },
  {
    id: "faq-3",
    question: "How do I join a Team Space?",
    answer: "All department workspaces are visible from the Team Spaces hub. Click on any department to view progress or enter your assigned workspace.",
  },
];

export default function HelpPage() {
  const { t } = useI18n();
  const hub = hubForPath("/help");
  const [activeTab, setActiveTab] = useState<HelpTab>("faq");
  const [formSubject, setFormSubject] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const tabs: { id: HelpTab; label: string }[] = [
    { id: "faq", label: t("help.faq") || "FAQ" },
    { id: "support", label: t("help.support") || "Contact Support" },
    { id: "bug", label: t("help.bug") || "Report a Bug" },
    { id: "suggestion", label: t("help.suggestion") || "Feature Suggestion" },
  ];

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setFormSubject("");
    setFormMessage("");
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-ink">{t("help.title") || "Help & Support"}</h2>
        <p className="mt-1 text-ink-muted">{t("help.subtitle") || "Find answers to common questions or reach out to our team."}</p>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("help.title") || "Help & Support"}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setSubmitted(false);
            }}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium transition-colors",
              activeTab === tab.id
                ? "text-brand-fg"
                : "bg-surface-subtle text-ink-muted hover:text-ink",
            )}
            style={
              activeTab === tab.id
                ? { backgroundColor: hub?.accentVar }
                : undefined
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ──────────────────────────────────────── */}
      {activeTab === "faq" && (
        <div className="space-y-3">
          {MOCK_FAQ.map((faq) => (
            <Card key={faq.id}>
              <CardBody className="space-y-2">
                <h3 className="font-semibold text-ink">
                  {faq.question}
                </h3>
                <p className="text-sm text-ink-muted">
                  {faq.answer}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {(activeTab === "support" || activeTab === "bug" || activeTab === "suggestion") && (
        <Card>
          <CardBody>
            {submitted ? (
              <div className="text-center py-4" role="status">
                <p className="text-success font-medium">{t("help.submitted")}</p>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <Input
                  label={t("help.subject")}
                  required
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                />
                <div>
                  <label htmlFor="help-message" className="mb-1 block text-sm font-medium text-ink">
                    {t("help.message")}
                  </label>
                  <textarea
                    id="help-message"
                    required
                    rows={5}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    className="w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-brand resize-y"
                  />
                </div>
                <Button type="submit">{t("help.submit")}</Button>
              </form>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
