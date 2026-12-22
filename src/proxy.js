import { NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";
import {
  getDashboardRole,
  getRoleHome,
  normalizeRole,
  resolvePostLoginDestination,
} from "@/lib/redirect";

const AUTH_PAGES = new Set(["/sign-in", "/sign-up"]);

const isActiveUser = (user) =>
  Boolean(user) && user.active !== false && user.disabled !== true;

// Reads the real Better Auth session from the request cookie. Deactivated
// accounts are treated as signed out so they cannot reach private pages.
const getSessionUser = async (request) => {
  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) return null;

  try {
    const session = await auth.api.getSession({ headers: request.headers });
    const user = session?.user;
    return isActiveUser(user) ? user : null;
  } catch (error) {
    console.error("Proxy session check failed:", error?.message || error);
    return null;
  }
};

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const user = await getSessionUser(request);
  const role = user ? normalizeRole(user.role) : null;

  // Signed-in users should not see the sign-in / sign-up pages. Send them back
  // to the page they were originally trying to reach (or their role home).
  if (AUTH_PAGES.has(pathname)) {
    if (!user) return NextResponse.next();

    const redirectParam = request.nextUrl.searchParams.get("redirect");
    const destination = resolvePostLoginDestination(redirectParam, role);

    return NextResponse.redirect(new URL(destination, request.url));
  }

  // Private pages (dashboard + product details): guests go straight to sign-in
  // with the full path and query string so they can be returned after login.
  if (!user) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirect", `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }

  // /dashboard has no page of its own; send each role to its own dashboard.
  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return NextResponse.redirect(new URL(getRoleHome(role), request.url));
  }

  // Keep each role inside its own dashboard area.
  const pathRole = getDashboardRole(pathname);
  if (pathRole && pathRole !== role) {
    return NextResponse.redirect(new URL(getRoleHome(role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/shop/:path+", "/sign-in", "/sign-up"],
};
