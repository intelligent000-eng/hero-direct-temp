import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteLeadFromDb,
  getLeadContactById,
  listLeadsFromDb,
  matchContractorsFromDb,
  updateLeadInDb,
} from "@/lib/db";
import { dispatchNotification } from "@/lib/notifications";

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
    const body = (await request.json()) as {
      action?: "lock" | "reopen" | "resend";
      qualityScore?: number;
    };

    if (body.action === "resend") {
      const contact = await getLeadContactById(id);
      const lead = (await listLeadsFromDb()).find((l) => l.id === id);
      if (!contact || !lead) {
        return NextResponse.json({ error: "Lead not found." }, { status: 404 });
      }
      const pros = await matchContractorsFromDb(contact.serviceSlug, contact.region, 3);
      for (const pro of pros) {
        await dispatchNotification({
          leadId: id,
          recipientType: "contractor",
          recipientName: pro.businessName,
          recipientContact: `dispatch@${pro.id.replace(/^pro-/, "")}.ca`,
          channel: "Email",
          subject: `[Reminder] Open GTA Lead ${id}: ${contact.serviceName} in ${contact.cityName}`,
          body: `Admin re-dispatched lead ${id} (${contact.subTask} in ${contact.cityName} ${contact.postalCode}). ${lead.claimedCount}/${lead.maxCap} slots claimed.`,
        });
      }
      return NextResponse.json({ lead, resentCount: pros.length });
    }

    const updated = await updateLeadInDb(id, {
      action: body.action === "lock" || body.action === "reopen" ? body.action : undefined,
      qualityScore: body.qualityScore,
    });

    if (!updated) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({ lead: updated });
  } catch (err) {
    console.error("PATCH /api/admin/leads/[id] error:", err);
    return NextResponse.json({ error: "Failed to update lead." }, { status: 500 });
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
    const deleted = await deleteLeadFromDb(id);
    if (!deleted) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/leads/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete lead." }, { status: 500 });
  }
}
