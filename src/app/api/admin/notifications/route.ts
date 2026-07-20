import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyAdmin } from "@/lib/auth-utils";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const cockroachUrl = process.env.COCKROACH_DATABASE_URL;

const supabaseAdmin =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey)
    : null;

import { getCockroachClient } from "@/lib/db-sync";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  try {
    const { title, body, category, link } = await request.json();

    if (!title || !body) {
      return NextResponse.json({ error: "Missing title or body" }, { status: 400 });
    }

    const cleanTitle = title.trim();
    const cleanBody = body.trim();

    if (cleanTitle.length > 200) {
      return NextResponse.json({ error: "Title is too long" }, { status: 400 });
    }
    if (cleanBody.length > 2000) {
      return NextResponse.json({ error: "Body is too long" }, { status: 400 });
    }

    const notifCategory = (category || "system").trim().slice(0, 50);
    const notifLink = link ? String(link).trim().slice(0, 500) : null;

    let userIds: string[] = [];

    // 1. Fetch all user IDs from Supabase profiles (central identity database)
    if (supabaseAdmin) {
      const { data: profiles, error: pError } = await supabaseAdmin
        .from("profiles")
        .select("id");

      if (pError) {
        return NextResponse.json({ error: pError.message }, { status: 400 });
      }
      userIds = profiles.map((p) => p.id);
    } else if (cockroachUrl) {
      // Fallback: fetch from Cockroach DB profiles if Supabase is offline
      let client = null;
      try {
        client = await getCockroachClient();
        if (client) {
          const res = await client.query("SELECT id FROM public.profiles");
          userIds = res.rows.map((r: any) => r.id);
        }
      } catch (err: unknown) {
        console.error("Error fetching fallback profile IDs from CockroachDB:", (err as Error).message);
      } finally {
        if (client) {
          try {
            await client.end();
          } catch (e) {}
        }
      }
    }

    if (userIds.length === 0) {
      return NextResponse.json({ success: true, message: "No active users found to receive notification" });
    }

    // 2. Write notifications ONLY to CockroachDB (Learning & Communication database)
    const errors: string[] = [];
    if (cockroachUrl) {
      let client = null;
      try {
        client = await getCockroachClient();
        if (client) {
        for (const uid of userIds) {
          await client.query(
            `INSERT INTO public.notifications (id, user_id, category, title, body, link, read)
             VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)`,
            [uid, notifCategory, cleanTitle, cleanBody, notifLink, false]
          );
        }
        }
      } catch (err: unknown) {
        errors.push(`CockroachDB: ${(err as Error).message}`);
      } finally {
        if (client) {
          try {
            await client.end();
          } catch (e) {
            console.error("Error closing CockroachDB client in notifications POST:", e);
          }
        }
      }
    } else {
      errors.push("CockroachDB client is not available in the current runtime (Edge/Cloudflare Workers).");
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: errors.join(", ") }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      recipientsCount: userIds.length,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

