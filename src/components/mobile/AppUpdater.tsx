"use client";

import { useEffect, useState } from "react";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function AppUpdater() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<{
    latestVersion: string;
    releaseNotes: string;
    downloadUrl: string;
  } | null>(null);

  useEffect(() => {
    async function checkForUpdates() {
      if (!Capacitor.isNativePlatform()) return;

      try {
        // Get the current version of the installed app
        const appInfo = await App.getInfo();
        const currentVersion = appInfo.version; // e.g., "1.0.0"

        // Fetch the latest version from our API
        const response = await fetch("/api/config/version");
        if (!response.ok) return;

        const data = await response.json();
        
        // Simple string comparison for versions (e.g. "1.0.1" > "1.0.0")
        // Note: For complex versions like 1.10.0 vs 1.2.0, a proper semver compare is needed.
        // But for simplicity, we do a basic check here.
        if (data.latestVersion !== currentVersion && compareVersions(data.latestVersion, currentVersion) > 0) {
          setUpdateInfo(data);
          setUpdateAvailable(true);
        }
      } catch (err) {
        console.error("Failed to check for updates:", err);
      }
    }

    checkForUpdates();
  }, []);

  // Helper to compare semantic versions
  const compareVersions = (v1: string, v2: string) => {
    const p1 = v1.split('.').map(Number);
    const p2 = v2.split('.').map(Number);
    for (let i = 0; i < Math.max(p1.length, p2.length); i++) {
      const n1 = p1[i] || 0;
      const n2 = p2[i] || 0;
      if (n1 > n2) return 1;
      if (n1 < n2) return -1;
    }
    return 0;
  };

  const handleUpdate = async () => {
    if (updateInfo?.downloadUrl) {
      await Browser.open({ url: updateInfo.downloadUrl });
    }
  };

  return (
    <Modal
      isOpen={updateAvailable}
      onClose={() => setUpdateAvailable(false)}
      title="تحديث جديد متوفر"
    >
      <div className="flex flex-col items-center p-4 text-center">
        <div className="mb-4 rounded-full bg-primary/10 p-4 text-primary">
          <Icon name="files" className="h-8 w-8" />
        </div>
        <h3 className="mb-2 text-lg font-bold text-ink">
          إصدار {updateInfo?.latestVersion} متاح الآن!
        </h3>
        <p className="mb-6 text-sm text-ink-subtle">
          {updateInfo?.releaseNotes || "لقد أضفنا ميزات جديدة وقمنا بتحسين أداء التطبيق. يرجى التحديث للحصول على أفضل تجربة."}
        </p>
        
        <div className="flex w-full flex-col gap-3">
          <Button variant="primary" onClick={handleUpdate} className="w-full justify-center">
            تحديث الآن
          </Button>
          <Button variant="ghost" onClick={() => setUpdateAvailable(false)} className="w-full justify-center">
            تأجيل
          </Button>
        </div>
      </div>
    </Modal>
  );
}
