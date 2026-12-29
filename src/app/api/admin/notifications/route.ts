import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { clearNotificationsFromDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const chParam = searchParams.get("channel");
    const channel =
      chParam === "SMS" || chParam === "Email" ? chParam : undefined;
    const deletedCount = await clearNotificationsFromDb(channel);
    return NextResponse.json({ ok: true, deletedCount });
  } catch (err) {
    console.error("DELETE /api/admin/notifications error:", err);
    return NextResponse.json(
      { error: "Failed to clear notification outbox." },
      { status: 500 }
    );
  }
}
