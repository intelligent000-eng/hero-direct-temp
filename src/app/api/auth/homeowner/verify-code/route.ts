import { NextRequest, NextResponse } from "next/server";
import { createEmailVerificationToken } from "@/lib/auth";
import { findHomeownerByEmailInDb, verifyEmailCodeInDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    if (!process.env.AUTH_SECRET?.trim()) {
      return NextResponse.json(
        { error: "Authentication secret is not configured." },
        { status: 503 }
      );
    }

    const body = (await request.json()) as {
      email?: string;
      code?: string;
    };
    const email = (body.email ?? "").trim().toLowerCase();
    const code = (body.code ?? "").trim();

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Enter your email and the 6-digit numeric verification code." },
        { status: 400 }
      );
    }

    const existing = await findHomeownerByEmailInDb(email);
    if (existing) {
      return NextResponse.json(
        {
          error:
            "A homeowner account with this email already exists. Sign in instead.",
        },
        { status: 409 }
      );
    }

    const result = await verifyEmailCodeInDb(email, code, "homeowner_signup");
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const verificationToken = createEmailVerificationToken(
      email,
      "homeowner_email_verified"
    );
    return NextResponse.json({
      verified: true,
      email,
      verificationToken,
    });
  } catch (err) {
    console.error("POST /api/auth/homeowner/verify-code error:", err);
    return NextResponse.json(
      { error: "Failed to verify email code." },
      { status: 500 }
    );
  }
}
