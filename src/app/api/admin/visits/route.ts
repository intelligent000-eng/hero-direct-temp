import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { clearSiteVisitsInDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin sign-in required." },
      { status: 401 }
    );
  }

  try {
    const deleted = await clearSiteVisitsInDb();
    return NextResponse.json({ ok: true, deleted });
  } catch (err) {
    console.error("DELETE /api/admin/visits error:", err);
    return NextResponse.json(
      { error: "Failed to reset visit counter." },
      { status: 500 }
    );
  }
}
