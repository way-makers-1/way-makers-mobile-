import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getVerifiedRole } from "@/lib/auth-utils";
import { createClient } from "@supabase/supabase-js";

export const runtime = 'edge';

function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = await getVerifiedRole(supabase, user.id);
  const isAdmin = role === "admin" || role === "owner" || role === "super_admin";
  
  if (!isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { message } = await request.json();
  const groqApiKey = process.env.GROQ_API_KEY || "process.env.GROQ_API_KEY || "***"";

  if (!groqApiKey) {
    return NextResponse.json({ error: "GROQ_API_KEY is not configured" }, { status: 500 });
  }

  const todayDate = new Date().toISOString().split('T')[0];
  const systemPrompt = `
You are the "Way Makers Admin AI Assistant". Your job is to read the admin's instructions and execute administrative actions by returning a STRICT JSON payload.

TODAY'S DATE: ${todayDate}. Use this to resolve relative dates (e.g. "after 4 days") into an absolute YYYY-MM-DD date.

Supported Actions:
1. "create_announcement": Publishes an announcement to the community feed.
   Payload: { "title": "string", "body": "string" }
2. "create_course": Publishes a new course to the marketplace.
   Payload: { "title": "string", "description": "string", "total_hours": 0, "direct_link": "url", "publish_date"?: "YYYY-MM-DD" }
3. "send_notification": Sends a system notification to all members.
   Payload: { "title": "string", "body": "string" }
4. "reward_user": Rewards coins to members.
   Payload: { "amount": integer, "target": "all" | "user" | "team", "target_value"?: "string" }
5. "get_stats": Returns platform statistics.
   Payload: { "message": "Fetching stats..." }
6. "approve_courses": Approves all pending courses.
   Payload: { "message": "Approving courses..." }
7. "set_course_deadline": Sets or updates the enrollment deadline for an existing course.
   Payload: { "course_title": "string", "deadline_date": "YYYY-MM-DD" }
8. "approve_user": Approves a new user so they can access the platform.
   Payload: { "name": "string" }
9. "reset_password": Forcefully updates a user's password.
   Payload: { "name_or_email": "string", "new_password": "string" }
10. "update_course": Updates an existing course's details (e.g. fixing mistakes in title, description, URL, or hours).
   Payload: { "course_title_to_find": "string", "updates": { "title"?: "string", "description"?: "string", "direct_link"?: "string", "total_hours"?: 0 } }
11. "reply": Reply conversationally if no action is needed, OR if the admin asks you to perform a task outside these exact supported actions.
   Payload: { "message": "Polite explanation of why you cannot perform the requested action yet." }

CRITICAL RULE: DO NOT hallucinate actions. Do NOT use "create_course" unless explicitly asked to publish a brand new course from scratch.

Return ONLY valid JSON matching this schema:
{
  "action": "create_announcement" | "create_course" | "send_notification" | "reward_user" | "get_stats" | "approve_courses" | "set_course_deadline" | "approve_user" | "reset_password" | "update_course" | "reply",
  "payload": { ...fields }
}
`;

  try {
    const aiRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${groqApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message }
        ],
        temperature: 0.1,
        response_format: { type: "json_object" }
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      console.error("Groq API Error:", errText);
      throw new Error(`Failed to get response from AI: ${errText}`);
    }

    const aiData = await aiRes.json();
    const content = aiData.choices[0].message.content;
    const parsed = JSON.parse(content);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseAdmin = supabaseUrl && supabaseServiceKey
      ? createClient(supabaseUrl, supabaseServiceKey)
      : null;

    if (!supabaseAdmin) {
      throw new Error("Supabase admin not configured for backend actions");
    }

    // Handle create_announcement
    if (parsed.action === "create_announcement") {
      const { error } = await supabaseAdmin.from("community_posts").insert({
        id: generateUUID(),
        author_id: user.id,
        body: `**${parsed.payload.title}**\n\n${parsed.payload.body}`,
        is_announcement: true,
        team_id: null
      });
      if (error) throw error;
      return NextResponse.json({ reply: `✅ I have successfully published the announcement: "${parsed.payload.title}"!` });
    } 
    
    // Handle create_course
    if (parsed.action === "create_course") {
      let published_at = undefined;
      if (parsed.payload.publish_date) {
        try {
          published_at = new Date(parsed.payload.publish_date).toISOString();
        } catch(e) {}
      }

      const { data, error } = await supabaseAdmin.from("courses").insert({
        id: generateUUID(),
        title: parsed.payload.title,
        description: parsed.payload.description,
        total_hours: parsed.payload.total_hours || 0,
        direct_link: parsed.payload.direct_link || "#",
        creator_id: user.id,
        status: "approved",
        category: "general",
        instructor_name: "AI Assistant",
        instructor_team: "Way Makers Admin",
        ...(published_at ? { published_at } : {})
      }).select().single();

      if (error) throw error;
      await supabaseAdmin.from("course_analytics").insert({ course_id: data.id });
      return NextResponse.json({ reply: `✅ I have successfully created the course: "${parsed.payload.title}"!` });
    }

    // Handle update_course
    if (parsed.action === "update_course") {
      const { course_title_to_find, updates } = parsed.payload;
      
      // Find the course first
      const { data: searchResults, error: searchError } = await supabaseAdmin
        .from("courses")
        .select("id, title")
        .ilike("title", `%${course_title_to_find}%`)
        .limit(1);
        
      if (searchError) throw searchError;
      if (!searchResults || searchResults.length === 0) {
        return NextResponse.json({ reply: `❌ I couldn't find a course matching "${course_title_to_find}".` });
      }
      
      const courseId = searchResults[0].id;
      
      // Filter out empty updates
      const validUpdates: any = {};
      if (updates.title) validUpdates.title = updates.title;
      if (updates.description) validUpdates.description = updates.description;
      if (updates.direct_link) validUpdates.direct_link = updates.direct_link;
      if (updates.total_hours !== undefined) validUpdates.total_hours = updates.total_hours;
      
      if (Object.keys(validUpdates).length === 0) {
        return NextResponse.json({ reply: `⚠️ I found the course "${searchResults[0].title}", but no valid updates were provided.` });
      }

      const { error: updateError } = await supabaseAdmin
        .from("courses")
        .update(validUpdates)
        .eq("id", courseId);
        
      if (updateError) throw updateError;
      
      return NextResponse.json({ reply: `✅ I have successfully updated the course: "${searchResults[0].title}"!` });
    }

    // Handle send_notification
    if (parsed.action === "send_notification") {
      const { data: users } = await supabaseAdmin.from("profiles").select("id");
      if (users) {
        const notifications = users.map(u => ({
          id: generateUUID(),
          user_id: u.id,
          title: parsed.payload.title,
          body: parsed.payload.body,
          category: "system"
        }));
        const { error } = await supabaseAdmin.from("notifications").insert(notifications);
        if (error) throw error;
      }
      return NextResponse.json({ reply: `🔔 Notification "${parsed.payload.title}" has been sent to ${users?.length || 0} members!` });
    }

      // Handle reward_user
      if (parsed.action === "reward_user") {
        const amount = parsed.payload.amount || 0;
        const target = parsed.payload.target || "all";
        const targetValue = parsed.payload.target_value;

        let query = supabaseAdmin.from("profiles").select("id, coins_balance, full_name");

        if (target === "user" && targetValue) {
          query = query.ilike("full_name", `%${targetValue}%`);
        } else if (target === "team" && targetValue) {
          // Find team id first
          const { data: teams } = await supabaseAdmin.from("teams").select("id").ilike("name", `%${targetValue}%`).limit(1);
          if (teams && teams.length > 0) {
            query = query.eq("team_id", teams[0].id);
          } else {
            return NextResponse.json({ reply: `🛑 I couldn't find any team matching "${targetValue}".` });
          }
        }

        const { data: users, error: fetchErr } = await query;
        if (fetchErr) {
          console.error("Fetch profiles error:", fetchErr);
        }
        
        if (!users || users.length === 0) {
          return NextResponse.json({ reply: `🛑 I couldn't find anyone matching your request to reward.` });
        }

        for (const u of users) {
          await supabaseAdmin.from("profiles").update({ coins_balance: (u.coins_balance || 0) + amount }).eq("id", u.id);
        }

        if (users.length === 1) {
          return NextResponse.json({ reply: `💰 Successfully rewarded ${amount} Way Coins to **${users[0].full_name}**!` });
        } else {
          return NextResponse.json({ reply: `💰 Successfully rewarded ${amount} Way Coins to ${users.length} members!` });
        }
      }

    // Handle get_stats
    if (parsed.action === "get_stats") {
      const [
        { count: usersCount }, 
        { count: coursesCount }, 
        { count: postsCount },
        { count: pendingCoursesCount },
        { count: pendingMembersCount }
      ] = await Promise.all([
        supabaseAdmin.from("profiles").select("*", { count: 'exact', head: true }),
        supabaseAdmin.from("courses").select("*", { count: 'exact', head: true }),
        supabaseAdmin.from("community_posts").select("*", { count: 'exact', head: true }),
        supabaseAdmin.from("courses").select("*", { count: 'exact', head: true }).eq("status", "pending_review"),
        supabaseAdmin.from("profiles").select("*", { count: 'exact', head: true }).eq("approved", false)
      ]);
      
      return NextResponse.json({ reply: `📊 **Platform Statistics:**\n\n- 👥 Total Members: **${usersCount || 0}**\n- ⏳ Pending Members: **${pendingMembersCount || 0}**\n- 📚 Total Courses: **${coursesCount || 0}**\n- ⏳ Pending Courses: **${pendingCoursesCount || 0}**\n- 💬 Community Posts: **${postsCount || 0}**` });
    }

    // Handle approve_courses
    if (parsed.action === "approve_courses") {
      const { error } = await supabaseAdmin.from("courses").update({ status: "approved" }).eq("status", "pending_review");
      if (error) throw error;
      return NextResponse.json({ reply: "✅ All pending courses have been approved." });
    }

    // Handle approve_user
    if (parsed.action === "approve_user") {
      const name = parsed.payload.name;
      if (!name) return NextResponse.json({ reply: "🛑 I need the user's name to approve them." });
      
      const { data: users, error: fetchErr } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name")
        .ilike("full_name", `%${name}%`)
        .eq("approved", false)
        .limit(1);

      if (fetchErr || !users || users.length === 0) {
        return NextResponse.json({ reply: `🛑 I couldn't find any pending user matching "${name}".` });
      }

      const userToApprove = users[0];
      const { error: updateErr } = await supabaseAdmin
        .from("profiles")
        .update({ approved: true })
        .eq("id", userToApprove.id);

      if (updateErr) {
        console.error("Failed to approve user:", updateErr);
        return NextResponse.json({ reply: `🛑 Failed to approve "${userToApprove.full_name}".` });
      }

      return NextResponse.json({ reply: `✅ Successfully approved **${userToApprove.full_name}**! They can now log in.` });
    }

    // Handle reset_password
    if (parsed.action === "reset_password") {
      const query = parsed.payload.name_or_email;
      const newPassword = parsed.payload.new_password;

      if (!query || !newPassword) {
        return NextResponse.json({ reply: "🛑 I need both the user's name (or email) and the new password to reset it." });
      }

      if (newPassword.length < 6) {
        return NextResponse.json({ reply: "🛑 The new password must be at least 6 characters long." });
      }

      const { data: users, error: fetchErr } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, email")
        .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
        .limit(1);

      if (fetchErr || !users || users.length === 0) {
        return NextResponse.json({ reply: `🛑 I couldn't find any user matching "${query}".` });
      }

      const targetUser = users[0];
      const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(targetUser.id, {
        password: newPassword
      });

      if (authUpdateError) {
        console.error("Failed to reset password:", authUpdateError);
        return NextResponse.json({ reply: `🛑 Failed to reset password for "${targetUser.full_name}". Error: ${authUpdateError.message}` });
      }

      return NextResponse.json({ reply: `✅ Successfully changed the password for **${targetUser.full_name}** to \`${newPassword}\`!` });
    }

    // Handle set_course_deadline
    if (parsed.action === "set_course_deadline") {
      const title = parsed.payload.course_title;
      const deadline = parsed.payload.deadline_date;
      
      if (!title || !deadline) {
        return NextResponse.json({ reply: "❌ I need both the course title and the deadline date (YYYY-MM-DD) to set a deadline." });
      }

      // Search for the course using ilike
      const searchPattern = `%${title.split(' ').filter(Boolean).join('%')}%`;
      const { data: courses, error: fetchErr } = await supabaseAdmin
        .from("courses")
        .select("id, title")
        .ilike("title", searchPattern)
        .limit(1);

      if (fetchErr || !courses || courses.length === 0) {
        return NextResponse.json({ reply: `❌ I couldn't find any course matching "${title}".` });
      }

      const course = courses[0];
      
      // Update the deadline safely
      let isoDate = "";
      try {
        isoDate = new Date(deadline).toISOString();
      } catch (e) {
        return NextResponse.json({ reply: `❌ The date format "${deadline}" is invalid. Please try again with a clear date (e.g. YYYY-MM-DD).` });
      }

      const { error: updateErr } = await supabaseAdmin
        .from("courses")
        .update({ enrollment_deadline: isoDate })
        .eq("id", course.id);

      if (updateErr) {
        console.error("Failed to update deadline:", updateErr);
        return NextResponse.json({ reply: `❌ Failed to set the deadline for "${course.title}".` });
      }

      return NextResponse.json({ reply: `📅 Successfully set the enrollment deadline for **"${course.title}"** to ${deadline}!` });
    }

    // Handle conversational reply
    if (parsed.action === "reply") {
      return NextResponse.json({ reply: parsed.payload.message || "I'm not sure how to help with that." });
    }

    return NextResponse.json({ reply: "I'm sorry, I didn't understand that action." });

  } catch (error: unknown) {
    console.error("AI Assistant Error:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
