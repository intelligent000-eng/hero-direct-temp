import { NextRequest, NextResponse } from "next/server";
import {
  HOMEOWNER_COOKIE_NAME,
  createHomeownerCookieConfig,
  createHomeownerToken,
  getHomeownerSession,
  hashPassword,
  verifyEmailVerificationToken,
} from "@/lib/auth";
import {
  createHomeownerInDb,
  DuplicateHomeownerEmailError,
  findHomeownerByEmailInDb,
  verifyHomeownerLoginInDb,
} from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PHONE_DIGITS_RE = /\d/g;

export async function GET(request: NextRequest) {
  const session = await getHomeownerSession(request);
  if (!session) {
    return NextResponse.json({ authenticated: false, homeowner: null });
  }

  try {
    const dbRecord = await findHomeownerByEmailInDb(session.email);
    if (!dbRecord) {
      return NextResponse.json({ authenticated: false, homeowner: null });
    }
    return NextResponse.json({
      authenticated: true,
      homeowner: {
        homeownerId: dbRecord.id,
        fullName: dbRecord.fullName,
        email: dbRecord.email,
        phone: dbRecord.phone,
      },
    });
  } catch {
    return NextResponse.json({
      authenticated: true,
      homeowner: {
        homeownerId: session.homeownerId,
        fullName: session.fullName,
        email: session.email,
        phone: "",
      },
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.AUTH_SECRET?.trim()) {
      return NextResponse.json(
        { error: "Authentication secret is not configured." },
        { status: 503 }
      );
    }

    const body = (await request.json()) as {
      mode?: "login" | "register";
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
      emailVerificationToken?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (body.mode === "register") {
      const fullName = (body.fullName ?? "").trim();
      const phone = (body.phone ?? "").trim();
      const emailVerificationToken = (body.emailVerificationToken ?? "").trim();

      if (!fullName) {
        return NextResponse.json(
          { error: "Full name is required." },
          { status: 400 }
        );
      }
      if ((phone.match(PHONE_DIGITS_RE)?.length ?? 0) < 7) {
        return NextResponse.json(
          {
            error:
              "Enter a valid phone number so matched Heroes can contact you.",
          },
          { status: 400 }
        );
      }
      if (!email) {
        return NextResponse.json(
          { error: "Email address is required." },
          { status: 400 }
        );
      }
      if (
        !verifyEmailVerificationToken(
          emailVerificationToken,
          email,
          "homeowner_email_verified"
        )
      ) {
        return NextResponse.json(
          {
            error:
              "Verify your email with the 6-digit code sent to your inbox first.",
          },
          { status: 400 }
        );
      }
      if (password.length < 8) {
        return NextResponse.json(
          { error: "Create a password with at least 8 characters." },
          { status: 400 }
        );
      }

      const homeowner = await createHomeownerInDb({
        fullName,
        email,
        phone,
        passwordHash: hashPassword(password),
        emailVerified: true,
      });

      const token = createHomeownerToken(homeowner);
      const response = NextResponse.json(
        { authenticated: true, homeowner, token },
        { status: 201 }
      );
      response.cookies.set(createHomeownerCookieConfig(homeowner));
      return response;
    }

    if (!email || !password) {
      return NextResponse.json(
        { error: "Enter your email and password." },
        { status: 400 }
      );
    }

    const homeowner = await verifyHomeownerLoginInDb(email, password);
    if (!homeowner) {
      return NextResponse.json(
        { error: "Invalid homeowner email or password." },
        { status: 401 }
      );
    }

    const token = createHomeownerToken(homeowner);
    const response = NextResponse.json({
      authenticated: true,
      homeowner,
      token,
    });
    response.cookies.set(createHomeownerCookieConfig(homeowner));
    return response;
  } catch (err) {
    if (err instanceof DuplicateHomeownerEmailError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("POST /api/auth/homeowner error:", err);
    return NextResponse.json(
      { error: "Failed to authenticate homeowner." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false, homeowner: null });
  response.cookies.delete(HOMEOWNER_COOKIE_NAME);
  return response;
}
