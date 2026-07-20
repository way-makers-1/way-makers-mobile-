"use client";

import { useI18n } from "@/components/providers/I18nProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { LiveRegion } from "@/components/a11y/LiveRegion";
import {
  SunIcon,
  ContrastIcon,
  BellIcon,
} from "@/components/ui/Icon";
import { useState, useEffect, useCallback } from "react";

const DARK_STORAGE_KEY = "wm-dark-mode";
const CONTRAST_STORAGE_KEY = "wm-contrast";

interface AccessibleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  description: string;
  enabledText: string;
  disabledText: string;
}

function AccessibleSwitch({
  checked,
  onChange,
  label,
  description,
  enabledText,
  disabledText,
}: AccessibleSwitchProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-surface-border bg-surface-subtle/40 hover:bg-surface-subtle/80 transition-colors">
      <div className="space-y-1 text-start">
        <span className="block font-semibold text-sm text-ink">{label}</span>
        <span className="block text-xs text-ink-subtle leading-relaxed">{description}</span>
      </div>
      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-border/50">
        <div className="flex flex-col items-start sm:items-end min-w-[140px] text-start sm:text-end">
          <span className={`px-2 py-0.5 text-[10px] font-black uppercase rounded ${
            checked ? "bg-success text-white" : "bg-ink-subtle/20 text-ink-muted"
          }`}>
            Status: {checked ? "ENABLED" : "DISABLED"}
          </span>
          <span className="text-[11px] font-medium text-ink-subtle mt-0.5">
            {checked ? "Click to Disable" : "Click to Enable"}
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={`${label} is currently ${checked ? "Enabled" : "Disabled"}. Press to ${checked ? "disable" : "enable"}.`}
          title={`Status: ${checked ? "Enabled" : "Disabled"} — Click to ${checked ? "disable" : "enable"}`}
          onClick={onChange}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
            checked ? "bg-brand" : "bg-ink-subtle/40"
          }`}
        >
          <span className="sr-only">
            {`${label}: Status is ${checked ? "Enabled" : "Disabled"}. Press to ${checked ? "disable" : "enable"}`}
          </span>
          <span
            aria-hidden="true"
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              checked ? "translate-x-5 rtl:-translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { t } = useI18n();

  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [isContrast, setIsContrast] = useState(false);
  const [screenReaderOpt, setScreenReaderOpt] = useState(true);
  const [keyboardNavOpt, setKeyboardNavOpt] = useState(true);
  const [instantAlerts, setInstantAlerts] = useState(true);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setIsDark(window.localStorage.getItem(DARK_STORAGE_KEY) === "1");
      setIsContrast(window.localStorage.getItem(CONTRAST_STORAGE_KEY) === "1");
      const savedAlerts = window.localStorage.getItem("wm-instant-alerts");
      if (savedAlerts !== null) {
        setInstantAlerts(savedAlerts === "1");
      }
    }
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", next);
      }
      if (typeof window !== "undefined") {
        window.localStorage.setItem(DARK_STORAGE_KEY, next ? "1" : "0");
      }
      const msg = next ? "Dark mode enabled." : "Light mode enabled.";
      setAnnouncement(msg);
      return next;
    });
  }, []);

  const handleToggleContrast = useCallback(() => {
    setIsContrast((prev) => {
      const next = !prev;
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("wm-theme-contrast", next);
      }
      if (typeof window !== "undefined") {
        window.localStorage.setItem(CONTRAST_STORAGE_KEY, next ? "1" : "0");
      }
      const msg = next ? "High Contrast enabled." : "High Contrast disabled.";
      setAnnouncement(msg);
      return next;
    });
  }, []);

  if (!mounted) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center text-ink-subtle animate-pulse">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-fade-in pb-16">
      {/* Screen Reader Live Region for Announcements */}
      <LiveRegion politeness="polite">{announcement}</LiveRegion>

      {/* Page Header */}
      <PageHeader
        title="General Settings & Preferences"
        description="Configure Dark Mode, high contrast accessibility options, language preferences, and notification channels."
        breadcrumbs={[{ label: "General Settings" }]}
      />

      <div className="space-y-6">
        {/* SECTION 1: Appearance & Display */}
        <Card>
          <CardHeader
            title="1. Appearance & Display"
            action={<SunIcon size={18} className="text-ink-muted" />}
          />
          <CardBody className="space-y-4">
            <p className="text-xs text-ink-muted leading-relaxed text-start">
              Customize interface visual palette to reduce eye fatigue or switch to sleek dark mode styling.
            </p>
            <div className="space-y-3">
              <AccessibleSwitch
                checked={isDark}
                onChange={handleToggleTheme}
                label="Dark Mode"
                description="Transform the entire platform into a night-time color palette optimized for low-light environments."
                enabledText="Enable Dark Mode"
                disabledText="Disable Dark Mode"
              />
              <AccessibleSwitch
                checked={isContrast}
                onChange={handleToggleContrast}
                label="High Contrast Mode"
                description="Increase visual contrast and element boundaries according to accessibility standards (WCAG 2.1 AA)."
                enabledText="Enable High Contrast"
                disabledText="Disable High Contrast"
              />
            </div>
          </CardBody>
        </Card>

        {/* SECTION 2: Accessibility & Navigation */}
        <Card>
          <CardHeader
            title="2. Accessibility & Navigation"
            action={<ContrastIcon size={18} className="text-ink-muted" />}
          />
          <CardBody className="space-y-4">
            <p className="text-xs text-ink-muted leading-relaxed text-start">
              Dedicated settings to optimize interaction with screen readers and keyboard shortcut navigation.
            </p>
            <div className="space-y-3">
              <AccessibleSwitch
                checked={screenReaderOpt}
                onChange={() => {
                  setScreenReaderOpt(!screenReaderOpt);
                  setAnnouncement("Screen reader optimizations updated");
                }}
                label="Screen Reader Optimizations"
                description="Automatic voiced announcements for live state changes and notifications for assistive devices."
                enabledText="Optimizations Enabled"
                disabledText="Optimizations Disabled"
              />
              <AccessibleSwitch
                checked={keyboardNavOpt}
                onChange={() => {
                  setKeyboardNavOpt(!keyboardNavOpt);
                  setAnnouncement("Keyboard focus indicators updated");
                }}
                label="Keyboard Focus Rings"
                description="Display prominent outline rings around buttons and form fields when navigating with Tab key."
                enabledText="Focus Rings Visible"
                disabledText="Standard Outline"
              />
            </div>
          </CardBody>
        </Card>

        {/* SECTION 3: Notifications Management */}
        <Card>
          <CardHeader
            title="3. Notifications Management"
            action={<BellIcon size={18} className="text-ink-muted" />}
          />
          <CardBody className="space-y-4">
            <div className="space-y-3">
              <AccessibleSwitch
                checked={instantAlerts}
                onChange={() => {
                  const next = !instantAlerts;
                  setInstantAlerts(next);
                  if (typeof window !== "undefined") {
                    window.localStorage.setItem("wm-instant-alerts", next ? "1" : "0");
                  }
                  setAnnouncement(next ? "In-App Instant Alerts enabled." : "In-App Instant Alerts muted.");
                }}
                label="In-App Instant Alerts"
                description="Receive real-time push notifications and home updates when tasks are assigned, reviewed, or team activity occurs."
                enabledText="Alerts Enabled (Active)"
                disabledText="Alerts Muted"
              />
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
