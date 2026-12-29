import { NextRequest, NextResponse } from "next/server";
import { getContractorSession } from "@/lib/auth";
import {
  attachStripeSessionToOrderInDb,
  cancelCheckoutOrderInDb,
  countRecentPendingOrdersInDb,
  createPaymentOrderInDb,
  getActiveVerifiedContractorInDb,
  InactiveContractorError,
} from "@/lib/db";
import { notifyPaymentSubmitted } from "@/lib/notifications";
import {
  type PaymentMethodId,
  getCreditPackById,
  getInteracDepositEmail,
  getPayoneerAccountEmail,
  resolveSafeReturnOrigin,
} from "@/lib/payments";
import { getStripeClient } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_METHODS = new Set<PaymentMethodId>([
  "credit_card",
  "debit_card",
  "interac",
  "payoneer",
]);

export async function POST(request: NextRequest) {
  const session = await getContractorSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in as a verified contractor before purchasing Lead Credits." },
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

    const recentPending = await countRecentPendingOrdersInDb(
      session.contractorId,
      15
    );
    if (recentPending >= 10) {
      return NextResponse.json(
        {
          error:
            "Too many pending checkout attempts. Complete or wait for existing orders before creating more.",
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as {
      packId?: string;
      paymentMethod?: string;
      payerReference?: string;
      notes?: string;
      returnBaseUrl?: string;
    };

    const pack = getCreditPackById((body.packId ?? "").trim());
    if (!pack) {
      return NextResponse.json(
        { error: "Select a valid CAD Lead Credit pack." },
        { status: 400 }
      );
    }

    const paymentMethod = (body.paymentMethod ?? "").trim() as PaymentMethodId;
    if (!VALID_METHODS.has(paymentMethod)) {
      return NextResponse.json(
        { error: "Unsupported payment method selected." },
        { status: 400 }
      );
    }

    const isCardMethod =
      paymentMethod === "credit_card" || paymentMethod === "debit_card";

    if (isCardMethod) {
      const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
      if (!stripeSecret) {
        return NextResponse.json(
          {
            error:
              "Credit & Debit card checkout is configured via Stripe, which needs STRIPE_SECRET_KEY set in Vercel environment variables. You can use Interac e-Transfer or Payoneer immediately.",
            stripeConfigured: false,
          },
          { status: 503 }
        );
      }

      const order = await createPaymentOrderInDb({
        contractorId: session.contractorId,
        packId: pack.id,
        packName: pack.name,
        credits: pack.credits,
        amountCadCents: pack.amountCadCents,
        paymentMethod,
        status: "pending_checkout",
      });

      const stripe = getStripeClient(stripeSecret);
      const safeOrigin = resolveSafeReturnOrigin(
        body.returnBaseUrl?.trim() ||
          request.headers.get("origin") ||
          request.nextUrl?.origin
      );

      let checkoutSession;
      try {
        checkoutSession = await stripe.checkout.sessions.create(
          {
            mode: "payment",
            client_reference_id: order.id,
            line_items: [
              {
                price_data: {
                  currency: "cad",
                  product_data: {
                    name: `Hero.direct GTA — ${pack.name}`,
                    description: `${pack.credits} Verified Contractor Lead Credits (${
                      paymentMethod === "debit_card"
                        ? "Visa / Mastercard Debit"
                        : "Credit Card"
                    })`,
                  },
                  unit_amount: pack.amountCadCents,
                },
                quantity: 1,
              },
            ],
            metadata: {
              orderId: order.id,
              contractorId: session.contractorId,
              packId: pack.id,
              credits: String(pack.credits),
              paymentMethod,
            },
            payment_intent_data: {
              metadata: {
                orderId: order.id,
                contractorId: session.contractorId,
                packId: pack.id,
                paymentMethod,
                referenceCode: order.referenceCode,
              },
            },
            success_url: `${safeOrigin}/heroes?payment=success&session_id={CHECKOUT_SESSION_ID}#billing`,
            cancel_url: `${safeOrigin}/heroes?payment=cancelled#billing`,
          },
          { idempotencyKey: `checkout-${order.id}` }
        );
      } catch (stripeErr) {
        await cancelCheckoutOrderInDb({
          orderId: order.id,
          reason: "Stripe Checkout session creation failed",
        });
        console.error("Stripe checkout.sessions.create failed:", stripeErr);
        return NextResponse.json(
          { error: "Unable to initialize Stripe Checkout session right now." },
          { status: 502 }
        );
      }

      if (!checkoutSession.url) {
        await cancelCheckoutOrderInDb({
          orderId: order.id,
          stripeSessionId: checkoutSession.id,
          reason: "Stripe Checkout session missing redirect URL",
        });
        return NextResponse.json(
          { error: "Stripe Checkout did not return a checkout URL." },
          { status: 502 }
        );
      }

      await attachStripeSessionToOrderInDb(order.id, checkoutSession.id);

      return NextResponse.json({
        order: { ...order, stripeSessionId: checkoutSession.id },
        checkoutUrl: checkoutSession.url,
      });
    }

    // Interac e-Transfer or Payoneer transfer order
    const order = await createPaymentOrderInDb({
      contractorId: session.contractorId,
      packId: pack.id,
      packName: pack.name,
      credits: pack.credits,
      amountCadCents: pack.amountCadCents,
      paymentMethod,
      status: "pending_verification",
      payerReference: body.payerReference,
      notes: body.notes,
    });

    try {
      await notifyPaymentSubmitted(order);
    } catch (notifyErr) {
      console.error("Payment submission notification failed (non-fatal):", notifyErr);
    }

    const depositEmail =
      paymentMethod === "interac"
        ? getInteracDepositEmail()
        : getPayoneerAccountEmail();

    return NextResponse.json(
      {
        order,
        instructions: {
          method: paymentMethod,
          depositEmail,
          referenceCode: order.referenceCode,
          amountCadDisplay: pack.amountCadDisplay,
          steps:
            paymentMethod === "interac"
              ? [
                  `Open your Canadian online banking app and select Interac e-Transfer.`,
                  `Send ${pack.amountCadDisplay} to ${depositEmail} (Auto-Deposit enabled).`,
                  `Include reference code ${order.referenceCode} in the transfer message/memo.`,
                  `Optionally paste your Interac confirmation # below — credits unlock right after verification.`,
                ]
              : [
                  `Sign in to your Payoneer account and choose Pay -> Make a Payment.`,
                  `Send ${pack.amountCadDisplay} (or USD equivalent) to ${depositEmail}.`,
                  `Enter reference code ${order.referenceCode} in the payment description.`,
                  `Paste your Payoneer Transaction ID below so Admin can approve and add your credits.`,
                ],
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof InactiveContractorError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    console.error("POST /api/payments/checkout error:", err);
    return NextResponse.json(
      { error: "Failed to start payment checkout." },
      { status: 500 }
    );
  }
}
