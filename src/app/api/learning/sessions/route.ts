import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { data, error } = await supabase
      .from("learning_sessions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ sessions: data });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { course_id, start_time, duration_seconds } = await request.json();
  if (!course_id || duration_seconds === undefined) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Prevent spamming zero-duration or spoofed long sessions
  if (duration_seconds < 5 || duration_seconds > 86400) {
    return NextResponse.json({ success: true, message: "Session ignored" }); // Graceful ignore
  }

  try {
    const endTime = new Date().toISOString();
    const startTime = start_time || new Date(Date.now() - duration_seconds * 1000).toISOString();

    const { data, error } = await supabase
      .from("learning_sessions")
      .insert({
        user_id: user.id,
        course_id,
        start_time: startTime,
        end_time: endTime,
        duration_seconds
      })
      .select()
      .single();
      
    if (error) throw error;
    return NextResponse.json({ session: data });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
