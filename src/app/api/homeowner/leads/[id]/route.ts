import { NextRequest, NextResponse } from "next/server";
import { getHomeownerSession } from "@/lib/auth";
import { closeLeadByHomeownerInDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getHomeownerSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Homeowner sign-in required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const closed = await closeLeadByHomeownerInDb(
      id,
      session.homeownerId,
      session.email
    );
    if (!closed) {
      return NextResponse.json(
        { error: "Quote request not found on your account." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/homeowner/leads/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to close quote request." },
      { status: 500 }
    );
  }
}
