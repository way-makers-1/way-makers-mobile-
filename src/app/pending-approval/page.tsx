"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";

export default function PendingApprovalPage() {
  const router = useRouter();
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4 relative overflow-hidden">
      {/* Glow Effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] bg-brand/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-lg bg-surface border border-surface-border/50 shadow-2xl rounded-3xl p-10 z-10 animate-fade-in relative text-center">
        
        <div className="flex justify-center mb-6">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand/10 text-brand text-4xl">
            🕒
          </div>
        </div>
        
        <h1 className="text-3xl font-black text-ink mb-4">Application Under Review</h1>
        
        <p className="text-base text-ink-subtle mb-8 leading-relaxed">
          Your account has been successfully created and is currently pending administrator approval. 
          You will be able to sign in and access your workspace as soon as your application is approved.
        </p>

        <div className="p-6 bg-surface-subtle rounded-2xl border border-surface-border mb-8 text-left">
          <h3 className="text-sm font-bold text-ink mb-3">What happens next?</h3>
          <ul className="space-y-3 text-sm text-ink-subtle">
            <li className="flex items-start gap-2">
              <span className="text-brand font-black">1.</span>
              <span>Our team will review your registration details and verify your role.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand font-black">2.</span>
              <span>An administrator will assign you to the appropriate team workspace.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand font-black">3.</span>
              <span>You will receive access to the Way Makers platform.</span>
            </li>
          </ul>
        </div>

        <Button 
          variant="outline" 
          className="w-full py-6 rounded-xl font-bold border-2"
          onClick={async () => {
            await signOut();
            router.push("/login");
          }}
        >
          Return to Sign In
        </Button>
      </div>
    </div>
  );
}
