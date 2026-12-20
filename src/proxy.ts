import { NextResponse, type NextRequest } from "next/server";
import { decrypt, SESSION_COOKIE } from "@/lib/jwt";

/*
 * Optimistic auth check: only verifies the cookie's signature, no database.
 * Real authorization happens in the Data Access Layer on every page and
 * Server Action; this just avoids rendering protected pages for signed-out
 * visitors and bounces signed-in users away from /login.
 */
const PUBLIC = ["/login", "/signup"];

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isPublic = PUBLIC.includes(pathname);
  const session = await decrypt(req.cookies.get(SESSION_COOKIE)?.value);

  if (!session && !isPublic) {
    const url = new URL("/login", req.nextUrl);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (session && isPublic) return NextResponse.redirect(new URL("/today", req.nextUrl));
  return NextResponse.next();
}

export const config = {
  // Skip Next internals, static files, PWA assets and the health check.
  matcher: ["/((?!_next/static|_next/image|api/health|favicon.ico|icon|apple-icon|manifest.webmanifest|icons/|sw.js|.*\\.(?:png|svg|jpg|webp|ico|txt|woff2?)$).*)"],
};
