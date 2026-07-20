import { NextResponse, type NextRequest } from "next/server";
import { enforceAuthRateLimit } from "@/lib/rate-limit";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Rate-limit login attempts
    const rateLimited = enforceAuthRateLimit(request, "login", cleanEmail, {
      limit: 10,
      windowSeconds: 60,
    });
    if (rateLimited) return rateLimited;

    const supabase = await createServerSupabase();

    if (!supabase) {
      return NextResponse.json({ error: "Service configuration error" }, { status: 503 });
    }

    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: password,
    });

    if (signInError) {
      console.error("Login Error:", signInError.message);
      // Never expose technical errors
      return NextResponse.json({ error: "Invalid email address or password" }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      session: signInData.session,
    });
  } catch (err: unknown) {
    console.error("Login API route error:", err);
    return NextResponse.json({ error: "An unexpected error occurred while signing in" }, { status: 500 });
  }
}
