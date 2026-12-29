import { NextRequest, NextResponse } from "next/server";
import { getContractorSession } from "@/lib/auth";
import { getContractorAccountDetailsFromDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getContractorSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Contractor sign-in required." },
      { status: 401 }
    );
  }

  try {
    const account = await getContractorAccountDetailsFromDb(
      session.contractorId
    );
    if (!account) {
      return NextResponse.json(
        { error: "Verified contractor account not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ account });
  } catch (err) {
    console.error("GET /api/pro/account error:", err);
    return NextResponse.json(
      { error: "Failed to load contractor account details." },
      { status: 500 }
    );
  }
}
