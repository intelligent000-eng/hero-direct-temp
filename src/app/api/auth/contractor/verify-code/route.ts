import { NextRequest, NextResponse } from "next/server";
import { createEmailVerificationToken } from "@/lib/auth";
import {
  DuplicateContractorEmailError,
  findContractorEmailConflictInDb,
  verifyEmailCodeInDb,
} from "@/lib/db";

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

    const conflict = await findContractorEmailConflictInDb(email);
    if (conflict) {
      return NextResponse.json(
        { error: new DuplicateContractorEmailError(conflict).message },
        { status: 409 }
      );
    }

    const result = await verifyEmailCodeInDb(email, code, "pro_signup");
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const verificationToken = createEmailVerificationToken(email);
    return NextResponse.json({
      verified: true,
      email,
      verificationToken,
    });
  } catch (err) {
    console.error("POST /api/auth/contractor/verify-code error:", err);
    return NextResponse.json(
      { error: "Failed to verify email code." },
      { status: 500 }
    );
  }
}
