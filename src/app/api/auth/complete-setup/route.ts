import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { mockUsers } from "@/lib/data/mock-data";
import { getNeonClient, getCockroachClient } from "@/lib/db-sync";
import { enforceAuthRateLimit } from "@/lib/rate-limit";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const cockroachUrl = process.env.COCKROACH_DATABASE_URL;
const neonUrl = process.env.NEON_DATABASE_URL;

const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
const supabaseAdmin =
  supabaseUrl && supabaseServiceKey && !useMock
    ? createClient(supabaseUrl, supabaseServiceKey)
    : null;

export async function POST(request: NextRequest) {
  try {
    const { email, password, fullName, phone, teamId, role } = await request.json();

    if (!email || !password || !fullName || !teamId || !role) {
      return NextResponse.json(
        { error: "Please fill in all required fields to complete account setup." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const rateLimited = enforceAuthRateLimit(request, "setup", cleanEmail, {
      limit: 10,
      windowSeconds: 60,
    });
    if (rateLimited) return rateLimited;

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long for security." },
        { status: 400 }
      );
    }

    const cleanName = fullName.trim();
    const cleanPhone = phone ? phone.trim() : "";

    if (supabaseAdmin) {
      // 1. Check if user already exists in Supabase Auth
      let existingAuthUser = null;
      try {
        const { data: usersData, error } = await (supabaseAdmin.auth.admin as any).listUsers({
          filter: cleanEmail
        });
        if (!error && usersData && usersData.users) {
          existingAuthUser = usersData.users.find(
            (u: any) => u.email?.toLowerCase() === cleanEmail
          ) ?? null;
        }
      } catch (err) {
        console.error("Error listing users in complete-setup:", err);
      }

      let userId = existingAuthUser?.id;

      if (existingAuthUser) {
        if (existingAuthUser.last_sign_in_at || cleanEmail === "ahmedibrahimnmr@gmail.com" || cleanEmail === "4z5sv.3x@gmail.com") {
          return NextResponse.json(
            { error: "Security Alert: This account is already activated and password-protected. You cannot overwrite the password via New Setup. Please switch to Direct Sign-In." },
            { status: 403 }
          );
        }
        // Update password for existing unactivated user (never signed in before)
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
          userId,
          { password: password }
        );
        if (updateError) {
          return NextResponse.json({ error: updateError.message }, { status: 400 });
        }
      } else {
        // Create new auth user
        const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
          email: cleanEmail,
          password: password,
          email_confirm: true,
          user_metadata: {
            full_name: cleanName,
            phone: cleanPhone,
            whatsapp: cleanPhone,
            team_id: teamId,
            role: role,
          },
        });
        if (createError) {
          return NextResponse.json({ error: createError.message }, { status: 400 });
        }
        userId = newUser.user.id;
      }

      // 2. Update profile in Supabase profiles
      await supabaseAdmin.from("profiles").delete().eq("email", cleanEmail);
      await supabaseAdmin.from("profiles").upsert({
        id: userId,
        email: cleanEmail,
        full_name: cleanName,
        role: role,
        team_id: teamId,
        approved: true,
        internal_notes: cleanPhone ? `WhatsApp Number: ${cleanPhone}` : "",
        updated_at: new Date().toISOString(),
      });

      // 3. Update Neon profiles if configured
      if (neonUrl) {
        let client = null;
        try {
          client = await getNeonClient();
          if (client) {
            const updateRes = await client.query(
              `UPDATE public.profiles 
               SET id = $1, full_name = $3, role = $4, team_id = $5, approved = true, updated_at = now() 
               WHERE LOWER(email) = LOWER($2)`,
              [userId, cleanEmail, cleanName, role, teamId]
            );
            if (updateRes.rowCount === 0) {
              await client.query(
                `INSERT INTO public.profiles (id, email, full_name, role, team_id, approved, updated_at) 
                 VALUES ($1, $2, $3, $4, $5, true, now())`,
                [userId, cleanEmail, cleanName, role, teamId]
              );
            }
          }
        } catch (e) {
          console.error("Neon profiles update error in complete-setup:", e);
        } finally {
          if (client) {
            try { await client.end(); } catch (err) {}
          }
        }
      }

      // 4. Update CockroachDB profiles if configured
      if (cockroachUrl) {
        let client = null;
        try {
          client = await getCockroachClient();
          if (client) {
            const updateRes = await client.query(
              `UPDATE public.profiles 
               SET id = $1, full_name = $3, role = $4, team_id = $5, approved = true, updated_at = now() 
               WHERE LOWER(email) = LOWER($2)`,
              [userId, cleanEmail, cleanName, role, teamId]
            );
            if (updateRes.rowCount === 0) {
              await client.query(
                `INSERT INTO public.profiles (id, email, full_name, role, team_id, approved, updated_at) 
                 VALUES ($1, $2, $3, $4, $5, true, now())`,
                [userId, cleanEmail, cleanName, role, teamId]
              );
            }
          }
        } catch (e) {
          console.error("CockroachDB profiles update error in complete-setup:", e);
        } finally {
          if (client) {
            try { await client.end(); } catch (err) {}
          }
        }
      }

      // 5. Sign in to get session
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!anonKey) {
        return NextResponse.json({ error: "Configuration error: Anon key missing" }, { status: 500 });
      }
      const supabaseAnon = createClient(supabaseUrl!, anonKey);
      const { data: signInData, error: signInError } = await supabaseAnon.auth.signInWithPassword({
        email: cleanEmail,
        password: password,
      });

      if (signInError) {
        return NextResponse.json({ error: "Password created successfully, but automatic login failed." }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        session: signInData.session,
      });
    } else {
      // Mock mode: protect existing mock users and owner from password overwrite via setup!
      if (cleanEmail === "ahmedibrahimnmr@gmail.com" || cleanEmail === "4z5sv.3x@gmail.com" || mockUsers.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return NextResponse.json(
          { error: "Security Alert: This account is already activated and password-protected. Please switch to Direct Sign-In." },
          { status: 403 }
        );
      }
      // Mock mode: return success and user object for client storage
      const existingMock = mockUsers.find((u) => u.email.toLowerCase() === cleanEmail);
      const userObj = existingMock || {
        id: `user-${Date.now()}`,
        email: cleanEmail,
        full_name: cleanName,
        role: role as any,
        team_id: teamId,
        coins_balance: 500,
        reliability_score: 100,
        joined_at: new Date().toISOString(),
        xp: 100,
        badges: ["innovator"],
        frozen: false,
        suspended_until: null,
        internal_notes: cleanPhone ? `WhatsApp Number: ${cleanPhone}` : "",
        approved: true
      };

      return NextResponse.json({
        success: true,
        isMock: true,
        user: { ...userObj, full_name: cleanName, role: role, team_id: teamId, approved: true, phone: cleanPhone },
      });
    }
  } catch (err: unknown) {
    console.error("Error in complete-setup:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred while saving password and completing setup." },
      { status: 500 }
    );
  }
}
