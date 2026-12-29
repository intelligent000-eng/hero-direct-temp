import { NextRequest, NextResponse } from "next/server";
import { getContractorSession } from "@/lib/auth";
import { getContractorBillingFromDb } from "@/lib/db";
import {
  CREDIT_PACKS,
  PAYMENT_METHODS,
  getPaymentProviderStatus,
} from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getContractorSession(request);
    const billing = session
      ? await getContractorBillingFromDb(session.contractorId)
      : null;

    return NextResponse.json({
      packs: CREDIT_PACKS,
      methods: PAYMENT_METHODS,
      providers: getPaymentProviderStatus(),
      billing,
    });
  } catch (err) {
    console.error("GET /api/payments error:", err);
    return NextResponse.json(
      { error: "Failed to load billing details." },
      { status: 500 }
    );
  }
}
