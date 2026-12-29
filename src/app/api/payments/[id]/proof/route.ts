import { NextRequest, NextResponse } from "next/server";
import { getContractorSession } from "@/lib/auth";
import { submitManualPaymentProofInDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getContractorSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Verified contractor sign-in required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      payerReference?: string;
      notes?: string;
    };
    const payerReference = (body.payerReference ?? "").trim();
    if (!payerReference) {
      return NextResponse.json(
        { error: "Enter your transfer confirmation number or sender email." },
        { status: 400 }
      );
    }

    const updated = await submitManualPaymentProofInDb(
      id,
      session.contractorId,
      payerReference,
      body.notes
    );
    if (!updated) {
      return NextResponse.json(
        { error: "Pending payment order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("POST /api/payments/[id]/proof error:", err);
    return NextResponse.json(
      { error: "Failed to save payment confirmation reference." },
      { status: 500 }
    );
  }
}
