import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteNotificationFromDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const deleted = await deleteNotificationFromDb(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Notification record not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/notifications/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete notification record." },
      { status: 500 }
    );
  }
}
