import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminCookieConfig,
  getAdminSession,
  verifyAdminPasscode,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    configured: Boolean(
      process.env.ADMIN_PASSCODE?.trim() && process.env.AUTH_SECRET?.trim()
    ),
  });
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.ADMIN_PASSCODE?.trim() || !process.env.AUTH_SECRET?.trim()) {
      return NextResponse.json(
        { error: "Admin authentication environment variables are not configured." },
        { status: 503 }
      );
    }

    const body = (await request.json()) as { passcode?: string };
    const passcode = body.passcode ?? "";
    if (!verifyAdminPasscode(passcode)) {
      return NextResponse.json(
        { error: "Invalid admin passcode." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(createAdminCookieConfig());
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(ADMIN_COOKIE_NAME);
  return response;
}
