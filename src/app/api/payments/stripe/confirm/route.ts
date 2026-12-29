import { NextRequest, NextResponse } from "next/server";
import { getContractorSession } from "@/lib/auth";
import {
  getActiveVerifiedContractorInDb,
  InactiveContractorError,
  markPaymentOrderPaidInDb,
  PaymentVerificationError,
} from "@/lib/db";
import { notifyPaymentReviewed } from "@/lib/notifications";
import { getStripeClient } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await getContractorSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Contractor sign-in required." },
      { status: 401 }
    );
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeSecret) {
    return NextResponse.json(
      { error: "Stripe is not configured." },
      { status: 503 }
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

    const body = (await request.json()) as { sessionId?: string };
    const sessionId = (body.sessionId ?? "").trim();
    if (!sessionId) {
      return NextResponse.json(
        { error: "Stripe session ID is required." },
        { status: 400 }
      );
    }

    const stripe = getStripeClient(stripeSecret);
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);
    if (
      checkoutSession.mode !== "payment" ||
      checkoutSession.payment_status !== "paid" ||
      checkoutSession.metadata?.contractorId !== session.contractorId
    ) {
      return NextResponse.json(
        { error: "Payment session is not paid for this contractor." },
        { status: 400 }
      );
    }

    if (checkoutSession.currency?.trim().toLowerCase() !== "cad") {
      return NextResponse.json(
        { error: "Invalid payment currency for Hero.direct CAD order." },
        { status: 400 }
      );
    }

    if (
      typeof checkoutSession.amount_total !== "number" ||
      checkoutSession.amount_total <= 0
    ) {
      return NextResponse.json(
        { error: "Stripe checkout session amount is missing or invalid." },
        { status: 400 }
      );
    }

    const paymentIntentId =
      typeof checkoutSession.payment_intent === "string"
        ? checkoutSession.payment_intent
        : checkoutSession.payment_intent?.id ?? null;

    const result = await markPaymentOrderPaidInDb({
      orderId: checkoutSession.metadata?.orderId || checkoutSession.client_reference_id || undefined,
      stripeSessionId: checkoutSession.id,
      stripePaymentIntentId: paymentIntentId,
      expectedContractorId: session.contractorId,
      expectedPaymentMethod: checkoutSession.metadata?.paymentMethod ?? null,
      requireCardMethod: true,
      expectedAmountCadCents: checkoutSession.amount_total,
      expectedCurrency: checkoutSession.currency,
    });

    if (!result) {
      return NextResponse.json(
        { error: "Matching payment order not found." },
        { status: 404 }
      );
    }

    if (!result.alreadyPaid) {
      try {
        await notifyPaymentReviewed({
          order: result.order,
          decision: "approve",
          newCredits: result.newCredits,
        });
      } catch (notifyErr) {
        console.error(
          "Payment confirmation email failed (non-fatal):",
          notifyErr
        );
      }
    }

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof PaymentVerificationError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode }
      );
    }
    if (err instanceof InactiveContractorError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    console.error("POST /api/payments/stripe/confirm error:", err);
    return NextResponse.json(
      { error: "Failed to verify Stripe session." },
      { status: 500 }
    );
  }
}
