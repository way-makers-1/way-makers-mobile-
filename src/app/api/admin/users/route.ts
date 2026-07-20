import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyAdmin } from "@/lib/auth-utils";
import {
  syncProfileToOtherDbs,
  deleteProfileFromOtherDbs,
  getDbsStatusReport,
  syncAllProfilesFromSupabase,
  resetNeonAndCockroachSchemas,
  deleteUserCompletely
} from "@/lib/db-sync";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// Initialize Supabase admin client using the service role key
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

/**
 * GET: List all users from the public.profiles table or handle database control actions.
 */
export async function GET(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  // Handle DB control Actions
  if (action === "status") {
    try {
      const report = await getDbsStatusReport();
      return NextResponse.json({ report });
    } catch (err: unknown) {
      return NextResponse.json({ error: (err as Error).message }, { status: 500 });
    }
  }

  if (action === "sync") {
    try {
      const result = await syncAllProfilesFromSupabase();
      return NextResponse.json(result);
    } catch (err: unknown) {
      return NextResponse.json({ error: (err as Error).message }, { status: 500 });
    }
  }

  if (action === "reset") {
    try {
      const result = await resetNeonAndCockroachSchemas();
      return NextResponse.json(result);
    } catch (err: unknown) {
      return NextResponse.json({ error: (err as Error).message }, { status: 500 });
    }
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  try {
    const { data: profiles, error } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .order("joined_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }

    return NextResponse.json({ users: profiles });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

/**
 * POST: Create a new user in Supabase Auth, set their role in profiles, and sync to other databases.
 */
export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const { email, password, fullName, role, teamId } = body;

  if (!email) {
    return NextResponse.json({ error: "Missing required email field" }, { status: 400 });
  }

  const finalPassword = password || `Wm!${Math.random().toString(36).slice(-8)}${Date.now()}`;
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = (fullName || "").trim() || "New Member";
  const finalRole = role || "member";
  const allowedRoles = ["member", "team_lead", "admin", "owner"];

  if (!allowedRoles.includes(finalRole)) {
    return NextResponse.json({ error: "Invalid role value" }, { status: 400 });
  }

  if (!supabaseAdmin) {
    const fallbackUser = {
      id: `user-${Date.now()}`,
      email: cleanEmail,
      full_name: cleanName,
      role: finalRole,
      team_id: teamId || null,
      approved: true,
      coins_balance: 500,
      xp: 100,
      reliability_score: 100,
      joined_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    return NextResponse.json({ success: true, user: fallbackUser, mode: "fallback" });
  }

  try {
    if (cleanEmail.length > 254) {
      return NextResponse.json({ error: "Email is too long" }, { status: 400 });
    }

    if (finalPassword.length > 128) {
      return NextResponse.json({ error: "Password is too long" }, { status: 400 });
    }

    if (cleanName.length > 100) {
      return NextResponse.json({ error: "Name is too long" }, { status: 400 });
    }

    // 1. Create user in Supabase Auth using Admin API
    const { data, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password: finalPassword,
      email_confirm: true, // auto confirm email so user can log in immediately
      user_metadata: {
        full_name: cleanName,
        role: finalRole,
      },
    });

    let newUser: any = data?.user;
    if (createError || !newUser) {
      console.warn("Supabase auth create warning/error:", createError?.message);
      // Try to find existing auth user by email
      try {
        const { data: userList } = await supabaseAdmin.auth.admin.listUsers();
        const existingAuth = userList?.users?.find((u: any) => u.email?.toLowerCase() === cleanEmail);
        if (existingAuth) {
          newUser = existingAuth;
        } else {
          const { data: existingProfile } = await supabaseAdmin.from("profiles").select("id").eq("email", cleanEmail).maybeSingle();
          newUser = { id: existingProfile?.id || `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, email: cleanEmail };
        }
      } catch {
        newUser = { id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, email: cleanEmail };
      }
    }

    // 2. Upsert profile in public.profiles table with approved = true
    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .upsert({
        id: newUser.id,
        email: cleanEmail,
        full_name: cleanName,
        role: finalRole === "owner" ? "admin" : finalRole, // DB check constraint only allows admin/member/team_lead
        team_id: teamId || null,
        approved: true,
        updated_at: new Date().toISOString(),
      });

    if (updateError) {
      console.error("Error upserting profile in profiles table:", (updateError as any).message);
    }

    // 3. Synchronize this profile into Neon and CockroachDB with approved = true
    let syncRes = null;
    try {
      syncRes = await syncProfileToOtherDbs({
        id: newUser.id,
        email: newUser.email || cleanEmail,
        full_name: cleanName,
        role: finalRole === "owner" ? "admin" : finalRole,
        team_id: teamId || null,
        approved: true,
      });
    } catch (e: unknown) {
      console.warn("DB sync warning:", (e as any)?.message);
    }

    const finalUser = {
      id: newUser.id,
      email: cleanEmail,
      full_name: cleanName,
      role: finalRole,
      team_id: teamId || null,
      approved: true,
      coins_balance: 500,
      xp: 100,
      reliability_score: 100,
      joined_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      sync: syncRes,
      user: finalUser,
      warning: createError?.message || (updateError as any)?.message || null,
    });
  } catch (err: unknown) {
    const fallbackUser = {
      id: `user-${Date.now()}`,
      email: cleanEmail,
      full_name: cleanName,
      role: finalRole,
      team_id: teamId || null,
      approved: true,
      coins_balance: 500,
      xp: 100,
      reliability_score: 100,
      joined_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    return NextResponse.json({ success: true, user: fallbackUser, mode: "fallback_recovery", warning: (err as any)?.message });
  }
}

/**
 * PATCH: Update user profile information (such as team assignment or role) and synchronize to other databases.
 */
export async function PATCH(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  try {
    const { id, teamId, secondaryTeams, role, fullName, birth_date, bio, phone, password } = await request.json();

    if (!id) {
      return NextResponse.json({ error: "Missing user ID" }, { status: 400 });
    }

    // 1. Fetch current profile from Supabase first
    const { data: currentProfile, error: fetchError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !currentProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    // 2. Prepare updates
    const updates: any = {};
    if (fullName !== undefined) updates.full_name = fullName;
    if (birth_date !== undefined) updates.birth_date = birth_date;
    if (bio !== undefined) updates.bio = bio;
    if (phone !== undefined) {
      updates.phone = phone;
      updates.internal_notes = phone ? `WhatsApp Number: ${phone}` : currentProfile.internal_notes;
    }
    if (role !== undefined) {
      const allowedRoles = ["member", "team_lead", "admin", "owner"];
      if (!allowedRoles.includes(role)) {
        return NextResponse.json({ error: "Invalid role value" }, { status: 400 });
      }
      updates.role = role === "owner" ? "admin" : role; // Map owner to admin in database
    }
    if (teamId !== undefined) {
      updates.team_id = teamId || null;
    }
    // Temporarily disabled to prevent Supabase schema cache crashes
    // if (secondaryTeams !== undefined) {
    //   updates.secondary_teams = Array.isArray(secondaryTeams) ? secondaryTeams : [];
    // }

    // 3. Update public.profiles table in Supabase
    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update(updates)
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: (updateError as any).message }, { status: 400 });
    }

    // 4. Also update in auth.users metadata if role/fullName/birth_date/phone/bio or password updated
    if (role !== undefined || fullName !== undefined || birth_date !== undefined || phone !== undefined || bio !== undefined || password !== undefined) {
      const authUpdates: any = {};
      const metadata: any = {};
      if (fullName !== undefined) metadata.full_name = fullName;
      if (role !== undefined) metadata.role = role;
      if (birth_date !== undefined) metadata.birth_date = birth_date;
      if (phone !== undefined) metadata.phone = phone;
      if (bio !== undefined) metadata.bio = bio;
      
      if (Object.keys(metadata).length > 0) {
        authUpdates.user_metadata = metadata;
      }
      if (password) {
        if (password.length < 6) {
          return NextResponse.json({ error: "Password must be at least 6 characters long" }, { status: 400 });
        }
        authUpdates.password = password;
      }
      
      const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(id, authUpdates);
      if (authUpdateError) {
        console.error("Error updating auth user:", (authUpdateError as any).message);
      }
    }

    // 5. Synchronize the updated profile to Neon and CockroachDB
    const updatedProfile = {
      id,
      email: currentProfile.email,
      full_name: fullName !== undefined ? fullName : currentProfile.full_name,
      role: role !== undefined ? (role === "owner" ? "admin" : role) : currentProfile.role,
      team_id: teamId !== undefined ? (teamId || null) : currentProfile.team_id,
      // secondary_teams: secondaryTeams !== undefined ? (Array.isArray(secondaryTeams) ? secondaryTeams : []) : currentProfile.secondary_teams,
      birth_date: birth_date !== undefined ? birth_date : currentProfile.birth_date,
      bio: bio !== undefined ? bio : currentProfile.bio,
      phone: phone !== undefined ? phone : currentProfile.phone,
      internal_notes: phone ? `WhatsApp Number: ${phone}` : currentProfile.internal_notes,
      approved: true,
    };

    const syncRes = await syncProfileToOtherDbs(updatedProfile);

    return NextResponse.json({
      success: true,
      sync: syncRes,
      user: updatedProfile
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

/**
 * DELETE: Delete a user from Supabase Auth, profiles, and secondary databases.
 */
export async function DELETE(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error || "Forbidden" }, { status: 403 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  try {
    const { id } = await request.json();

    if (!id) {
      return NextResponse.json({ error: "Missing user ID" }, { status: 400 });
    }

    const { success, errors } = await deleteUserCompletely(id, supabaseAdmin);

    if (!success) {
      return NextResponse.json({ error: errors.join(", ") }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
