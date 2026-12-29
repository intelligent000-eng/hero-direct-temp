import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  adjustContractorCreditsInDb,
  createVerifiedContractorInDb,
  DuplicateContractorEmailError,
} from "@/lib/db";
import { notifyContractorOnboarded } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      businessName?: string;
      city?: string;
      credentialBadge?: string;
      serviceSlugs?: string[];
      regions?: string[];
      dispatchEmail?: string;
      dispatchPhone?: string;
    };

    const businessName = (body.businessName ?? "").trim();
    const dispatchEmail = (body.dispatchEmail ?? "").trim();
    if (!businessName || !dispatchEmail) {
      return NextResponse.json(
        { error: "Business name and dispatch email are required." },
        { status: 400 }
      );
    }

    const contractor = await createVerifiedContractorInDb({
      businessName,
      city: (body.city ?? "Toronto").trim(),
      credentialBadge:
        (body.credentialBadge ?? "").trim() || "Verified Ontario Trade · WSIB Clear",
      serviceSlugs:
        Array.isArray(body.serviceSlugs) && body.serviceSlugs.length > 0
          ? body.serviceSlugs
          : ["hvac"],
      regions:
        Array.isArray(body.regions) && body.regions.length > 0
          ? body.regions
          : ["Toronto"],
      dispatchEmail,
      dispatchPhone: (body.dispatchPhone ?? "").trim(),
    });

    const notifications = await notifyContractorOnboarded(contractor);

    return NextResponse.json(
      { contractor, notificationsCount: notifications.length },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DuplicateContractorEmailError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("POST /api/admin/contractors error:", err);
    return NextResponse.json(
      { error: "Failed to create verified contractor." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      contractorId?: string;
      delta?: number;
    };
    const contractorId = (body.contractorId ?? "").trim();
    const rawDelta = Number(body.delta ?? 0);
    const delta = Number.isFinite(rawDelta) ? Math.trunc(rawDelta) : 0;
    if (!contractorId || delta === 0) {
      return NextResponse.json(
        { error: "Valid contractorId and non-zero integer delta required." },
        { status: 400 }
      );
    }
    const leadCredits = await adjustContractorCreditsInDb(contractorId, delta);
    if (leadCredits === null) {
      return NextResponse.json(
        { error: "Contractor not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ contractorId, leadCredits });
  } catch (err) {
    console.error("PATCH /api/admin/contractors error:", err);
    return NextResponse.json(
      { error: "Failed to update contractor credits." },
      { status: 500 }
    );
  }
}
