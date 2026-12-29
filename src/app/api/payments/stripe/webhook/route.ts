import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  applyStripeDisputeEventInDb,
  getPaymentOrderByIdFromDb,
  hasProcessedStripeEventInDb,
  markPaymentOrderPaidInDb,
  markPaymentOrderRefundedInDb,
  PaymentVerificationError,
  reconcileStripeSessionOutcomeInDb,
  recordProcessedStripeEventInDb,
} from "@/lib/db";
import {
  notifyPaymentRefunded,
  notifyPaymentReviewed,
} from "@/lib/notifications";
import { getStripeClient } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function resolveOrderIdentifiers(
  stripe: Stripe,
  options: {
    paymentIntentId?: string;
    chargeId?: string;
    metadata?: Stripe.Metadata | null;
  }
): Promise<{
  orderId?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  expectedContractorId?: string;
}> {
  let orderId: string | undefined = options.metadata?.orderId || undefined;
  let expectedContractorId: string | undefined =
    options.metadata?.contractorId || undefined;
  let stripeSessionId: string | undefined;
  let paymentIntentId = options.paymentIntentId;

  if (!paymentIntentId && options.chargeId && typeof stripe.charges?.retrieve === "function") {
    try {
      const charge = await stripe.charges.retrieve(options.chargeId);
      paymentIntentId =
        typeof charge.payment_intent === "string"
          ? charge.payment_intent
          : charge.payment_intent?.id;
      orderId = orderId || charge.metadata?.orderId || undefined;
      expectedContractorId =
        expectedContractorId || charge.metadata?.contractorId || undefined;
    } catch {
      // Continue with remaining resolution paths
    }
  }

  if (!orderId && paymentIntentId) {
    const dbMatch = await getPaymentOrderByIdFromDb({
      stripePaymentIntentId: paymentIntentId,
    });
    if (dbMatch) {
      orderId = dbMatch.id;
      stripeSessionId = dbMatch.stripeSessionId ?? undefined;
      expectedContractorId = expectedContractorId || dbMatch.contractorId;
    }
  }

  if ((!orderId || !stripeSessionId) && paymentIntentId && typeof stripe.checkout?.sessions?.list === "function") {
    const sessions = await stripe.checkout.sessions.list({
      payment_intent: paymentIntentId,
      limit: 1,
    });
    const matchedSession = sessions.data[0];
    if (matchedSession) {
      stripeSessionId = stripeSessionId || matchedSession.id;
      orderId =
        orderId ||
        matchedSession.metadata?.orderId ||
        matchedSession.client_reference_id ||
        undefined;
      expectedContractorId =
        expectedContractorId || matchedSession.metadata?.contractorId || undefined;
    }
  }

  if (!orderId && paymentIntentId && typeof stripe.paymentIntents?.retrieve === "function") {
    try {
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      orderId = orderId || pi.metadata?.orderId || undefined;
      expectedContractorId =
        expectedContractorId || pi.metadata?.contractorId || undefined;
    } catch {
      // Continue with DB match if already found
    }
  }

  return {
    orderId,
    stripeSessionId,
    stripePaymentIntentId: paymentIntentId,
    expectedContractorId,
  };
}

function sendNonFatalNotification(fn: () => Promise<unknown>, label: string): Promise<void> {
  return fn()
    .then(() => undefined)
    .catch((err) => {
      console.error(`${label} notification failed (non-fatal):`, err);
    });
}

