import { NextRequest, NextResponse } from "next/server";
import {
  createEmailVerificationCodeInDb,
  DuplicateContractorEmailError,
  findContractorEmailConflictInDb,
} from "@/lib/db";
import { notifyProEmailVerificationCode } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      businessName?: string;
    };
    const email = (body.email ?? "").trim().toLowerCase();
    const businessName = (body.businessName ?? "").trim();

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid business email address." },
        { status: 400 }
      );
    }

    const conflict = await findContractorEmailConflictInDb(email);
    if (conflict) {
      return NextResponse.json(
        { error: new DuplicateContractorEmailError(conflict).message },
        { status: 409 }
      );
    }

    const created = await createEmailVerificationCodeInDb(email, "pro_signup");
    if (!created.ok) {
      return NextResponse.json({ error: created.error }, { status: 429 });
    }

    const log = await notifyProEmailVerificationCode({
      email,
      code: created.code,
      businessName,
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
    console.error("POST /api/auth/contractor/send-code error:", err);
    return NextResponse.json(
      { error: "Failed to send verification code." },
      { status: 500 }
    );
  }
}
