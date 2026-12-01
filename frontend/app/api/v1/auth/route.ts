import { NextRequest, NextResponse } from "next/server";
import { validateAuthPayload } from "../../../../lib/security/validation";
import { checkRateLimit, getClientIdentifier } from "../../../../lib/security/rate-limit";
import {
  getCurrentSession,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "../../../../lib/auth/session";
import { authenticateUser, registerUserWithOrg } from "../../../../lib/db/store";

export async function GET() {
  const session = await getCurrentSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    session,
  });
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`auth:${getClientIdentifier(req)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many auth attempts. Retry in ${rl.resetInSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const action = body?.action;

    if (action === "logout") {
      const res = NextResponse.json({ authenticated: false, session: null });
      res.cookies.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return res;
    }

    if (action === "register") {
      const valid = validateAuthPayload(body, "register");
      const { user, org, role } = registerUserWithOrg(valid);
      const token = signSessionToken({
        userId: user.id,
        email: user.email,
        fullName: user.full_name,
        organizationId: org.id,
        organizationName: org.name,
        role,
      });

      const res = NextResponse.json(
        {
          authenticated: true,
          session: {
            userId: user.id,
            email: user.email,
            fullName: user.full_name,
            organizationId: org.id,
            organizationName: org.name,
            role,
          },
        },
        { status: 201 }
      );
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    if (action === "login") {
      const valid = validateAuthPayload(body, "login");
      const { user, org, role } = authenticateUser(valid.email, valid.password);
      const token = signSessionToken({
        userId: user.id,
        email: user.email,
        fullName: user.full_name,
        organizationId: org.id,
        organizationName: org.name,
        role,
      });

      const res = NextResponse.json({
        authenticated: true,
        session: {
          userId: user.id,
          email: user.email,
          fullName: user.full_name,
          organizationId: org.id,
          organizationName: org.name,
          role,
        },
      });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    return NextResponse.json({ error: "Unsupported auth action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Authentication failed." },
      { status: 400 }
    );
  }
}