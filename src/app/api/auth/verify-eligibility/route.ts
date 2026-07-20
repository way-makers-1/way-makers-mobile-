import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { mockUsers, mockTeams } from "@/lib/data/mock-data";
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
    const { email, teamId, role, fullName, phone, step } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Please enter your email address." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: "Invalid email address format." }, { status: 400 });
    }

    // Rate limiting to prevent brute force checks
    const rateLimited = enforceAuthRateLimit(request, "verify", cleanEmail, {
      limit: 15,
      windowSeconds: 60,
    });
    if (rateLimited) return rateLimited;

    // 1. Owner check (Only Ahmed Ibrahim is the platform owner)
    const ownerEmail = "ahmedibrahimnmr@gmail.com";
    const isOwnerEmail = cleanEmail === ownerEmail;

    if (role === "owner" && !isOwnerEmail) {
      return NextResponse.json(
        { error: "This email address is not authorized as the platform owner." },
        { status: 403 }
      );
    }

    if (isOwnerEmail || role === "owner") {
      return NextResponse.json({
        success: true,
        isOwner: true,
        isAlreadyActivated: true,
        user: {
          email: cleanEmail,
          fullName: fullName || "Ahmed Ibrahim",
          role: "owner",
          teamId: teamId || null,
          phone: phone || "",
        },
      });
    }

    // 2. Check Database / Store for Authorized Member
    let profileData: any = null;

    if (supabaseAdmin) {
      try {
        const { data: sbProfile } = await supabaseAdmin
          .from("profiles")
          .select("full_name, role, team_id, approved")
          .eq("email", cleanEmail)
          .maybeSingle();
        if (sbProfile) profileData = sbProfile;
      } catch (e) {
        console.error("Supabase check error in verify-eligibility:", e);
      }
    }

    if (!profileData && neonUrl) {
      let client = null;
      try {
        client = await getNeonClient();
        if (client) {
          const res = await client.query(
            "SELECT full_name, role, team_id, approved FROM public.profiles WHERE LOWER(email) = $1 LIMIT 1",
            [cleanEmail]
          );
          if (res.rows.length > 0) profileData = res.rows[0];
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (client) {
          try { await client.end(); } catch (err) {}
        }
      }
    }

    if (!profileData && cockroachUrl) {
      let client = null;
      try {
        client = await getCockroachClient();
        if (client) {
          const res = await client.query(
            "SELECT full_name, role, team_id, approved FROM public.profiles WHERE LOWER(email) = $1 LIMIT 1",
            [cleanEmail]
          );
          if (res.rows.length > 0) profileData = res.rows[0];
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (client) {
          try { await client.end(); } catch (err) {}
        }
      }
    }

    // Fallback to static mock users
    if (!profileData) {
      const mockMatch = mockUsers.find((u) => u.email.toLowerCase() === cleanEmail);
      if (mockMatch) {
        profileData = {
          full_name: mockMatch.full_name,
          role: mockMatch.role,
          team_id: mockMatch.team_id,
          secondary_teams: mockMatch.secondary_teams || [],
          approved: mockMatch.approved,
        };
      }
    }

    // If step === 1 or no teamId specified yet, we only verify email registration
    if (step === 1 || !teamId) {
      if (!profileData) {
        return NextResponse.json({
          success: false,
          notFoundInServerDb: true,
          error: "This email is not registered in the platform yet. Please contact the platform owner.",
        });
      }

      let isAlreadyActivated = false;
      if (cleanEmail === "ahmedibrahimnmr@gmail.com" || cleanEmail === "4z5sv.3x@gmail.com") {
        isAlreadyActivated = true;
      } else if (mockUsers.some((u) => u.email.toLowerCase() === cleanEmail)) {
        isAlreadyActivated = true;
      } else if (supabaseAdmin) {
        try {
          const { data: usersData } = await (supabaseAdmin.auth.admin as any).listUsers({ filter: cleanEmail });
          if (usersData && usersData.users && usersData.users.some((u: any) => u.email?.toLowerCase() === cleanEmail)) {
            isAlreadyActivated = true;
          }
        } catch (err) {}
      }

      return NextResponse.json({
        success: true,
        emailExists: true,
        isAlreadyActivated,
        user: {
          email: cleanEmail,
          fullName: profileData.full_name || fullName,
          role: profileData.role,
          teamId: profileData.team_id,
          secondary_teams: profileData.secondary_teams || [],
        },
      });
    }

    // If still not found in server DB during step 2, return notFoundInServerDb so client can check localStorage
    if (!profileData) {
      return NextResponse.json({
        success: false,
        notFoundInServerDb: true,
        error: "This email is not registered in the platform yet. Please contact the platform owner.",
      });
    }

    // 3. Strict Rules Enforcement for Step 2
    const isPrimaryTeam = profileData.team_id === teamId;
    const isSecondaryTeam = Array.isArray(profileData.secondary_teams) && profileData.secondary_teams.includes(teamId);

    // Rule A: Check Team match if assigned
    if (profileData.team_id && profileData.team_id !== "null" && !isPrimaryTeam && !isSecondaryTeam) {
      return NextResponse.json({
        success: false,
        error: "This email is registered under a different team.",
      });
    }

    // Rule B: Check Role match
    if (profileData.role && profileData.role !== role && profileData.role !== "super_admin") {
      return NextResponse.json({
        success: false,
        error: "Your registered role does not match the selected role.",
      });
    }

    // Rule C: Check closed team status
    const selectedTeam = mockTeams.find((t) => t.id === teamId);
    if (selectedTeam && selectedTeam.recruitment_status === "closed" && !profileData.team_id && !isSecondaryTeam) {
      return NextResponse.json({
        success: false,
        error: "This team is currently closed for new recruitment.",
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        email: cleanEmail,
        fullName: profileData.full_name || fullName,
        teamId: profileData.team_id || teamId,
        role: profileData.role || role,
        secondary_teams: profileData.secondary_teams || [],
      },
    });
  } catch (err: unknown) {
    console.error("Error in verify-eligibility:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred during verification." },
      { status: 500 }
    );
  }
}
