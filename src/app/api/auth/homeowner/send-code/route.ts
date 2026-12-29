import { NextRequest, NextResponse } from "next/server";
import {
  createEmailVerificationCodeInDb,
  findHomeownerByEmailInDb,
} from "@/lib/db";
import { notifyHomeownerEmailVerificationCode } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      fullName?: string;
    };
    const email = (body.email ?? "").trim().toLowerCase();
    const fullName = (body.fullName ?? "").trim();

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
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

    const created = await createEmailVerificationCodeInDb(
      email,
      "homeowner_signup"
    );
    if (!created.ok) {
      return NextResponse.json({ error: created.error }, { status: 429 });
    }

    const log = await notifyHomeownerEmailVerificationCode({
      email,
      code: created.code,
      fullName,
    });

    if (log.status === "failed") {
      return NextResponse.json(
        {
          error:
            "Unable to deliver verification email via SMTP right now. Please double-check your email address and try again.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      email,
      expiresInMinutes: 15,
      provider: log.provider,
    });
  } catch (err) {
    console.error("POST /api/auth/homeowner/send-code error:", err);
    return NextResponse.json(
      { error: "Failed to send verification code." },
      { status: 500 }
    );
  }
}
