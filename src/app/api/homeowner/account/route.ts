import { NextRequest, NextResponse } from "next/server";
import { getHomeownerSession } from "@/lib/auth";
import { getHomeownerAccountDetailsFromDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getHomeownerSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Homeowner sign-in required." },
      { status: 401 }
    );
  }

  try {
    const account = await getHomeownerAccountDetailsFromDb(session.homeownerId);
    if (!account) {
      return NextResponse.json(
        { error: "Homeowner account not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ account });
  } catch (err) {
    console.error("GET /api/homeowner/account error:", err);
    return NextResponse.json(
      { error: "Failed to load homeowner account." },
      { status: 500 }
    );
  }
}
