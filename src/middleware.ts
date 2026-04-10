import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  const isAdmin = pathname.startsWith("/admin");
  const isAuthor = pathname.startsWith("/author");
  const isAuthorRegister = pathname === "/author/register";

  // Only protect /admin/* and /author/* (except /author/register)
  if (!isAdmin && !(isAuthor && !isAuthorRegister)) {
    return NextResponse.next({ request: req });
  }

  let supabaseResponse = NextResponse.next({ request: req });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request: req });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role;

  // Admin routes: ADMIN only
  if (isAdmin && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Author routes (except /author/register): AUTHOR or ADMIN
  if (isAuthor && !isAuthorRegister && role !== "AUTHOR" && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*", "/author/:path*"],
};
