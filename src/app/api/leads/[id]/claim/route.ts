import { NextRequest, NextResponse } from "next/server";
import { getContractorSession } from "@/lib/auth";
import {
  claimLeadSlotInDb,
  getActiveVerifiedContractorInDb,
  getLeadContactById,
} from "@/lib/db";
import { notifySlotClaimed } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getContractorSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in as a verified contractor on /hero-account to claim lead slots." },
      { status: 401 }
    );
  }

  try {
    const activeContractor = await getActiveVerifiedContractorInDb(
      session.contractorId
    );
    if (!activeContractor) {
      return NextResponse.json(
        { error: "Verified contractor account is inactive or no longer approved." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const result = await claimLeadSlotInDb(id, activeContractor.id);

    if (result.status === "not_found") {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    if (result.status === "already_claimed") {
      return NextResponse.json(
        { error: "Your account has already claimed a slot on this lead.", lead: result.lead },
        { status: 409 }
      );
    }
    if (result.status === "cap_reached") {
      return NextResponse.json(
        { error: "This lead has already reached its 3-hero cap.", lead: result.lead },
        { status: 409 }
      );
    }
    if (result.status === "insufficient_credits") {
      return NextResponse.json(
        {
          error:
            "Insufficient Lead Credits (0 remaining). Top up via Credit Card, Debit Card, Interac e-Transfer, or Payoneer to claim this lead.",
          code: "INSUFFICIENT_CREDITS",
          leadCredits: result.leadCredits,
          lead: result.lead,
        },
        { status: 402 }
      );
    }

    const contact = await getLeadContactById(id);
    if (contact) {
      await notifySlotClaimed({
        leadId: id,
        claimedProName: result.claimedPro.businessName,
        homeownerName: contact.homeownerName,
        homeownerPhone: contact.homeownerPhone,
        homeownerEmail: contact.homeownerEmail,
        contactMethod: contact.contactMethod,
        cityName: contact.cityName,
        postalCode: contact.postalCode,
        serviceName: contact.serviceName,
        claimedCount: result.lead.claimedCount,
        maxCap: result.lead.maxCap,
      });
    }

    return NextResponse.json({
      lead: result.lead,
      claimedPro: result.claimedPro,
      remainingCredits: result.remainingCredits,
    });
  } catch (err) {
    console.error("POST /api/leads/[id]/claim error:", err);
    return NextResponse.json(
      { error: "Failed to claim lead slot." },
      { status: 500 }
    );
  }
}
