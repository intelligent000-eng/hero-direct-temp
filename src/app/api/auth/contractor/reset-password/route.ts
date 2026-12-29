import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import {
  createEmailVerificationCodeInDb,
  isVerifiedContractorEmailInDb,
  updateContractorPasswordByEmailInDb,
  verifyEmailCodeInDb,
} from "@/lib/db";
import { notifyPasswordResetCode } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action?: "send_code" | "confirm_reset";
      email?: string;
      code?: string;
      newPassword?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid dispatch email address." },
        { status: 400 }
      );
    }

    if (body.action === "send_code") {
      const exists = await isVerifiedContractorEmailInDb(email);
      if (!exists) {
        return NextResponse.json(
          { error: "No verified Hero account found for that dispatch email." },
          { status: 404 }
        );
      }

      const created = await createEmailVerificationCodeInDb(email, "pro_reset");
      if (!created.ok) {
        return NextResponse.json({ error: created.error }, { status: 429 });
      }

      const log = await notifyPasswordResetCode({
        email,
        code: created.code,
        role: "contractor",
      });

      if (log.status === "failed") {
        return NextResponse.json(
          {
            error:
              "Unable to send reset email right now. Please try again shortly.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        email,
        expiresInMinutes: 15,
      });
    }

    if (body.action === "confirm_reset") {
      const code = (body.code ?? "").trim();
      const newPassword = body.newPassword ?? "";

      if (!/^\d{6}$/.test(code)) {
        return NextResponse.json(
          { error: "Enter the 6-digit numeric reset code sent to your email." },
          { status: 400 }
        );
      }
      if (newPassword.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters long." },
          { status: 400 }
        );
      }

      const verified = await verifyEmailCodeInDb(email, code, "pro_reset");
      if (!verified.ok) {
        return NextResponse.json({ error: verified.error }, { status: 400 });
      }

      const updated = await updateContractorPasswordByEmailInDb(
        email,
        hashPassword(newPassword)
      );
      if (!updated) {
        return NextResponse.json(
          { error: "No verified Hero account found for that dispatch email." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        ok: true,
        message: "Password updated. You can now sign in with your new password.",
      });
    }

    return NextResponse.json(
      { error: "Action must be 'send_code' or 'confirm_reset'." },
      { status: 400 }
    );
  } catch (err) {
    console.error("POST /api/auth/contractor/reset-password error:", err);
    return NextResponse.json(
      { error: "Failed to reset Hero password." },
      { status: 500 }
    );
  }
}
