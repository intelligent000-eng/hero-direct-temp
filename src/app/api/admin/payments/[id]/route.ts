import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  acquireAdminRefundLockInDb,
  declinePaymentOrderRefundInDb,
  getActiveVerifiedContractorInDb,
  getPaymentOrderByIdFromDb,
  InactiveContractorError,
  markPaymentOrderPaidInDb,
  markPaymentOrderRefundedInDb,
  PaymentVerificationError,
  RefundValidationError,
  rejectPaymentOrderInDb,
  releaseAdminRefundLockInDb,
} from "@/lib/db";
import {
  notifyPaymentRefunded,
  notifyPaymentReviewed,
} from "@/lib/notifications";
import { getStripeClient } from "@/lib/stripe";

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
      decision?: string;
      reason?: string;
      amountCadCents?: number;
      creditsToDeduct?: number;
      allowCreditShortfall?: boolean;
    };

    if (
      body.decision !== "approve" &&
      body.decision !== "reject" &&
      body.decision !== "refund" &&
      body.decision !== "decline_refund"
    ) {
      return NextResponse.json(
        {
          error:
            "Decision must be 'approve', 'reject', 'refund', or 'decline_refund'.",
        },
        { status: 400 }
      );
    }

    if (body.decision === "refund") {
      const order = await getPaymentOrderByIdFromDb({ orderId: id });
      if (!order) {
        return NextResponse.json(
          { error: "Payment order not found." },
          { status: 404 }
        );
      }
      const remainingCents = Math.max(
        0,
        order.amountCadCents - order.refundedAmountCadCents
      );
      if (order.status === "refunded" || remainingCents === 0) {
        return NextResponse.json({ order, alreadyRefunded: true });
      }
      if (
        order.status !== "paid" &&
        order.status !== "refund_requested" &&
        order.status !== "partially_refunded"
      ) {
        return NextResponse.json(
          { error: "Only paid, partially refunded, or refund-requested orders can be refunded." },
          { status: 400 }
        );
      }

      const defaultCents =
        order.status === "refund_requested" && order.requestedRefundCadCents > 0
          ? Math.min(remainingCents, order.requestedRefundCadCents)
          : remainingCents;
      const refundCents =
        typeof body.amountCadCents === "number" &&
        Number.isFinite(body.amountCadCents)
          ? Math.round(body.amountCadCents)
          : defaultCents;

      if (refundCents < 100 || refundCents > remainingCents) {
        return NextResponse.json(
          {
            error: `Refund amount must be between $1.00 CAD and $${(
              remainingCents / 100
            ).toFixed(2)} CAD.`,
          },
          { status: 400 }
        );
      }

      const remainingCredits = Math.max(0, order.credits - order.refundedCredits);
      const defaultCredits =
        order.status === "refund_requested" && order.requestedRefundCadCents > 0
          ? Math.min(remainingCredits, order.requestedRefundCredits)
          : refundCents >= remainingCents
          ? remainingCredits
          : Math.min(
              remainingCredits,
              Math.max(
                0,
                Math.round((refundCents / Math.max(1, order.amountCadCents)) * order.credits)
              )
            );
      const creditsToDeduct =
        typeof body.creditsToDeduct === "number" &&
        Number.isFinite(body.creditsToDeduct)
          ? Math.min(remainingCredits, Math.max(0, Math.round(body.creditsToDeduct)))
          : defaultCredits;

      // Verify contractor holds enough unused credits before issuing real card refund
      const contractor = await getActiveVerifiedContractorInDb(order.contractorId);
      if (
        contractor &&
        !body.allowCreditShortfall &&
        creditsToDeduct > contractor.leadCredits
      ) {
        return NextResponse.json(
          {
            error: `${order.contractorName} only has ${contractor.leadCredits} unused credits remaining (this refund deducts ${creditsToDeduct}). Deduct fewer credits or check credit shortfall override.`,
          },
          { status: 409 }
        );
      }

      let stripeRefundId: string | undefined;
      let stripePaymentIntentId: string | undefined;
      const isCardOrder =
        order.paymentMethod === "credit_card" ||
        order.paymentMethod === "debit_card";

      const refundLockToken = await acquireAdminRefundLockInDb(id);
      if (!refundLockToken) {
        return NextResponse.json(
          {
            error:
              "Another refund is currently in progress for this order. Please wait a moment and refresh.",
          },
          { status: 409 }
        );
      }

      try {
        if (isCardOrder && order.stripeSessionId) {
          const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
          if (!stripeSecret) {
            return NextResponse.json(
              {
                error:
                  "STRIPE_SECRET_KEY is not configured; refund directly in Stripe Dashboard.",
              },
              { status: 503 }
            );
          }

          const stripe = getStripeClient(stripeSecret);
          try {
            const checkoutSession = await stripe.checkout.sessions.retrieve(
              order.stripeSessionId
            );
            const paymentIntentId =
              typeof checkoutSession.payment_intent === "string"
                ? checkoutSession.payment_intent
                : checkoutSession.payment_intent?.id;

            if (!paymentIntentId) {
              return NextResponse.json(
                {
                  error:
                    "Stripe PaymentIntent not found on Checkout Session. Refund manually in Stripe Dashboard.",
                },
                { status: 400 }
              );
            }
            stripePaymentIntentId = paymentIntentId;

            const refund = await stripe.refunds.create(
              {
                payment_intent: paymentIntentId,
                amount: refundCents,
                reason: "requested_by_customer",
                metadata: {
                  orderId: order.id,
                  contractorId: order.contractorId,
                  referenceCode: order.referenceCode,
                },
              },
              {
                idempotencyKey: `refund-${order.id}-${order.refundedAmountCadCents}-${refundCents}`,
              }
            );
            stripeRefundId = refund.id;
          } catch (stripeErr) {
            const msg =
              stripeErr instanceof Error
                ? stripeErr.message
                : "Stripe refund failed.";
            if (!msg.toLowerCase().includes("already been refunded")) {
              return NextResponse.json(
                {
                  error: `Stripe refund error: ${msg}. You can also refund this charge directly in Stripe Dashboard.`,
                },
                { status: 502 }
              );
            }
            return NextResponse.json(
              {
                error:
                  "Stripe reports this charge was already refunded. Wait for the webhook sync or reconcile via Stripe Dashboard.",
              },
              { status: 409 }
            );
          }
        }

        const refundReason =
          body.reason?.trim() || order.refundReason || "Refunded by Admin";
        const refunded = await markPaymentOrderRefundedInDb({
          orderId: id,
          stripePaymentIntentId,
          stripeRefundId,
          deltaCents: refundCents,
          deltaCredits: creditsToDeduct,
          source: "admin",
          allowCreditShortfall: Boolean(body.allowCreditShortfall),
          reason: refundReason,
        });
        if (!refunded) {
          return NextResponse.json(
            { error: "Unable to mark payment order refunded." },
            { status: 400 }
          );
        }
        if (!refunded.alreadyRefunded && refunded.refundedDeltaCents > 0) {
          try {
            await notifyPaymentRefunded({
              order: refunded.order,
              decision: "refunded",
              newCredits: refunded.newCredits,
              refundAmountCadCents: refunded.refundedDeltaCents,
              deductedCredits: refunded.deductedCredits,
              reason: refundReason,
            });
          } catch (notifyErr) {
            console.error(
              "Admin refund email notification failed (non-fatal):",
              notifyErr
            );
          }
        }
        return NextResponse.json(refunded);
      } finally {
        await releaseAdminRefundLockInDb(id, refundLockToken).catch((err) => {
          console.error("Failed to release admin refund lock:", err);
        });
      }
    }

    if (body.decision === "decline_refund") {
      const declined = await declinePaymentOrderRefundInDb(id, body.reason);
      if (!declined) {
        return NextResponse.json(
          { error: "Refund request not found for this order." },
          { status: 404 }
        );
      }
      try {
        await notifyPaymentRefunded({
          order: declined,
          decision: "refund_declined",
          reason: body.reason?.trim(),
        });
      } catch (notifyErr) {
        console.error(
          "Decline refund notification failed (non-fatal):",
          notifyErr
        );
      }
      return NextResponse.json({ order: declined });
    }

    if (body.decision === "approve") {
      const result = await markPaymentOrderPaidInDb({
        orderId: id,
        requireManualMethod: true,
      });
      if (!result) {
        return NextResponse.json(
          { error: "Payment order not found." },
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
            "Admin approve notification failed (non-fatal):",
            notifyErr
          );
        }
      }
      return NextResponse.json(result);
    }

    const rejected = await rejectPaymentOrderInDb(id, body.reason);
    if (!rejected) {
      return NextResponse.json(
        { error: "Pending payment order not found." },
        { status: 404 }
      );
    }
    try {
      await notifyPaymentReviewed({
        order: rejected,
        decision: "reject",
      });
    } catch (notifyErr) {
      console.error("Admin reject notification failed (non-fatal):", notifyErr);
    }

    return NextResponse.json({ order: rejected });
  } catch (err) {
    if (err instanceof RefundValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof PaymentVerificationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof InactiveContractorError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    console.error("PATCH /api/admin/payments/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to review payment order." },
      { status: 500 }
    );
  }
}
