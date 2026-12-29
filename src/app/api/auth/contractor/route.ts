import { NextRequest, NextResponse } from "next/server";
import {
  PRO_COOKIE_NAME,
  createContractorCookieConfig,
  createContractorToken,
  getContractorSession,
} from "@/lib/auth";
import { verifyContractorLoginInDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getContractorSession(request);
  return NextResponse.json({
    authenticated: Boolean(session),
    contractor: session
      ? {
          contractorId: session.contractorId,
          businessName: session.businessName,
        }
      : null,
  });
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
      identifier?: string;
      password?: string;
      accessCode?: string;
    };

    const identifier = (body.identifier ?? "").trim();
    const password = body.password ?? "";
    const accessCode = (body.accessCode ?? "").trim();
    if (!identifier || (!password && !accessCode)) {
      return NextResponse.json(
        {
          error:
            "Enter your dispatch email and password (or contractor Access Code).",
        },
        { status: 400 }
      );
    }

    const contractor = await verifyContractorLoginInDb(identifier, {
      password: password || undefined,
      accessCode: accessCode || undefined,
    });
    if (!contractor) {
      return NextResponse.json(
        { error: "Invalid contractor credentials or account not yet approved." },
        { status: 401 }
      );
    }

    const token = createContractorToken(contractor);
    const response = NextResponse.json({
      authenticated: true,
      contractor,
      token,
    });
    response.cookies.set(createContractorCookieConfig(contractor));
    return response;
  } catch (err) {
    console.error("POST /api/auth/contractor error:", err);
    return NextResponse.json(
      { error: "Failed to authenticate contractor." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false, contractor: null });
  response.cookies.delete(PRO_COOKIE_NAME);
  return response;
}
