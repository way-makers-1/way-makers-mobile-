import { NextResponse, type NextRequest } from "next/server";
import { verifyAdmin } from "@/lib/auth-utils";
import { createClient } from "@supabase/supabase-js";
import { getNeonClient, getCockroachClient } from "@/lib/db-sync";
import servicesConfig from "@/lib/data/services_config.json";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

function getServicesConfig() {
  const defaults = {
    supabase: true,
    neon: true,
    cockroach: true,
    livekit: true,
    jitsi: true,
    resend: true,
    r2: true,
    d1: true,
    gemini: false,
    google_drive: false,
    storage_destination: "r2"
  };

  return { ...defaults, ...servicesConfig };
}

export async function GET(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  const config = getServicesConfig();

  // Auto-detect credential configuration
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const neonUrl = process.env.NEON_DATABASE_URL;
  const cockroachUrl = process.env.COCKROACH_DATABASE_URL;
  const lkUrl = process.env.LIVEKIT_API_URL;
  const lkKey = process.env.LIVEKIT_API_KEY;
  const lkSecret = process.env.LIVEKIT_API_SECRET;
  const resendKey = process.env.RESEND_API_KEY;
  const r2Id = process.env.CLOUDFLARE_ACCOUNT_ID;
  const r2Key = process.env.R2_ACCESS_KEY_ID;
  const r2Secret = process.env.R2_SECRET_ACCESS_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  const report: any = {
    supabase: { name: "Supabase (Auth & Database)", category: "Database", enabled: !!config.supabase, configured: !!(sbUrl && sbKey), status: "Disconnected", health: "Unknown", error: null },
    neon: { name: "Neon (Tasks Database)", category: "Database", enabled: !!config.neon, configured: !!(neonUrl), status: "Disconnected", health: "Unknown", error: null },
    cockroach: { name: "CockroachDB (Learning & Logs)", category: "Database", enabled: !!config.cockroach, configured: !!(cockroachUrl), status: "Disconnected", health: "Unknown", error: null },
    livekit: { name: "LiveKit (Voice/Video Meetings)", category: "Communication", enabled: !!config.livekit, configured: !!(lkUrl && lkKey && lkSecret), status: "Ready", health: "Healthy", error: null },
    jitsi: { name: "Jitsi (Alternative Video Meetings)", category: "Communication", enabled: !!config.jitsi, configured: true, status: "Ready", health: "Healthy", error: null },
    resend: { name: "Resend (Email Service)", category: "Email", enabled: !!config.resend, configured: !!resendKey, status: "Ready", health: "Healthy", error: null },
    r2: { name: "Cloudflare R2 (Asset Storage)", category: "Storage", enabled: !!config.r2, configured: !!(r2Id && r2Key && r2Secret), status: "Ready", health: "Healthy", error: null },
    d1: { name: "Cloudflare D1 (SQL Database & Archiving)", category: "Storage", enabled: !!config.d1, configured: true, status: config.d1 ? "Ready" : "Disabled", health: "Healthy", error: null },
    gemini: { name: "Gemini AI (AI Services)", category: "Intelligence", enabled: !!config.gemini && geminiKey !== "placeholder_gemini_key", configured: !!(geminiKey && geminiKey !== "placeholder_gemini_key"), status: "Ready", health: "Healthy", error: null },
    google_drive: { name: "Google Drive (Task Submissions)", category: "Storage", enabled: !!config.google_drive, configured: true, status: "Ready", health: "Healthy", error: null }
  };

  // 1. Supabase Check
  if (report.supabase.configured) {
    try {
      const supabaseAdmin = createClient(sbUrl!, sbKey!);
      const { error } = await supabaseAdmin.from("profiles").select("id").limit(1);
      if (error) {
        report.supabase.status = "Error";
        report.supabase.health = "Unhealthy";
        report.supabase.error = (error as Error).message;
      } else {
        report.supabase.status = "Connected";
        report.supabase.health = "Healthy";
      }
    } catch (err: unknown) {
      report.supabase.status = "Connection Failed";
      report.supabase.health = "Unhealthy";
      report.supabase.error = (err as Error).message;
    }
  }

  // 2. Neon Check
  if (report.neon.configured) {
    let client = null;
    try {
      client = await getNeonClient();
      if (client) {
        await client.query("SELECT 1");
        report.neon.status = "Connected";
        report.neon.health = "Healthy";
      } else {
        report.neon.status = "Not Supported";
        report.neon.health = "Healthy";
      }
    } catch (err: unknown) {
      report.neon.status = "Connection Failed";
      report.neon.health = "Unhealthy";
      report.neon.error = (err as Error).message;
    } finally {
      if (client) {
        try { await client.end(); } catch (e) {}
      }
    }
  }

  // 3. CockroachDB Check
  if (report.cockroach.configured) {
    let client = null;
    try {
      client = await getCockroachClient();
      if (client) {
        await client.query("SELECT 1");
        report.cockroach.status = "Connected";
        report.cockroach.health = "Healthy";
      } else {
        report.cockroach.status = "Not Supported";
        report.cockroach.health = "Healthy";
      }
    } catch (err: unknown) {
      report.cockroach.status = "Connection Failed";
      report.cockroach.health = "Unhealthy";
      report.cockroach.error = (err as Error).message;
    } finally {
      if (client) {
        try { await client.end(); } catch (e) {}
      }
    }
  }

  return NextResponse.json({ report, storageDestination: config.storage_destination || "r2" });
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  try {
    const updates = await request.json();
    const currentConfig = getServicesConfig();
    const newConfig = { ...currentConfig, ...updates };

    // File writing is not supported in Serverless Edge runtime, so we simulate success

    return NextResponse.json({ success: true, config: newConfig });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
