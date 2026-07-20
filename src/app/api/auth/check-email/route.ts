import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getNeonClient, getCockroachClient } from "@/lib/db-sync";
import { enforceAuthRateLimit } from "@/lib/rate-limit";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const neonUrl = process.env.NEON_DATABASE_URL;
const cockroachUrl = process.env.COCKROACH_DATABASE_URL;

const supabaseAdmin =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey)
    : null;

async function checkHasPassword(email: string): Promise<boolean> {
  if (!supabaseAdmin) return false;
  try {
    const { data, error } = await (supabaseAdmin.auth.admin as any).listUsers({
      filter: email
    });
    if (error || !data || !data.users) return false;
    const user = data.users.find((u: any) => u.email?.toLowerCase() === email.toLowerCase());
    return !!user;
  } catch (e) {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 254) {
      return NextResponse.json({ error: "Email is too long" }, { status: 400 });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: "Invalid email address format" }, { status: 400 });
    }

    // Rate-limit: this endpoint reveals whether an email is registered, so it
    // must not be usable for fast email-enumeration sweeps.
    const rateLimited = enforceAuthRateLimit(request, "check-email", cleanEmail, {
      limit: 15,
      windowSeconds: 60,
    });
    if (rateLimited) return rateLimited;

    const ownerEmail = process.env.OWNER_EMAIL?.toLowerCase();

    // 1. Try querying Supabase profiles first
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from("profiles")
        .select("full_name, role")
        .eq("email", cleanEmail)
        .maybeSingle();

      if (!error && data) {
        const hasPassword = await checkHasPassword(cleanEmail);
        return NextResponse.json({
          exists: true,
          hasPassword,
          user: {
            name: data.full_name,
            role: cleanEmail === ownerEmail ? "owner" : data.role,
          },
        });
      }
    }

    // 2. Fallback: Query Neon profiles
    if (neonUrl) {
      let client = null;
      try {
        client = await getNeonClient();
        if (client) {
        const res = await client.query(
          "SELECT full_name, role FROM public.profiles WHERE LOWER(email) = $1 LIMIT 1",
          [cleanEmail]
        );
        if (res.rows.length > 0) {
          const row = res.rows[0];
          const hasPassword = await checkHasPassword(cleanEmail);
          return NextResponse.json({
            exists: true,
            hasPassword,
            user: {
              name: row.full_name,
              role: cleanEmail === ownerEmail ? "owner" : row.role,
            },
          });
        }
        }
      } catch (err: unknown) {
        console.error("Neon check-email error:", err);
      } finally {
        if (client) {
          try {
            await client.end();
          } catch (e) {}
        }
      }
    }

    // 3. Fallback: Query CockroachDB profiles
    if (cockroachUrl) {
      let client = null;
      try {
        client = await getCockroachClient();
        if (client) {
        const res = await client.query(
          "SELECT full_name, role FROM public.profiles WHERE LOWER(email) = $1 LIMIT 1",
          [cleanEmail]
        );
        if (res.rows.length > 0) {
          const row = res.rows[0];
          const hasPassword = await checkHasPassword(cleanEmail);
          return NextResponse.json({
            exists: true,
            hasPassword,
            user: {
              name: row.full_name,
              role: cleanEmail === ownerEmail ? "owner" : row.role,
            },
          });
        }
        }
      } catch (err: unknown) {
        console.error("CockroachDB check-email error:", err);
      } finally {
        if (client) {
          try {
            await client.end();
          } catch (e) {}
        }
      }
    }

    // Not found in any database
    return NextResponse.json({ exists: false });
  } catch (err: unknown) {
    console.error("check-email API route error:", err);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
}
