import { NextRequest, NextResponse } from "next/server";
import { getContractorSession } from "@/lib/auth";
import {
  RefundValidationError,
  requestPaymentOrderRefundInDb,
} from "@/lib/db";
import { notifyPaymentRefunded } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getContractorSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Hero sign-in required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      reason?: string;
      amountCadCents?: number;
      creditsToReturn?: number;
    };
    const reason = (body.reason ?? "").trim() || "Requested by Hero in Hero Portal";

    const updated = await requestPaymentOrderRefundInDb(
      id,
      session.contractorId,
      {
        reason,
        amountCadCents:
          typeof body.amountCadCents === "number"
            ? body.amountCadCents
            : undefined,
        creditsToReturn:
          typeof body.creditsToReturn === "number"
            ? body.creditsToReturn
            : undefined,
      }
    );
    if (!updated) {
      return NextResponse.json(
        {
          error:
            "Only paid or partially refunded orders on your account with remaining balance can request a refund.",
        },
        { status: 404 }
      );
    }

    try {
      await notifyPaymentRefunded({
        order: updated,
        decision: "refund_requested",
        refundAmountCadCents: updated.requestedRefundCadCents,
        deductedCredits: updated.requestedRefundCredits,
        reason,
      });
    } catch (notifyErr) {
      console.error(
        "Hero refund request notification failed (non-fatal):",
        notifyErr
      );
    }

    return NextResponse.json({ order: updated });
  } catch (err) {
    if (err instanceof RefundValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    console.error("POST /api/payments/[id]/refund error:", err);
    return NextResponse.json(
      { error: "Failed to submit refund request." },
      { status: 500 }
    );
  }
}
