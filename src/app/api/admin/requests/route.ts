import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/auth-utils";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const adminCheck = await verifyAdmin();
    if (!adminCheck.authorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const supabase = await createServerSupabase();
    if (!supabase) return NextResponse.json({ error: "DB Error" }, { status: 500 });

    const { data: requests, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, team_id, skills, university, academic_year, created_at, role, rejection_reason")
      .eq("approved", false)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: (error as Error).message }, { status: 500 });
    }

    return NextResponse.json({ success: true, requests });
  } catch (err: unknown) {
    return NextResponse.json({ error: "Failed to fetch requests" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminCheck = await verifyAdmin();
    if (!adminCheck.authorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { userId, action, role, teamId, rejectionReason, internalNotes } = await request.json();

    if (!userId || !action) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const supabase = await createServerSupabase();
    if (!supabase) return NextResponse.json({ error: "DB Error" }, { status: 500 });

    if (action === "approve") {
      const { error } = await supabase
        .from("profiles")
        .update({
          approved: true,
          role: role || 'member',
          team_id: teamId || null,
          internal_notes: internalNotes || '',
          rejection_reason: null
        })
        .eq("id", userId);

      if (error) return NextResponse.json({ error: (error as Error).message }, { status: 500 });
      return NextResponse.json({ success: true, message: "User approved successfully" });
    } else if (action === "reject") {
      const { error } = await supabase
        .from("profiles")
        .update({
          approved: false,
          rejection_reason: rejectionReason || 'Your application was declined.'
        })
        .eq("id", userId);

      if (error) return NextResponse.json({ error: (error as Error).message }, { status: 500 });
      return NextResponse.json({ success: true, message: "User rejected successfully" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json({ error: "Action failed" }, { status: 500 });
  }
}
