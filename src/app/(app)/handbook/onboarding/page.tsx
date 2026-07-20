"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { toast } from "react-hot-toast";

export default function HandbookOnboardingPage() {
  const { user, refreshUser } = useAuth();
  const { updateUserProfile } = useStore();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleAccept = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateUserProfile(user.id, {
        handbook_accepted_at: new Date().toISOString()
      });
      refreshUser();
      toast.success("Handbook accepted! Welcome to Way Makers.");
      router.replace("/");
    } catch (err: any) {
      toast.error("Failed to accept handbook. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl py-12 px-4">
      <Card>
        <CardHeader
          title="Member Handbook"
          className="border-b pb-4"
        />
        <CardBody className="space-y-6 pt-6">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <h2>Welcome to Way Makers 5.0</h2>
            <p>
              As a member of this organization, you are expected to adhere to our core values, maintain high reliability, and contribute actively to your team.
            </p>
            <h3>1. Commitment & Reliability</h3>
            <p>
              Your Commitment Score is a reflection of your dedication. It goes up when you complete tasks on time and attend meetings, and goes down when you miss deadlines.
            </p>
            <h3>2. Growth & Lifecycle</h3>
            <p>
              You start as a Trial Member and grow into an Active Member, Senior Member, and beyond. Your progression depends entirely on your performance and attitude.
            </p>
            <h3>3. Accountability</h3>
            <p>
              This is a professional environment. We expect clear communication, proactive problem-solving, and respect for your peers.
            </p>
          </div>
          
          <div className="pt-6 border-t mt-8 flex flex-col items-center space-y-4">
            <p className="text-sm text-ink-muted text-center max-w-lg">
              By clicking "I Accept", you acknowledge that you have read and agree to follow the Way Makers Member Handbook.
            </p>
            <Button onClick={handleAccept} loading={loading} size="lg" className="w-full sm:w-auto">
              I Accept the Member Handbook
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
