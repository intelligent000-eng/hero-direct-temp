import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteApplicationFromDb,
  DuplicateContractorEmailError,
  reviewApplicationInDb,
} from "@/lib/db";
import { notifyApplicationReviewed } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as { decision?: string };
    if (body.decision !== "approve" && body.decision !== "reject") {
      return NextResponse.json(
        { error: "Decision must be 'approve' or 'reject'." },
        { status: 400 }
      );
    }

    const result = await reviewApplicationInDb(id, body.decision);
    if (!result) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const notifications = await notifyApplicationReviewed({
      application: result.application,
      decision: body.decision,
      accessCode: result.accessCode,
    });

    return NextResponse.json({
      ...result,
      notificationsCount: notifications.length,
    });
  } catch (err) {
    if (err instanceof DuplicateContractorEmailError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("PATCH /api/admin/applications/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to review contractor application." },
      { status: 500 }
    );
  }
}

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
    const deleted = await deleteApplicationFromDb(id);
    if (!deleted) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/applications/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete contractor application." },
      { status: 500 }
    );
  }
}
