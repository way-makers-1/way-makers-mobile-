import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  // Ensure this is only accessible in development or testing environments
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: "Not allowed in production" }, { status: 403 });
  }

  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: "Email required" }, { status: 400 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Find user by email
    const { data: users, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    
    if (listError) throw listError;

    const user = users.users.find(u => u.email === email);
    if (!user) {
      return NextResponse.json({ success: true, message: "User not found" });
    }

    // Delete user
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;

    // Delete associated profile data
    await supabaseAdmin.from('profiles').delete().eq('id', user.id);
    await supabaseAdmin.from('course_progress').delete().eq('user_id', user.id);
    await supabaseAdmin.from('coins_ledger').delete().eq('user_id', user.id);

    return NextResponse.json({ success: true, message: `User ${email} deleted successfully` });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
