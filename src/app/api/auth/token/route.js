import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { SignJWT } from "jose";
import { auth } from "@/lib/auth";

const JWT_ISSUER = "green-basket";
const JWT_AUDIENCE = "green-basket-api";
const JWT_ALGORITHM = "HS256";
const TOKEN_TTL_SECONDS = 15 * 60;
const INACTIVE_ACCOUNT_MESSAGE =
  "This account has been deactivated. Please contact an administrator.";

export const dynamic = "force-dynamic";

const noStoreHeaders = { "Cache-Control": "no-store" };

const jsonError = (message, status) =>
  NextResponse.json({ message }, { status, headers: noStoreHeaders });

// Mints a short-lived JWT for the current Better Auth session. The browser
// calls this with its httpOnly session cookie, then sends the JWT as
// "Authorization: Bearer <token>" to the Express API.
export async function GET() {
  try {
    const secret = String(process.env.JWT_SECRET || "").trim();

    if (!secret) {
      console.error("JWT_SECRET is missing from the frontend environment.");
      return jsonError("Authentication is not configured on the server.", 500);
    }

    const session = await auth.api.getSession({ headers: await headers() });
    const user = session?.user;

    if (!user) {
      return jsonError("Please sign in to continue.", 401);
    }

    if (user.active === false || user.disabled === true) {
      return jsonError(INACTIVE_ACCOUNT_MESSAGE, 403);
    }

    const userId = String(user.id || user._id || "").trim();
    const sessionId = String(session?.session?.id || session?.session?._id || "").trim();

    if (!userId || !sessionId) {
      return jsonError("Your session could not be verified. Please sign in again.", 401);
    }

    const role = String(user.role || "customer").trim().toLowerCase() || "customer";
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + TOKEN_TTL_SECONDS;

    const token = await new SignJWT({
      role,
      sid: sessionId,
      email: user.email || "",
      name: user.name || "",
    })
      .setProtectedHeader({ alg: JWT_ALGORITHM, typ: "JWT" })
      .setSubject(userId)
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setIssuedAt(now)
      .setExpirationTime(expiresAt)
      .sign(new TextEncoder().encode(secret));

    return NextResponse.json(
      {
        token,
        tokenType: "Bearer",
        expiresIn: TOKEN_TTL_SECONDS,
        expiresAt: expiresAt * 1000,
        user: {
          id: userId,
          name: user.name || "",
          email: user.email || "",
          image: user.image || "",
          role,
        },
      },
      { headers: noStoreHeaders }
    );
  } catch (error) {
    console.error("JWT mint error:", error?.message || error);
    return jsonError("Could not create a session token. Please sign in again.", 401);
  }
}
