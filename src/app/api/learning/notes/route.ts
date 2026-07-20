import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");

  try {
    let query = supabase.from("course_notes").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    if (courseId) {
      query = query.eq("course_id", courseId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ notes: data });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { course_id, title, content } = await request.json();
  if (!course_id || !content) return NextResponse.json({ error: "Missing required fields" }, { status: 400 });

  try {
    const { data, error } = await supabase
      .from("course_notes")
      .insert({
        user_id: user.id,
        course_id,
        title: title || "Untitled Note",
        content
      })
      .select()
      .single();
      
    if (error) throw error;
    return NextResponse.json({ note: data });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { note_id, title, content, is_bookmarked } = await request.json();

  try {
    const updates: any = { updated_at: new Date().toISOString() };
    if (title !== undefined) updates.title = title;
    if (content !== undefined) updates.content = content;
    if (is_bookmarked !== undefined) updates.is_bookmarked = is_bookmarked;

    const { data, error } = await supabase
      .from("course_notes")
      .update(updates)
      .eq("id", note_id)
      .eq("user_id", user.id) // security check
      .select()
      .single();
      
    if (error) throw error;
    return NextResponse.json({ note: data });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const noteId = searchParams.get("noteId");

  try {
    const { error } = await supabase
      .from("course_notes")
      .delete()
      .eq("id", noteId)
      .eq("user_id", user.id);
      
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