export async function POST(request: NextRequest) {
  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripeSecret || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook secrets are not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  const stripe = getStripeClient(stripeSecret);

  try {
    const rawBody = await request.text();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (sigErr) {
    console.error("Stripe webhook signature verification failed:", sigErr);
    return NextResponse.json(
      { error: "Webhook signature verification failed." },
      { status: 400 }
    );
  }

  try {
    if (await hasProcessedStripeEventInDb(event.id)) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;
      if (checkoutSession.mode !== "payment") {
        throw new PaymentVerificationError(
          `Unsupported Checkout Session mode: ${checkoutSession.mode}.`,
          400
        );
      }

      const orderId =
        checkoutSession.metadata?.orderId ||
        checkoutSession.client_reference_id ||
        undefined;
      const paymentIntentId =
        typeof checkoutSession.payment_intent === "string"
          ? checkoutSession.payment_intent
          : checkoutSession.payment_intent?.id ?? null;

      if (checkoutSession.payment_status === "paid") {
        const result = await markPaymentOrderPaidInDb({
          orderId,
          stripeSessionId: checkoutSession.id,
          stripePaymentIntentId: paymentIntentId,
          expectedContractorId: checkoutSession.metadata?.contractorId ?? null,
          expectedPaymentMethod: checkoutSession.metadata?.paymentMethod ?? null,
          requireCardMethod: true,
          expectedAmountCadCents: checkoutSession.amount_total,
          expectedCurrency: checkoutSession.currency,
          stripeEvent: { eventId: event.id, eventType: event.type },
        });

        if (!result) {
          return NextResponse.json(
            {
              error:
                "Corresponding payment order could not be reconciled; retry requested.",
            },
            { status: 500 }
          );
        }

        if (result.duplicateEvent) {
          return NextResponse.json({ received: true, duplicate: true });
        }

        if (!result.alreadyPaid) {
          await sendNonFatalNotification(
            () =>
              notifyPaymentReviewed({
                order: result.order,
                decision: "approve",
                newCredits: result.newCredits,
              }),
            "Stripe webhook payment confirmation"
          );
        }
        return NextResponse.json({ received: true });
      }

      if (event.type === "checkout.session.async_payment_succeeded") {
        return NextResponse.json(
          {
            error:
              "Async payment succeeded event missing paid payment_status; retry requested.",
          },
          { status: 500 }
        );
      }

      const outcome = await reconcileStripeSessionOutcomeInDb({
        eventId: event.id,
        eventType: event.type,
        orderId,
        stripeSessionId: checkoutSession.id,
        expectedContractorId: checkoutSession.metadata?.contractorId ?? null,
        expectedPaymentMethod: checkoutSession.metadata?.paymentMethod ?? null,
        action: "noop_if_exists",
      });
      if (!outcome.reconciled) {
        return NextResponse.json(
          {
            error:
              "Corresponding checkout payment order could not be reconciled; retry requested.",
          },
          { status: 500 }
        );
      }
      return NextResponse.json({
        received: true,
        duplicate: outcome.duplicate || undefined,
      });
    }

    if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;
      const orderId =
        checkoutSession.metadata?.orderId ||
        checkoutSession.client_reference_id ||
        undefined;
      const outcome = await reconcileStripeSessionOutcomeInDb({
        eventId: event.id,
        eventType: event.type,
        orderId,
        stripeSessionId: checkoutSession.id,
        expectedContractorId: checkoutSession.metadata?.contractorId ?? null,
        expectedPaymentMethod: checkoutSession.metadata?.paymentMethod ?? null,
        action: "cancel_pending",
        reason:
          event.type === "checkout.session.expired"
            ? "Stripe Checkout session expired"
            : "Stripe async payment failed",
      });
      if (!outcome.reconciled) {
        return NextResponse.json(
          {
            error:
              "Corresponding checkout payment order could not be reconciled; retry requested.",
          },
          { status: 500 }
        );
      }
      return NextResponse.json({
        received: true,
        duplicate: outcome.duplicate || undefined,
      });
    }

    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId =
        typeof charge.payment_intent === "string"
          ? charge.payment_intent
          : charge.payment_intent?.id;

      const resolved = await resolveOrderIdentifiers(stripe, {
        paymentIntentId,
        chargeId: charge.id,
        metadata: charge.metadata,
      });

      const existingOrder = await getPaymentOrderByIdFromDb({
        orderId: resolved.orderId,
        stripeSessionId: resolved.stripeSessionId,
        stripePaymentIntentId: resolved.stripePaymentIntentId,
      });

      if (!existingOrder) {
        return NextResponse.json(
          {
            error:
              "Corresponding refunded payment order could not be reconciled; retry requested.",
          },
          { status: 500 }
        );
      }

      let refundList = charge.refunds?.data ?? [];
      if (refundList.length === 0 && typeof stripe.refunds?.list === "function") {
        try {
          const listed = await stripe.refunds.list({
            charge: charge.id,
            limit: 10,
          });
          refundList = listed.data;
        } catch {
          // Fall back cleanly to cumulative charge.amount_refunded below
        }
      }

      if (refundList.length > 0) {
        const chronological = [...refundList].reverse();
        for (const rf of chronological) {
          const reason =
            rf.reason || rf.metadata?.reason || "Refunded in Stripe";
          const refunded = await markPaymentOrderRefundedInDb({
            orderId: existingOrder.id,
            stripeSessionId: resolved.stripeSessionId,
            stripePaymentIntentId: resolved.stripePaymentIntentId,
            expectedContractorId: resolved.expectedContractorId ?? null,
            stripeRefundId: rf.id,
            deltaCents: rf.amount,
            source: "webhook",
            allowCreditShortfall: true,
            reason,
          });
          if (!refunded) {
            return NextResponse.json(
              { error: "Refund reconciliation failed; retry requested." },
              { status: 500 }
            );
          }
          if (!refunded.alreadyRefunded && refunded.refundedDeltaCents > 0) {
            await sendNonFatalNotification(
              () =>
                notifyPaymentRefunded({
                  order: refunded.order,
                  decision: "refunded",
                  newCredits: refunded.newCredits,
                  refundAmountCadCents: refunded.refundedDeltaCents,
                  deductedCredits: refunded.deductedCredits,
                  reason,
                }),
              "Stripe refund webhook"
            );
          }
        }
      } else {
        const reason = "Refunded in Stripe";
        const refunded = await markPaymentOrderRefundedInDb({
          orderId: existingOrder.id,
          stripeSessionId: resolved.stripeSessionId,
          stripePaymentIntentId: resolved.stripePaymentIntentId,
          expectedContractorId: resolved.expectedContractorId ?? null,
          cumulativeRefundedCents: Number(charge.amount_refunded ?? 0),
          source: "webhook",
          allowCreditShortfall: true,
          reason,
        });
        if (!refunded) {
          return NextResponse.json(
            { error: "Refund reconciliation failed; retry requested." },
            { status: 500 }
          );
        }
        if (!refunded.alreadyRefunded && refunded.refundedDeltaCents > 0) {
          await sendNonFatalNotification(
            () =>
              notifyPaymentRefunded({
                order: refunded.order,
                decision: "refunded",
                newCredits: refunded.newCredits,
                refundAmountCadCents: refunded.refundedDeltaCents,
                deductedCredits: refunded.deductedCredits,
                reason,
              }),
            "Stripe refund webhook"
          );
        }
      }

      await recordProcessedStripeEventInDb(event.id, event.type);
      return NextResponse.json({ received: true });
    }

    if (
      event.type === "charge.dispute.created" ||
      event.type === "charge.dispute.updated" ||
      event.type === "charge.dispute.funds_withdrawn" ||
      event.type === "charge.dispute.funds_reinstated" ||
      event.type === "charge.dispute.closed"
    ) {
      const dispute = event.data.object as Stripe.Dispute;
      const paymentIntentId =
        typeof dispute.payment_intent === "string"
          ? dispute.payment_intent
          : dispute.payment_intent?.id;
      const chargeId =
        typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;

      const resolved = await resolveOrderIdentifiers(stripe, {
        paymentIntentId,
        chargeId,
        metadata: dispute.metadata,
      });

      const actionMap: Record<
        string,
        "created" | "updated" | "funds_withdrawn" | "funds_reinstated" | "closed"
      > = {
        "charge.dispute.created": "created",
        "charge.dispute.updated": "updated",
        "charge.dispute.funds_withdrawn": "funds_withdrawn",
        "charge.dispute.funds_reinstated": "funds_reinstated",
        "charge.dispute.closed": "closed",
      };
      const action = actionMap[event.type];
      const reason = `Stripe dispute ${dispute.status} (${dispute.reason})`;

      const disputed = await applyStripeDisputeEventInDb({
        orderId: resolved.orderId,
        stripeSessionId: resolved.stripeSessionId,
        stripePaymentIntentId: resolved.stripePaymentIntentId,
        stripeDisputeId: dispute.id,
        chargeId,
        disputeStatus: dispute.status,
        amountCadCents: dispute.amount,
        reason,
        action,
        eventCreatedAt: typeof event.created === "number" ? event.created : undefined,
        stripeEvent: { eventId: event.id, eventType: event.type },
      });

      if (!disputed) {
        return NextResponse.json(
          {
            error:
              "Corresponding disputed payment order could not be reconciled; retry requested.",
          },
          { status: 500 }
        );
      }

      if (disputed.duplicateEvent) {
        return NextResponse.json({ received: true, duplicate: true });
      }

      if (disputed.creditsDelta < 0) {
        await sendNonFatalNotification(
          () =>
            notifyPaymentRefunded({
              order: disputed.order,
              decision: "refunded",
              newCredits: disputed.newCredits,
              refundAmountCadCents: dispute.amount,
              deductedCredits: Math.abs(disputed.creditsDelta),
              reason,
            }),
          "Stripe dispute webhook"
        );
      }

      return NextResponse.json({ received: true });
    }

    await recordProcessedStripeEventInDb(event.id, event.type);
    return NextResponse.json({ received: true });
  } catch (err) {
    if (err instanceof PaymentVerificationError) {
      await recordProcessedStripeEventInDb(event.id, event.type).catch((recErr) => {
        console.error("Failed to record rejected Stripe event:", recErr);
      });
      return NextResponse.json(
        { received: true, rejectedReason: err.message },
        { status: 200 }
      );
    }
    console.error("POST /api/payments/stripe/webhook processing error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed; retry requested." },
      { status: 500 }
    );
  }
}
