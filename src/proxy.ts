import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n";
import { createServerClient } from "@supabase/ssr";

const PUBLIC_PATHS = ["/", "/login", "/signup", "/pending-approval"];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Locale cookie hydration ──────────────────────────────────────────────
  let response = NextResponse.next({
    request,
  });

  if (!request.cookies.get(LOCALE_COOKIE_NAME)) {
    response.cookies.set(LOCALE_COOKIE_NAME, "en", {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  // ── Route guarding (only meaningful with real Supabase auth) ─────────────
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";

  if (supabaseUrl && supabaseAnonKey && !useMock) {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Guard protected paths
    if (!user && !isPublic(pathname)) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (user) {
      // Fetch user profile to check role and approval status
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, approved")
        .eq("id", user.id)
        .single();
      
      const role = profile?.role;
      const isOwner = user.email?.toLowerCase() === "ahmedibrahimnmr@gmail.com" || role === "owner" || role === "super_admin" || role === "admin";
      const isApproved = (profile?.approved ?? false) || isOwner;

      // Guard unapproved users
      if (!isApproved && pathname !== "/pending-approval" && !pathname.startsWith("/api/auth/logout")) {
        if (pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Account pending approval" }, { status: 403 });
        }
        return NextResponse.redirect(new URL("/pending-approval", request.url));
      }

      // Guard admin paths for signed-in users
      if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
        // SECURITY: role must come from the `profiles` table or match the hardcoded owner email
        if (!isOwner) {
          if (pathname.startsWith("/api/")) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
          }
          return NextResponse.redirect(new URL("/", request.url));
        }
      }

      // Signed-in users shouldn't see the login page or signup page (except root /).
      // Also, if approved, they shouldn't see pending-approval page.
      if (pathname !== "/" && isPublic(pathname) && isApproved) {
        return NextResponse.redirect(new URL("/", request.url));
      }
    }
  } else {
    // In production, block access to protected paths if Supabase is misconfigured
    if (process.env.NODE_ENV === "production" && !isPublic(pathname)) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Service unavailable due to configuration error" }, { status: 503 });
      }
      return new NextResponse("Service configuration error. Please contact administrator.", { status: 503 });
    }
  }

  return response;
}

export const config = {
  // Run on all routes except static assets and API/auth callbacks.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth).*)"],
};
