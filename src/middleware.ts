import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authProvider = process.env.AUTH_PROVIDER || "firebase";

  if (authProvider !== "local") {
    return NextResponse.next();
  }

  const isLoginRoute = pathname === "/admin/login";
  if (pathname.startsWith("/admin") && !isLoginRoute) {
    const cookie = request.cookies.get("admin_session");
    if (!cookie?.value) {
      const loginUrl = new URL("/admin/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};

