import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { NextRequest } from "next/server";
import Stripe from "stripe";

process.env.HERO_DIRECT_TEST_MODE = "1";
process.env.AUTH_SECRET = "test-only-signing-secret-do-not-use-in-prod";
process.env.STRIPE_SECRET_KEY = "sk_test_mock_key_for_unit_tests";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_mock_secret_for_unit_tests";

import {
  ADMIN_COOKIE_NAME,
  createAdminCookieConfig,
  createContractorToken,
} from "@/lib/auth";
import {
  claimLeadSlotInDb,
  createPaymentOrderInDb,
  getPaymentOrderByIdFromDb,
  markPaymentOrderRefundedInDb,
  setSqlForTests,
} from "@/lib/db";
import { resolveSafeReturnOrigin } from "@/lib/payments";
import { setStripeClientFactoryForTests } from "@/lib/stripe";
import { PATCH as reviewAdminPayment } from "@/app/api/admin/payments/[id]/route";
import { POST as claimLeadRoute } from "@/app/api/leads/[id]/claim/route";
import { GET as listLeadsRoute } from "@/app/api/leads/route";
import { POST as requestRefundRoute } from "@/app/api/payments/[id]/refund/route";
import { POST as createCheckoutRoute } from "@/app/api/payments/checkout/route";
import { POST as confirmStripeRoute } from "@/app/api/payments/stripe/confirm/route";
import { POST as stripeWebhookRoute } from "@/app/api/payments/stripe/webhook/route";
import { createMockSql, createMockState, type MockState } from "./mock-db.ts";
import { clearTestCookies, setTestCookie } from "./next-headers-shim.mjs";

const realStripeCrypto = new Stripe("sk_test_mock_key_for_unit_tests");
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET!;

function buildSignedWebhookRequest(eventPayload: Record<string, unknown>): NextRequest {
  const payload = JSON.stringify(eventPayload);
  const sig = realStripeCrypto.webhooks.generateTestHeaderString({
    payload,
    secret: WEBHOOK_SECRET,
  });
  return new NextRequest("https://www.hero-direct.ca/api/payments/stripe/webhook", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "stripe-signature": sig,
    },
    body: payload,
  });
}

function makeContractorRequest(
  url: string,
  contractorId: string,
  businessName: string,
  options?: { method?: string; body?: unknown }
): NextRequest {
  const token = createContractorToken({ contractorId, businessName });
  const headers: Record<string, string> = {
    authorization: `Bearer ${token}`,
  };
  let body: string | undefined;
  if (options?.body !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(options.body);
  }
  return new NextRequest(url, {
    method: options?.method ?? "GET",
    headers,
    body,
  });
}

function seedBaselineState(state: MockState) {
  for (let i = 1; i <= 5; i++) {
    state.contractors.set(`pro-${i}`, {
      id: `pro-${i}`,
      business_name: `Hero Pro ${i}`,
      city: "Toronto",
      rating: 4.9,
      review_count: 25,
      years_in_gta: 8,
      credential_badge: "Licensed & Insured",
      eta_text: "Same day",
      service_slugs: ["hvac"],
      regions: ["Toronto"],
      status: "verified",
      access_code: `HD-PRO-${i}000`,
      dispatch_email: `pro${i}@example.ca`,
      dispatch_phone: "416-555-0101",
      lead_credits: 0,
      is_demo: false,
    });
  }

  state.leads.set("lead-1", {
    id: "lead-1",
    created_at: new Date().toISOString(),
    service_slug: "hvac",
    service_name: "HVAC",
    sub_task: "Furnace repair",
    city_slug: "toronto",
    city_name: "Toronto",
    region: "Toronto",
    postal_code: "M1T 3N5",
    property_type: "Detached",
    urgency: "Today",
    budget_range: "$500 - $1,500",
    notes: "No heat",
    homeowner_name: "Jane Doe",
    homeowner_phone: "416-555-9999",
    homeowner_email: "jane.doe@example.ca",
    contact_method: "Call",
    casl_consent: true,
    max_cap: 3,
    quality_score: 92,
    is_demo: false,
  });

  state.leads.set("lead-2", {
    id: "lead-2",
    created_at: new Date().toISOString(),
    service_slug: "hvac",
    service_name: "HVAC",
    sub_task: "AC tune-up",
    city_slug: "toronto",
    city_name: "Toronto",
    region: "Toronto",
    postal_code: "M2J 1K1",
    property_type: "Semi-detached",
    urgency: "This week",
    budget_range: "$250 - $500",
    notes: "Seasonal service",
    homeowner_name: "Bob Smith",
    homeowner_phone: "416-555-8888",
    homeowner_email: "bob.smith@example.ca",
    contact_method: "SMS",
    casl_consent: true,
    max_cap: 3,
    quality_score: 88,
    is_demo: false,
  });
}

describe("Hero.direct Stripe payment & lead-allocation integrity", () => {
  let state: MockState;
  let stripeSessionCreateCalls: Array<{
    params: Record<string, unknown>;
    options?: Record<string, unknown>;
  }>;
  let stripeRefundCreateCalls: Array<{
    params: Record<string, unknown>;
    options?: Record<string, unknown>;
  }>;
  let mockSessions: Map<string, Record<string, unknown>>;
  let mockCharges: Map<string, Record<string, unknown>>;
  let mockRefundList: Array<Record<string, unknown>>;
  let nextCreateError: Error | null;
  let nextRefundError: Error | null;

  beforeEach(() => {
    state = createMockState();
    seedBaselineState(state);
    setSqlForTests(createMockSql(state));
    clearTestCookies();

    stripeSessionCreateCalls = [];
    stripeRefundCreateCalls = [];
    mockSessions = new Map();
    mockCharges = new Map();
    mockRefundList = [];
    nextCreateError = null;
    nextRefundError = null;

    setStripeClientFactoryForTests(() => {
      return {
        checkout: {
          sessions: {
            async create(params: Record<string, unknown>, options?: Record<string, unknown>) {
              stripeSessionCreateCalls.push({ params, options });
              if (nextCreateError) {
                throw nextCreateError;
              }
              const sessionId = `cs_test_${stripeSessionCreateCalls.length}`;
              const lineItems = params.line_items as Array<{
                price_data?: { unit_amount?: number; currency?: string };
                quantity?: number;
              }> | undefined;
              const unitAmount = Number(lineItems?.[0]?.price_data?.unit_amount ?? 10000);
              const qty = Number(lineItems?.[0]?.quantity ?? 1);
              const sessionObj = {
                id: sessionId,
                url: `https://checkout.stripe.com/c/pay/${sessionId}`,
                mode: "payment",
                payment_status: "unpaid",
                currency: "cad",
                amount_total: unitAmount * qty,
                payment_intent: `pi_test_${stripeSessionCreateCalls.length}`,
                metadata: params.metadata ?? {},
              };
              mockSessions.set(sessionId, sessionObj);
              return sessionObj;
            },
            async retrieve(id: string) {
              const s = mockSessions.get(id);
              if (!s) throw new Error(`No such checkout session: ${id}`);
              return s;
            },
            async list(query?: { payment_intent?: string }) {
              const all = Array.from(mockSessions.values());
              const filtered = query?.payment_intent
                ? all.filter((s) => s.payment_intent === query.payment_intent)
                : all;
              return { data: filtered };
            },
          },
        },
        paymentIntents: {
          async retrieve(id: string) {
            return {
              id,
              latest_charge: `ch_${id}`,
            };
          },
        },
        charges: {
          async retrieve(id: string) {
            return (
              mockCharges.get(id) ?? {
                id,
                payment_intent: id.replace(/^ch_/, ""),
              }
            );
          },
        },
        refunds: {
          async create(params: Record<string, unknown>, options?: Record<string, unknown>) {
            stripeRefundCreateCalls.push({ params, options });
            if (nextRefundError) {
              throw nextRefundError;
            }
            const id = `re_test_${stripeRefundCreateCalls.length}`;
            return { id, ...params };
          },
          async list() {
            return { data: mockRefundList };
          },
        },
        webhooks: {
          constructEvent(rawBody: string, signature: string, secret: string) {
            return realStripeCrypto.webhooks.constructEvent(
              rawBody,
              signature,
              secret
            );
          },
        },
      } as unknown as Stripe;
    });
  });

  afterEach(() => {
    setSqlForTests(null);
    setStripeClientFactoryForTests(null);
    clearTestCookies();
  });

  it("1. Successful Stripe payment flow grants credits cleanly and unlocks homeowner lead PII on claim", async () => {
    // 1. Checkout creates pending_checkout order and validates origin allowlist
    const checkoutReq = makeContractorRequest(
      "https://www.hero-direct.ca/api/payments/checkout",
      "pro-1",
      "Hero Pro 1",
      {
        method: "POST",
        body: {
          packId: "pack_starter",
          paymentMethod: "credit_card",
          returnBaseUrl: "https://evil-phishing.example.com",
        },
      }
    );
    const checkoutRes = await createCheckoutRoute(checkoutReq);
    assert.equal(checkoutRes.status, 200);
    const checkoutJson = (await checkoutRes.json()) as {
      order: { id: string; status: string; credits: number; amountCadCents: number };
      checkoutUrl: string;
    };
    assert.equal(checkoutJson.order.status, "pending_checkout");
    assert.equal(checkoutJson.order.credits, 4);
    assert.equal(checkoutJson.order.amountCadCents, 10000);
    assert.equal(stripeSessionCreateCalls.length, 1);
    // Open redirect rejected; fell back to canonical origin
    assert.match(
      String(stripeSessionCreateCalls[0].params.success_url),
      /^https:\/\/www\.hero-direct\.ca\/heroes\?payment=success/
    );
    assert.equal(
      stripeSessionCreateCalls[0].options?.idempotencyKey,
      `checkout-${checkoutJson.order.id}`
    );

    // Before payment, contractor still has 0 credits and homeowner PII is masked
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);
    const preLeadsRes = await listLeadsRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/leads",
        "pro-1",
        "Hero Pro 1"
      )
    );
    const preLeadsJson = (await preLeadsRes.json()) as {
      leads: Array<{ id: string; homeownerName: string; unlockedContact?: unknown }>;
    };
    const lead1Before = preLeadsJson.leads.find((l) => l.id === "lead-1")!;
    assert.equal(lead1Before.homeownerName, "Jane D.");
    assert.equal(lead1Before.unlockedContact, undefined);

    // 2. Stripe marks session paid
    const session = mockSessions.get("cs_test_1")!;
    session.payment_status = "paid";
    session.amount_total = 10000;
    session.currency = "cad";

    // Client return confirm route credits contractor
    const confirmRes = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { sessionId: "cs_test_1" } }
      )
    );
    assert.equal(confirmRes.status, 200);
    const confirmJson = (await confirmRes.json()) as {
      order: { status: string };
      newCredits: number;
    };
    assert.equal(confirmJson.order.status, "paid");
    assert.equal(confirmJson.newCredits, 4);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 4);

    // 3. Contractor claims lead-1: consumes 1 credit and unlocks homeowner PII
    const claimRes = await claimLeadRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/leads/lead-1/claim",
        "pro-1",
        "Hero Pro 1",
        { method: "POST" }
      ),
      { params: Promise.resolve({ id: "lead-1" }) }
    );
    assert.equal(claimRes.status, 200);
    const claimJson = (await claimRes.json()) as {
      remainingCredits: number;
      lead: { homeownerName: string; unlockedContact?: { phone: string; email: string } };
    };
    assert.equal(claimJson.remainingCredits, 3);
    assert.equal(claimJson.lead.homeownerName, "Jane Doe");
    assert.equal(claimJson.lead.unlockedContact?.phone, "416-555-9999");
  });

  it("2. Failed, tampered, unpaid, and unauthorized payment paths never grant credits or unlock leads", async () => {
    // A) Stripe Checkout creation failure rolls back pending_checkout -> cancelled
    nextCreateError = new Error("Stripe API unavailable");
    const failedCheckoutRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    assert.equal(failedCheckoutRes.status, 502);
    const cancelledOrders = Array.from(state.paymentOrders.values());
    assert.equal(cancelledOrders.length, 1);
    assert.equal(cancelledOrders[0].status, "cancelled");
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);
    nextCreateError = null;

    // B) Create valid unpaid checkout session
    const checkoutRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    assert.equal(checkoutRes.status, 200);
    const { order } = (await checkoutRes.json()) as {
      order: { id: string };
    };

    // Unpaid confirm returns 400
    const unpaidConfirmRes = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { sessionId: "cs_test_2" } }
      )
    );
    assert.equal(unpaidConfirmRes.status, 400);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);

    // Mismatched amount_total rejected (400)
    const session = mockSessions.get("cs_test_2")!;
    session.payment_status = "paid";
    session.amount_total = 100; // Tampered $1.00 instead of $100.00
    const mismatchRes = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { sessionId: "cs_test_2" } }
      )
    );
    assert.equal(mismatchRes.status, 400);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);

    // Invalid Stripe webhook signature rejected (400)
    const badSigReq = new NextRequest(
      "https://www.hero-direct.ca/api/payments/stripe/webhook",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "stripe-signature": "t=123,v1=invalid_signature",
        },
        body: JSON.stringify({ id: "evt_bad", type: "checkout.session.completed" }),
      }
    );
    const badSigRes = await stripeWebhookRoute(badSigReq);
    assert.equal(badSigRes.status, 400);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);

    // Admin CANNOT manually approve an unpaid card pending_checkout order (400)
    setTestCookie(ADMIN_COOKIE_NAME, createAdminCookieConfig().value);
    const adminApproveCardRes = await reviewAdminPayment(
      new NextRequest(
        `https://www.hero-direct.ca/api/admin/payments/${order.id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ decision: "approve" }),
        }
      ),
      { params: Promise.resolve({ id: order.id }) }
    );
    assert.equal(adminApproveCardRes.status, 400);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);

    // Async delayed payment failure cancels order cleanly
    const failedWebhookRes = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_async_fail_1",
        type: "checkout.session.async_payment_failed",
        data: {
          object: {
            id: "cs_test_2",
            metadata: { orderId: order.id },
          },
        },
      })
    );
    assert.equal(failedWebhookRes.status, 200);
    assert.equal(state.paymentOrders.get(order.id)!.status, "cancelled");
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);

    // Unverified/deleted contractor with an existing bearer token is rejected across checkout & lead claim
    state.contractors.get("pro-1")!.status = "suspended";
    const suspendedCheckoutRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    assert.equal(suspendedCheckoutRes.status, 403);

    const suspendedClaimRes = await claimLeadRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/leads/lead-1/claim",
        "pro-1",
        "Hero Pro 1",
        { method: "POST" }
      ),
      { params: Promise.resolve({ id: "lead-1" }) }
    );
    assert.equal(suspendedClaimRes.status, 403);
  });

  it("3. Duplicate webhook delivery & concurrent confirm+webhook never double-credit or double-deduct", async () => {
    const checkoutRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-2",
        "Hero Pro 2",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const { order } = (await checkoutRes.json()) as { order: { id: string } };
    const session = mockSessions.get("cs_test_1")!;
    session.payment_status = "paid";
    session.amount_total = 10000;
    session.currency = "cad";

    // Race /confirm and webhook checkout.session.completed concurrently
    const [confirmRes, webhookRes] = await Promise.all([
      confirmStripeRoute(
        makeContractorRequest(
          "https://www.hero-direct.ca/api/payments/stripe/confirm",
          "pro-2",
          "Hero Pro 2",
          { method: "POST", body: { sessionId: "cs_test_1" } }
        )
      ),
      stripeWebhookRoute(
        buildSignedWebhookRequest({
          id: "evt_completed_1",
          type: "checkout.session.completed",
          data: {
            object: {
              id: "cs_test_1",
              mode: "payment",
              payment_status: "paid",
              currency: "cad",
              amount_total: 10000,
              metadata: { orderId: order.id },
            },
          },
        })
      ),
    ]);
    assert.equal(confirmRes.status, 200);
    assert.equal(webhookRes.status, 200);
    // Credits added strictly ONCE (+4), never +8
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 4);

    // Exact duplicate webhook event.id replay returns duplicate: true with 0 delta
    const dupWebhookRes = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_completed_1",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_test_1",
            mode: "payment",
            payment_status: "paid",
            currency: "cad",
            amount_total: 10000,
            metadata: { orderId: order.id },
          },
        },
      })
    );
    assert.equal(dupWebhookRes.status, 200);
    const dupJson = (await dupWebhookRes.json()) as { duplicate?: boolean };
    assert.equal(dupJson.duplicate, true);
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 4);
  });

  it("4. Concurrent purchases: enforces strict 3-provider cap and atomic non-negative contractor balance", async () => {
    // Give all 5 contractors 2 credits each
    for (let i = 1; i <= 5; i++) {
      state.contractors.get(`pro-${i}`)!.lead_credits = 2;
    }

    // 5 contractors simultaneously race to claim lead-1 (max_cap = 3)
    const claimResults = await Promise.all(
      [1, 2, 3, 4, 5].map((i) =>
        claimLeadRoute(
          makeContractorRequest(
            "https://www.hero-direct.ca/api/leads/lead-1/claim",
            `pro-${i}`,
            `Hero Pro ${i}`,
            { method: "POST" }
          ),
          { params: Promise.resolve({ id: "lead-1" }) }
        )
      )
    );
    const statuses = claimResults.map((r) => r.status);
    assert.equal(statuses.filter((s) => s === 200).length, 3);
    assert.equal(statuses.filter((s) => s === 409).length, 2);
    assert.equal(
      state.leadClaims.filter((c) => c.lead_id === "lead-1").length,
      3
    );

    // Contractor pro-1 with 1 credit simultaneously races to claim lead-2 twice (or 2 claims with 1 credit)
    state.contractors.get("pro-1")!.lead_credits = 1;
    state.leads.set("lead-3", {
      ...state.leads.get("lead-2")!,
      id: "lead-3",
    });
    const [raceA, raceB] = await Promise.all([
      claimLeadSlotInDb("lead-2", "pro-1"),
      claimLeadSlotInDb("lead-3", "pro-1"),
    ]);
    const okCount = [raceA, raceB].filter((r) => r.status === "ok").length;
    const failCount = [raceA, raceB].filter(
      (r) => r.status === "insufficient_credits"
    ).length;
    assert.equal(okCount, 1);
    assert.equal(failCount, 1);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);

    // Checkout rate limiting: 11th pending checkout within 15 mins returns 429
    for (let k = 0; k < 10; k++) {
      const r = await createCheckoutRoute(
        makeContractorRequest(
          "https://www.hero-direct.ca/api/payments/checkout",
          "pro-5",
          "Hero Pro 5",
          { method: "POST", body: { packId: "pack_single", paymentMethod: "credit_card" } }
        )
      );
      assert.equal(r.status, 200);
    }
    const throttledRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-5",
        "Hero Pro 5",
        { method: "POST", body: { packId: "pack_single", paymentMethod: "credit_card" } }
      )
    );
    assert.equal(throttledRes.status, 429);
  });

  it("5. Partial & full refunds, webhook refund dedup, shortfall protection, and chargeback disputes", async () => {
    const checkoutRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-3",
        "Hero Pro 3",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const { order } = (await checkoutRes.json()) as { order: { id: string } };
    const session = mockSessions.get("cs_test_1")!;
    session.payment_status = "paid";
    session.amount_total = 10000;
    session.currency = "cad";

    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_pay_pro3",
        type: "checkout.session.completed",
        data: { object: session },
      })
    );
    assert.equal(state.contractors.get("pro-3")!.lead_credits, 4);

    // Pro spends 3 credits so only 1 credit remains unused
    state.contractors.get("pro-3")!.lead_credits = 1;

    // Pro tries to request full 4-credit refund after spending 3 -> blocked (409)
    const overRefundReqRes = await requestRefundRoute(
      makeContractorRequest(
        `https://www.hero-direct.ca/api/payments/${order.id}/refund`,
        "pro-3",
        "Hero Pro 3",
        {
          method: "POST",
          body: { amountCadCents: 10000, creditsToReturn: 4, reason: "Changed mind" },
        }
      ),
      { params: Promise.resolve({ id: order.id }) }
    );
    assert.equal(overRefundReqRes.status, 409);

    // Restore 4 credits and issue partial refund via Admin ($50 CAD / 2 credits)
    state.contractors.get("pro-3")!.lead_credits = 4;
    setTestCookie(ADMIN_COOKIE_NAME, createAdminCookieConfig().value);

    const partialRes = await reviewAdminPayment(
      new NextRequest(
        `https://www.hero-direct.ca/api/admin/payments/${order.id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            decision: "refund",
            amountCadCents: 5000,
            creditsToDeduct: 2,
            reason: "Partial refund test",
          }),
        }
      ),
      { params: Promise.resolve({ id: order.id }) }
    );
    assert.equal(partialRes.status, 200);
    const partialJson = (await partialRes.json()) as {
      order: { status: string; refundedAmountCadCents: number; refundedCredits: number };
      newCredits: number;
    };
    assert.equal(partialJson.order.status, "partially_refunded");
    assert.equal(partialJson.order.refundedAmountCadCents, 5000);
    assert.equal(partialJson.order.refundedCredits, 2);
    assert.equal(partialJson.newCredits, 2);
    assert.equal(
      stripeRefundCreateCalls[0].options?.idempotencyKey,
      `refund-${order.id}-0-5000`
    );

    // Stripe delivers charge.refunded webhook for that exact refund ID (re_test_1) -> must NOT double-deduct
    mockRefundList.push({
      id: "re_test_1",
      amount: 5000,
      status: "succeeded",
      reason: "requested_by_customer",
      created: 1700000001,
    });
    const echoWebhookRes = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_charge_refunded_echo",
        type: "charge.refunded",
        data: {
          object: {
            id: "ch_pi_test_1",
            payment_intent: "pi_test_1",
            amount_refunded: 5000,
          },
        },
      })
    );
    assert.equal(echoWebhookRes.status, 200);
    assert.equal(state.contractors.get("pro-3")!.lead_credits, 2);
    assert.equal(state.paymentOrders.get(order.id)!.refunded_amount_cad_cents, 5000);

    // Shortfall check: reduce credits to 1 and attempt remaining 2-credit refund without override -> 409 before Stripe refund API call
    state.contractors.get("pro-3")!.lead_credits = 1;
    const prevStripeRefundCalls = stripeRefundCreateCalls.length;
    const blockedRemainderRes = await reviewAdminPayment(
      new NextRequest(
        `https://www.hero-direct.ca/api/admin/payments/${order.id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            decision: "refund",
            amountCadCents: 5000,
            creditsToDeduct: 2,
            reason: "Remainder without override",
          }),
        }
      ),
      { params: Promise.resolve({ id: order.id }) }
    );
    assert.equal(blockedRemainderRes.status, 409);
    // Critical: Stripe refund API was NOT invoked when credit shortfall wasn't overridden!
    assert.equal(stripeRefundCreateCalls.length, prevStripeRefundCalls);

    // Explicit Admin shortfall override refunds remainder and settles order -> refunded cleanly
    const overrideRemainderRes = await reviewAdminPayment(
      new NextRequest(
        `https://www.hero-direct.ca/api/admin/payments/${order.id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            decision: "refund",
            amountCadCents: 5000,
            creditsToDeduct: 2,
            reason: "Goodwill remainder override",
            allowCreditShortfall: true,
          }),
        }
      ),
      { params: Promise.resolve({ id: order.id }) }
    );
    assert.equal(overrideRemainderRes.status, 200);
    const overrideJson = (await overrideRemainderRes.json()) as {
      order: { status: string; refundedAmountCadCents: number };
      newCredits: number;
    };
    assert.equal(overrideJson.order.status, "refunded");
    assert.equal(overrideJson.order.refundedAmountCadCents, 10000);
    assert.equal(overrideJson.newCredits, 0);

    // Now test dispute webhook on a fresh paid order for pro-4
    const pro4Checkout = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-4",
        "Hero Pro 4",
        { method: "POST", body: { packId: "pack_single", paymentMethod: "debit_card" } }
      )
    );
    const { order: pro4Order } = (await pro4Checkout.json()) as {
      order: { id: string };
    };
    const pro4Session = mockSessions.get("cs_test_2")!;
    pro4Session.payment_status = "paid";
    pro4Session.amount_total = 2500;
    pro4Session.currency = "cad";
    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_pay_pro4",
        type: "checkout.session.completed",
        data: { object: pro4Session },
      })
    );
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 1);

    const disputeRes = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_dispute_pro4",
        type: "charge.dispute.created",
        data: {
          object: {
            id: "dp_test_1",
            payment_intent: "pi_test_2",
            amount: 2500,
            status: "needs_response",
            reason: "fraudulent",
          },
        },
      })
    );
    assert.equal(disputeRes.status, 200);
    assert.equal(state.paymentOrders.get(pro4Order.id)!.status, "disputed");
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 0);
  });

  it("6. Expired Checkout Sessions transition to cancelled and cannot be confirmed afterward", async () => {
    const checkoutRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-5",
        "Hero Pro 5",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    assert.equal(checkoutRes.status, 200);
    const { order } = (await checkoutRes.json()) as { order: { id: string } };

    // Stripe fires checkout.session.expired
    const expiredWebhookRes = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_expired_1",
        type: "checkout.session.expired",
        data: {
          object: {
            id: "cs_test_1",
            metadata: { orderId: order.id },
          },
        },
      })
    );
    assert.equal(expiredWebhookRes.status, 200);

    const updatedOrder = await getPaymentOrderByIdFromDb({ orderId: order.id });
    assert.equal(updatedOrder?.status, "cancelled");
    assert.equal(state.contractors.get("pro-5")!.lead_credits, 0);

    // Even if someone replays confirm after expiration, cancelled orders return 409 and grant 0 credits
    const session = mockSessions.get("cs_test_1")!;
    session.payment_status = "paid";
    session.amount_total = 10000;
    session.currency = "cad";
    const postExpireConfirmRes = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-5",
        "Hero Pro 5",
        { method: "POST", body: { sessionId: "cs_test_1" } }
      )
    );
    assert.equal(postExpireConfirmRes.status, 409);
    assert.equal(state.contractors.get("pro-5")!.lead_credits, 0);
  });

  it("7. Strict binding blocks cross-contractor, cross-session, payment-method, and non-payment tampering", async () => {
    // Create pro-1 card order (cs_test_1) and pro-2 Interac order
    const p1Checkout = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const { order: p1Order } = (await p1Checkout.json()) as { order: { id: string } };

    const interacOrder = await createPaymentOrderInDb({
      contractorId: "pro-2",
      packId: "pack_starter",
      packName: "Starter Pack",
      credits: 4,
      amountCadCents: 10000,
      paymentMethod: "interac",
      status: "pending_verification",
    });

    // A) Cross-contractor mismatch: Session points to an unbound order owned by pro-1 while metadata.contractorId says pro-2
    const p1UnboundOrder = await createPaymentOrderInDb({
      contractorId: "pro-1",
      packId: "pack_starter",
      packName: "Starter Pack",
      credits: 4,
      amountCadCents: 10000,
      paymentMethod: "credit_card",
      status: "pending_checkout",
    });
    mockSessions.set("cs_tamper_contractor", {
      id: "cs_tamper_contractor",
      mode: "payment",
      payment_status: "paid",
      currency: "cad",
      amount_total: 10000,
      payment_intent: "pi_tamper_1",
      metadata: {
        orderId: p1UnboundOrder.id,
        contractorId: "pro-2",
        paymentMethod: "credit_card",
      },
    });
    const crossContractorRes = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-2",
        "Hero Pro 2",
        { method: "POST", body: { sessionId: "cs_tamper_contractor" } }
      )
    );
    assert.equal(crossContractorRes.status, 403);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 0);

    // B) Manual Interac order injected into Stripe /confirm -> rejected (400)
    mockSessions.set("cs_tamper_method", {
      id: "cs_tamper_method",
      mode: "payment",
      payment_status: "paid",
      currency: "cad",
      amount_total: 10000,
      payment_intent: "pi_tamper_2",
      metadata: {
        orderId: interacOrder.id,
        contractorId: "pro-2",
        paymentMethod: "credit_card",
      },
    });
    const interacStripeConfirm = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-2",
        "Hero Pro 2",
        { method: "POST", body: { sessionId: "cs_tamper_method" } }
      )
    );
    assert.equal(interacStripeConfirm.status, 400);
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 0);

    // C) Cross-session binding mismatch: Session cs_other tries to confirm p1Order already bound to cs_test_1
    mockSessions.set("cs_other_session", {
      id: "cs_other_session",
      mode: "payment",
      payment_status: "paid",
      currency: "cad",
      amount_total: 10000,
      payment_intent: "pi_tamper_3",
      metadata: {
        orderId: p1Order.id,
        contractorId: "pro-1",
        paymentMethod: "credit_card",
      },
    });
    const crossSessionRes = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { sessionId: "cs_other_session" } }
      )
    );
    assert.equal(crossSessionRes.status, 409);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);

    // D) Mismatched paymentMethod metadata (`debit_card` vs DB `credit_card`) rejected on webhook
    const methodMismatchWebhook = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_method_mismatch",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_test_1",
            mode: "payment",
            payment_status: "paid",
            currency: "cad",
            amount_total: 10000,
            metadata: {
              orderId: p1Order.id,
              contractorId: "pro-1",
              paymentMethod: "debit_card",
            },
          },
        },
      })
    );
    assert.equal(methodMismatchWebhook.status, 200);
    const mismatchBody = (await methodMismatchWebhook.json()) as { rejectedReason?: string };
    assert.match(mismatchBody.rejectedReason ?? "", /Payment method mismatch/i);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);
  });

  it("8. Unreconciled webhook events are never permanently acknowledged and succeed when retried", async () => {
    // 1. checkout.session.completed arrives before the payment order exists -> returns 500 and is NOT recorded
    const missingOrderWebhook = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_early_unreconciled_1",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_future_1",
            mode: "payment",
            payment_status: "paid",
            currency: "cad",
            amount_total: 10000,
            payment_intent: "pi_future_1",
            metadata: {
              orderId: "PAY-UNCREATED",
              contractorId: "pro-1",
              paymentMethod: "credit_card",
            },
          },
        },
      })
    );
    assert.equal(missingOrderWebhook.status, 500);
    assert.equal(state.stripeWebhookEvents.has("evt_early_unreconciled_1"), false);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 0);

    // 2. Now create the matching order and replay the EXACT same event.id -> succeeds (200) and credits once!
    const createdOrder = await createPaymentOrderInDb({
      contractorId: "pro-1",
      packId: "pack_starter",
      packName: "Starter Pack",
      credits: 4,
      amountCadCents: 10000,
      paymentMethod: "credit_card",
      status: "pending_checkout",
    });
    const retryRes = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_early_unreconciled_1",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_future_1",
            mode: "payment",
            payment_status: "paid",
            currency: "cad",
            amount_total: 10000,
            payment_intent: "pi_future_1",
            metadata: {
              orderId: createdOrder.id,
              contractorId: "pro-1",
              paymentMethod: "credit_card",
            },
          },
        },
      })
    );
    assert.equal(retryRes.status, 200);
    assert.equal(state.stripeWebhookEvents.has("evt_early_unreconciled_1"), true);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 4);

    // 3. Unreconciled charge.refunded & charge.dispute.created return 500 without recording event_id
    const unreconciledRefund = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_unreconciled_refund_1",
        type: "charge.refunded",
        data: {
          object: {
            id: "ch_missing",
            payment_intent: "pi_missing_xyz",
            amount_refunded: 5000,
          },
        },
      })
    );
    assert.equal(unreconciledRefund.status, 500);
    assert.equal(state.stripeWebhookEvents.has("evt_unreconciled_refund_1"), false);

    const unreconciledDispute = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_unreconciled_dispute_1",
        type: "charge.dispute.created",
        data: {
          object: {
            id: "dp_missing",
            payment_intent: "pi_missing_xyz",
            amount: 5000,
            status: "needs_response",
            reason: "fraudulent",
          },
        },
      })
    );
    assert.equal(unreconciledDispute.status, 500);
    assert.equal(state.stripeWebhookEvents.has("evt_unreconciled_dispute_1"), false);
  });

  it("9. Simultaneous identical webhooks and concurrent partial refunds serialize without double-crediting or double-deducting", async () => {
    const checkoutRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-2",
        "Hero Pro 2",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const { order } = (await checkoutRes.json()) as { order: { id: string } };
    const session = mockSessions.get("cs_test_1")!;
    session.payment_status = "paid";
    session.amount_total = 10000;
    session.currency = "cad";

    // A) Simultaneous identical webhook deliveries with same event.id
    const webhookPayload = {
      id: "evt_simultaneous_same_id",
      type: "checkout.session.completed",
      data: { object: session },
    };
    const [wh1, wh2, wh3] = await Promise.all([
      stripeWebhookRoute(buildSignedWebhookRequest(webhookPayload)),
      stripeWebhookRoute(buildSignedWebhookRequest(webhookPayload)),
      stripeWebhookRoute(buildSignedWebhookRequest(webhookPayload)),
    ]);
    assert.equal(wh1.status, 200);
    assert.equal(wh2.status, 200);
    assert.equal(wh3.status, 200);
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 4);

    // B) Concurrent partial refunds ($50 + $50) on same order serialize safely -> first partial, second full
    const [ref1, ref2] = await Promise.all([
      markPaymentOrderRefundedInDb({
        orderId: order.id,
        stripeRefundId: "re_concurrent_1",
        deltaCents: 5000,
        deltaCredits: 2,
        source: "webhook",
      }),
      markPaymentOrderRefundedInDb({
        orderId: order.id,
        stripeRefundId: "re_concurrent_2",
        deltaCents: 5000,
        deltaCredits: 2,
        source: "webhook",
      }),
    ]);
    assert.ok(ref1 && ref2);
    const finalOrder = await getPaymentOrderByIdFromDb({ orderId: order.id });
    assert.equal(finalOrder?.status, "refunded");
    assert.equal(finalOrder?.refundedAmountCadCents, 10000);
    assert.equal(finalOrder?.refundedCredits, 4);
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 0);

    // C) Concurrent Admin HTTP refunds on an order -> second gets 409 lock conflict without duplicate Stripe API refund call
    const pro3Checkout = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-3",
        "Hero Pro 3",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const { order: p3Order } = (await pro3Checkout.json()) as { order: { id: string } };
    const s3 = mockSessions.get("cs_test_2")!;
    s3.payment_status = "paid";
    s3.amount_total = 10000;
    s3.currency = "cad";
    await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-3",
        "Hero Pro 3",
        { method: "POST", body: { sessionId: "cs_test_2" } }
      )
    );

    setTestCookie(ADMIN_COOKIE_NAME, createAdminCookieConfig().value);
    const prevRefundCalls = stripeRefundCreateCalls.length;
    const [admA, admB] = await Promise.all([
      reviewAdminPayment(
        new NextRequest(`https://www.hero-direct.ca/api/admin/payments/${p3Order.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ decision: "refund", amountCadCents: 5000, creditsToDeduct: 2 }),
        }),
        { params: Promise.resolve({ id: p3Order.id }) }
      ),
      reviewAdminPayment(
        new NextRequest(`https://www.hero-direct.ca/api/admin/payments/${p3Order.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ decision: "refund", amountCadCents: 5000, creditsToDeduct: 2 }),
        }),
        { params: Promise.resolve({ id: p3Order.id }) }
      ),
    ]);
    const admStatuses = [admA.status, admB.status].sort();
    assert.deepEqual(admStatuses, [200, 409]);
    assert.equal(stripeRefundCreateCalls.length, prevRefundCalls + 1);
  });

  it("10. Complete dispute lifecycle tracks created/withdrawn/updated/closed(won & lost) separately from refunds", async () => {
    // Won dispute lifecycle on pro-4
    const p4Co = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-4",
        "Hero Pro 4",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const { order: wonOrder } = (await p4Co.json()) as { order: { id: string } };
    const sWon = mockSessions.get("cs_test_1")!;
    sWon.payment_status = "paid";
    sWon.amount_total = 10000;
    sWon.currency = "cad";
    await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-4",
        "Hero Pro 4",
        { method: "POST", body: { sessionId: "cs_test_1" } }
      )
    );
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 4);

    // 1. charge.dispute.created -> status 'disputed', holds 4 credits, paymentRefunds stays untouched
    const createdRes = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_disp_created_won",
        type: "charge.dispute.created",
        data: {
          object: {
            id: "dp_won_1",
            charge: "ch_pi_test_1",
            payment_intent: "pi_test_1",
            amount: 10000,
            status: "needs_response",
            reason: "product_not_received",
          },
        },
      })
    );
    assert.equal(createdRes.status, 200);
    assert.equal(state.paymentRefunds.length, 0);
    let updatedWon = await getPaymentOrderByIdFromDb({ orderId: wonOrder.id });
    assert.equal(updatedWon?.status, "disputed");
    assert.equal(updatedWon?.disputeStatus, "needs_response");
    assert.equal(updatedWon?.disputeCreditsHeld, 4);
    assert.equal(updatedWon?.refundedAmountCadCents, 0);
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 0);

    // 2. funds_withdrawn & updated must not double-deduct
    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_disp_withdrawn_won",
        type: "charge.dispute.funds_withdrawn",
        data: {
          object: {
            id: "dp_won_1",
            payment_intent: "pi_test_1",
            amount: 10000,
            status: "under_review",
            reason: "product_not_received",
          },
        },
      })
    );
    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_disp_updated_won",
        type: "charge.dispute.updated",
        data: {
          object: {
            id: "dp_won_1",
            payment_intent: "pi_test_1",
            amount: 10000,
            status: "under_review",
            reason: "product_not_received",
          },
        },
      })
    );
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 0);

    // 3. charge.dispute.closed (won) -> restores held 4 credits & returns order status to 'paid'
    const wonClosedRes = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_disp_closed_won",
        type: "charge.dispute.closed",
        data: {
          object: {
            id: "dp_won_1",
            payment_intent: "pi_test_1",
            amount: 10000,
            status: "won",
            reason: "product_not_received",
          },
        },
      })
    );
    assert.equal(wonClosedRes.status, 200);
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 4);
    updatedWon = await getPaymentOrderByIdFromDb({ orderId: wonOrder.id });
    assert.equal(updatedWon?.status, "paid");
    assert.equal(updatedWon?.disputeStatus, "won");
    assert.equal(updatedWon?.disputeCreditsHeld, 0);

    // Lost dispute lifecycle on pro-5
    const p5Co = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-5",
        "Hero Pro 5",
        { method: "POST", body: { packId: "pack_single", paymentMethod: "debit_card" } }
      )
    );
    const { order: lostOrder } = (await p5Co.json()) as { order: { id: string } };
    const sLost = mockSessions.get("cs_test_2")!;
    sLost.payment_status = "paid";
    sLost.amount_total = 2500;
    sLost.currency = "cad";
    await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-5",
        "Hero Pro 5",
        { method: "POST", body: { sessionId: "cs_test_2" } }
      )
    );
    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_disp_created_lost",
        type: "charge.dispute.created",
        data: {
          object: {
            id: "dp_lost_1",
            payment_intent: "pi_test_2",
            amount: 2500,
            status: "needs_response",
            reason: "fraudulent",
          },
        },
      })
    );
    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_disp_closed_lost",
        type: "charge.dispute.closed",
        data: {
          object: {
            id: "dp_lost_1",
            payment_intent: "pi_test_2",
            amount: 2500,
            status: "lost",
            reason: "fraudulent",
          },
        },
      })
    );
    const updatedLost = await getPaymentOrderByIdFromDb({ orderId: lostOrder.id });
    assert.equal(updatedLost?.status, "disputed");
    assert.equal(updatedLost?.disputeStatus, "lost");
    assert.equal(state.contractors.get("pro-5")!.lead_credits, 0);
  });

  it("11. Canonical redirect allowlist and non-fatal notification failure handling work cleanly", async () => {
    // A) Canonical redirect allowlist validation
    assert.equal(
      resolveSafeReturnOrigin("https://www.hero-direct.ca/heroes"),
      "https://www.hero-direct.ca"
    );
    assert.equal(
      resolveSafeReturnOrigin("https://hero-direct.ca/heroes"),
      "https://hero-direct.ca"
    );
    assert.equal(
      resolveSafeReturnOrigin("http://www.hero-direct.ca"),
      "https://www.hero-direct.ca"
    );
    assert.equal(
      resolveSafeReturnOrigin("https://user:pass@www.hero-direct.ca"),
      "https://www.hero-direct.ca"
    );
    assert.equal(
      resolveSafeReturnOrigin("https://www.hero-direct.ca.attacker.example"),
      "https://www.hero-direct.ca"
    );

    const prevNodeEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    assert.equal(
      resolveSafeReturnOrigin("http://localhost:3000"),
      "https://www.hero-direct.ca"
    );
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;

    // B) Notification failure during confirm NEVER reports a paid Stripe checkout as failed
    const c1 = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { packId: "pack_single", paymentMethod: "credit_card" } }
      )
    );
    assert.equal(c1.status, 200);
    const s1 = mockSessions.get("cs_test_1")!;
    s1.payment_status = "paid";
    s1.amount_total = 2500;
    s1.currency = "cad";

    state.failNextNotificationInsert = true;
    const confirmWithBrokenEmail = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { sessionId: "cs_test_1" } }
      )
    );
    assert.equal(confirmWithBrokenEmail.status, 200);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 1);

    // C) Notification failure during webhook NEVER returns 500 or leaves payment unacknowledged
    const c2 = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-2",
        "Hero Pro 2",
        { method: "POST", body: { packId: "pack_single", paymentMethod: "debit_card" } }
      )
    );
    assert.equal(c2.status, 200);
    const s2 = mockSessions.get("cs_test_2")!;
    s2.payment_status = "paid";
    s2.amount_total = 2500;
    s2.currency = "cad";

    state.failNextNotificationInsert = true;
    const webhookWithBrokenEmail = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_broken_email_webhook",
        type: "checkout.session.completed",
        data: { object: s2 },
      })
    );
    assert.equal(webhookWithBrokenEmail.status, 200);
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 1);
    assert.equal(state.stripeWebhookEvents.has("evt_broken_email_webhook"), true);
  });

  it("12. HD-001: PaymentIntent uniqueness blocks binding the same stripe_payment_intent_id across different orders", async () => {
    const o1Res = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { packId: "pack_single", paymentMethod: "credit_card" } }
      )
    );
    const { order: order1 } = (await o1Res.json()) as { order: { id: string } };
    const s1 = mockSessions.get("cs_test_1")!;
    s1.payment_status = "paid";
    s1.amount_total = 2500;
    s1.currency = "cad";

    const okRes = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { sessionId: "cs_test_1" } }
      )
    );
    assert.equal(okRes.status, 200);
    assert.equal(state.paymentOrders.get(order1.id)!.stripe_payment_intent_id, "pi_test_1");

    // Second order cannot be confirmed or bound with already-bound pi_test_1
    const o2Res = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-2",
        "Hero Pro 2",
        { method: "POST", body: { packId: "pack_single", paymentMethod: "credit_card" } }
      )
    );
    assert.equal(o2Res.status, 200);
    const s2 = mockSessions.get("cs_test_2")!;
    s2.payment_status = "paid";
    s2.amount_total = 2500;
    s2.currency = "cad";
    s2.payment_intent = "pi_test_1";

    const dupPiConfirm = await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-2",
        "Hero Pro 2",
        { method: "POST", body: { sessionId: "cs_test_2" } }
      )
    );
    assert.equal(dupPiConfirm.status, 409);
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 0);
  });

  it("13. HD-002: Tracks refund credit shortfalls, protects pending refund credits, and recovers deficit on future top-up", async () => {
    const c1 = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-3",
        "Hero Pro 3",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const { order: starterOrder } = (await c1.json()) as { order: { id: string } };
    const s1 = mockSessions.get("cs_test_1")!;
    s1.payment_status = "paid";
    s1.amount_total = 10000;
    s1.currency = "cad";
    await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-3",
        "Hero Pro 3",
        { method: "POST", body: { sessionId: "cs_test_1" } }
      )
    );
    assert.equal(state.contractors.get("pro-3")!.lead_credits, 4);

    // Pro requests partial refund for 2 credits -> reserves those 2 credits while refund_requested
    const reqRes = await requestRefundRoute(
      makeContractorRequest(
        `https://www.hero-direct.ca/api/payments/${starterOrder.id}/refund`,
        "pro-3",
        "Hero Pro 3",
        { method: "POST", body: { amountCadCents: 5000, creditsToReturn: 2, reason: "Test reserve" } }
      ),
      { params: Promise.resolve({ id: starterOrder.id }) }
    );
    assert.equal(reqRes.status, 200);

    // Spend the 2 unreserved credits -> succeeds, leaving 2 credits reserved
    state.leads.set("lead-2", { ...state.leads.get("lead-1")!, id: "lead-2" });
    state.leads.set("lead-3", { ...state.leads.get("lead-1")!, id: "lead-3" });
    assert.equal((await claimLeadSlotInDb("lead-1", "pro-3")).status, "ok");
    assert.equal((await claimLeadSlotInDb("lead-2", "pro-3")).status, "ok");
    // 3rd claim tries to spend the 2 credits reserved for pending refund -> blocked!
    const blockedReservedClaim = await claimLeadSlotInDb("lead-3", "pro-3");
    assert.equal(blockedReservedClaim.status, "insufficient_credits");

    // Simulate external full refund via Stripe Dashboard when only 2 credits remain (2-credit shortfall)
    mockRefundList.push({
      id: "re_shortfall_1",
      amount: 10000,
      status: "succeeded",
      reason: "requested_by_customer",
      created: 1700000500,
    });
    const whRefund = await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_shortfall_refund_1",
        type: "charge.refunded",
        data: {
          object: {
            id: "ch_pi_test_1",
            payment_intent: "pi_test_1",
            amount_refunded: 10000,
          },
        },
      })
    );
    assert.equal(whRefund.status, 200);
    assert.equal(state.contractors.get("pro-3")!.lead_credits, 0);
    assert.equal(state.contractors.get("pro-3")!.credit_deficit, 2);
    assert.equal(state.paymentRefunds[0].credits_deducted, 2);
    assert.equal(state.paymentRefunds[0].credit_shortfall, 2);
    const updatedOrder = await getPaymentOrderByIdFromDb({ orderId: starterOrder.id });
    assert.equal(updatedOrder?.shortfallCredits, 2);
    assert.equal(updatedOrder?.refundedCredits, 4);

    // When Pro purchases another 4-credit Starter Pack, 2 deficit credits are clawed back automatically
    const topupRes = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-3",
        "Hero Pro 3",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "debit_card" } }
      )
    );
    assert.equal(topupRes.status, 200);
    const s2 = mockSessions.get("cs_test_2")!;
    s2.payment_status = "paid";
    s2.amount_total = 10000;
    s2.currency = "cad";
    await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-3",
        "Hero Pro 3",
        { method: "POST", body: { sessionId: "cs_test_2" } }
      )
    );
    assert.equal(state.contractors.get("pro-3")!.credit_deficit, 0);
    assert.equal(state.contractors.get("pro-3")!.lead_credits, 2);
  });

  it("14. HD-003: Out-of-order Stripe dispute webhooks preserve terminal states, timestamps, and accurate credit balances", async () => {
    // Case A: closed (won, created: 2000) arrives BEFORE created (1000), funds_withdrawn (1100), updated (1200)
    await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-4",
        "Hero Pro 4",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const sWon = mockSessions.get("cs_test_1")!;
    sWon.payment_status = "paid";
    sWon.amount_total = 10000;
    sWon.currency = "cad";
    await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-4",
        "Hero Pro 4",
        { method: "POST", body: { sessionId: "cs_test_1" } }
      )
    );
    const wonOrderId = sWon.metadata!.orderId;

    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_ooo_won_closed",
        type: "charge.dispute.closed",
        created: 2000,
        data: {
          object: {
            id: "dp_ooo_won",
            payment_intent: "pi_test_1",
            amount: 10000,
            status: "won",
            reason: "general",
          },
        },
      })
    );
    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_ooo_won_created",
        type: "charge.dispute.created",
        created: 1000,
        data: {
          object: {
            id: "dp_ooo_won",
            payment_intent: "pi_test_1",
            amount: 10000,
            status: "needs_response",
            reason: "general",
          },
        },
      })
    );
    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_ooo_won_withdrawn",
        type: "charge.dispute.funds_withdrawn",
        created: 1100,
        data: {
          object: {
            id: "dp_ooo_won",
            payment_intent: "pi_test_1",
            amount: 10000,
            status: "under_review",
            reason: "general",
          },
        },
      })
    );

    const wonAfterLate = await getPaymentOrderByIdFromDb({ orderId: wonOrderId });
    assert.equal(wonAfterLate?.status, "paid");
    assert.equal(wonAfterLate?.disputeStatus, "won");
    assert.equal(wonAfterLate?.disputeCreditsHeld, 0);
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 4);
    assert.equal(state.paymentDisputes.get("dp_ooo_won")?.status, "won");

    // Case B: closed (lost, created: 2000) arrives BEFORE created (1000) & updated (1200)
    await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-5",
        "Hero Pro 5",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "debit_card" } }
      )
    );
    const sLost = mockSessions.get("cs_test_2")!;
    sLost.payment_status = "paid";
    sLost.amount_total = 10000;
    sLost.currency = "cad";
    await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-5",
        "Hero Pro 5",
        { method: "POST", body: { sessionId: "cs_test_2" } }
      )
    );
    const lostOrderId = sLost.metadata!.orderId;

    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_ooo_lost_closed",
        type: "charge.dispute.closed",
        created: 2000,
        data: {
          object: {
            id: "dp_ooo_lost",
            payment_intent: "pi_test_2",
            amount: 10000,
            status: "lost",
            reason: "fraudulent",
          },
        },
      })
    );
    assert.equal(state.contractors.get("pro-5")!.lead_credits, 0);

    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_ooo_lost_created",
        type: "charge.dispute.created",
        created: 1000,
        data: {
          object: {
            id: "dp_ooo_lost",
            payment_intent: "pi_test_2",
            amount: 10000,
            status: "needs_response",
            reason: "fraudulent",
          },
        },
      })
    );
    const lostAfterLate = await getPaymentOrderByIdFromDb({ orderId: lostOrderId });
    assert.equal(lostAfterLate?.status, "disputed");
    assert.equal(lostAfterLate?.disputeStatus, "lost");
    assert.equal(lostAfterLate?.disputeCreditsHeld, 4);
    assert.equal(state.contractors.get("pro-5")!.lead_credits, 0);
    assert.equal(state.paymentDisputes.get("dp_ooo_lost")?.status, "lost");

    // Case C: Non-terminal stale updated (created: 120) arriving AFTER newer updated (created: 150) does not regress status
    await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { packId: "pack_single", paymentMethod: "credit_card" } }
      )
    );
    const sStale = mockSessions.get("cs_test_3")!;
    sStale.payment_status = "paid";
    sStale.amount_total = 2500;
    sStale.currency = "cad";
    await confirmStripeRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/stripe/confirm",
        "pro-1",
        "Hero Pro 1",
        { method: "POST", body: { sessionId: "cs_test_3" } }
      )
    );
    const staleOrderId = sStale.metadata!.orderId;

    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_stale_newer",
        type: "charge.dispute.updated",
        created: 150,
        data: {
          object: {
            id: "dp_stale_1",
            payment_intent: "pi_test_3",
            amount: 2500,
            status: "under_review",
            reason: "fraudulent",
          },
        },
      })
    );
    await stripeWebhookRoute(
      buildSignedWebhookRequest({
        id: "evt_stale_older",
        type: "charge.dispute.updated",
        created: 120,
        data: {
          object: {
            id: "dp_stale_1",
            payment_intent: "pi_test_3",
            amount: 2500,
            status: "needs_response",
            reason: "fraudulent",
          },
        },
      })
    );
    const staleOrder = await getPaymentOrderByIdFromDb({ orderId: staleOrderId });
    assert.equal(staleOrder?.disputeStatus, "under_review");
    assert.equal(state.paymentDisputes.get("dp_stale_1")?.status, "under_review");
  });

  it("15. P0 Lead Claim Atomicity: same-pro duplicate claim race and 1-credit multi-lead fanout serialize without double deduction", async () => {
    // A) Same contractor with 5 credits fires 5 simultaneous claim requests for lead-1
    state.contractors.get("pro-1")!.lead_credits = 5;
    const sameLeadRace = await Promise.all(
      [1, 2, 3, 4, 5].map(() =>
        claimLeadRoute(
          makeContractorRequest(
            "https://www.hero-direct.ca/api/leads/lead-1/claim",
            "pro-1",
            "Hero Pro 1",
            { method: "POST" }
          ),
          { params: Promise.resolve({ id: "lead-1" }) }
        )
      )
    );
    const sameStatuses = sameLeadRace.map((r) => r.status);
    assert.equal(sameStatuses.filter((s) => s === 200).length, 1);
    assert.equal(sameStatuses.filter((s) => s === 409).length, 4);
    assert.equal(state.contractors.get("pro-1")!.lead_credits, 4);
    assert.equal(
      state.leadClaims.filter((c) => c.lead_id === "lead-1" && c.contractor_id === "pro-1")
        .length,
      1
    );

    // B) Contractor pro-2 with strictly 1 credit races across 5 distinct leads simultaneously
    state.contractors.get("pro-2")!.lead_credits = 1;
    const fanoutLeadIds = ["lead-f1", "lead-f2", "lead-f3", "lead-f4", "lead-f5"];
    for (const lid of fanoutLeadIds) {
      state.leads.set(lid, { ...state.leads.get("lead-1")!, id: lid });
    }
    const fanoutRace = await Promise.all(
      fanoutLeadIds.map((lid) =>
        claimLeadRoute(
          makeContractorRequest(
            `https://www.hero-direct.ca/api/leads/${lid}/claim`,
            "pro-2",
            "Hero Pro 2",
            { method: "POST" }
          ),
          { params: Promise.resolve({ id: lid }) }
        )
      )
    );
    const fanoutStatuses = fanoutRace.map((r) => r.status);
    assert.equal(fanoutStatuses.filter((s) => s === 200).length, 1);
    assert.equal(fanoutStatuses.filter((s) => s === 402).length, 4);
    assert.equal(state.contractors.get("pro-2")!.lead_credits, 0);
    assert.equal(
      state.leadClaims.filter((c) => c.contractor_id === "pro-2").length,
      1
    );
  });

  it("16. P1 Stripe Webhook Concurrency: parallel interleaved created/withdrawn/closed(won) dispute webhooks converge cleanly", async () => {
    const co = await createCheckoutRoute(
      makeContractorRequest(
        "https://www.hero-direct.ca/api/payments/checkout",
        "pro-4",
        "Hero Pro 4",
        { method: "POST", body: { packId: "pack_starter", paymentMethod: "credit_card" } }
      )
    );
    const { order } = (await co.json()) as { order: { id: string } };
    const session = mockSessions.get("cs_test_1")!;
    session.payment_status = "paid";
    session.amount_total = 10000;
    session.currency = "cad";

    // Race confirm + checkout.session.completed + async duplicate checkout.session.completed simultaneously
    const settleRace = await Promise.all([
      confirmStripeRoute(
        makeContractorRequest(
          "https://www.hero-direct.ca/api/payments/stripe/confirm",
          "pro-4",
          "Hero Pro 4",
          { method: "POST", body: { sessionId: "cs_test_1" } }
        )
      ),
      stripeWebhookRoute(
        buildSignedWebhookRequest({
          id: "evt_conc_paid_a",
          type: "checkout.session.completed",
          data: { object: session },
        })
      ),
      stripeWebhookRoute(
        buildSignedWebhookRequest({
          id: "evt_conc_paid_a",
          type: "checkout.session.completed",
          data: { object: session },
        })
      ),
    ]);
    for (const r of settleRace) {
      assert.equal(r.status, 200);
    }
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 4);

    // Fire created, funds_withdrawn, and closed(won) simultaneously in parallel
    const disputeRace = await Promise.all([
      stripeWebhookRoute(
        buildSignedWebhookRequest({
          id: "evt_conc_disp_created",
          type: "charge.dispute.created",
          created: 1000,
          data: {
            object: {
              id: "dp_conc_1",
              payment_intent: "pi_test_1",
              amount: 10000,
              status: "needs_response",
              reason: "general",
            },
          },
        })
      ),
      stripeWebhookRoute(
        buildSignedWebhookRequest({
          id: "evt_conc_disp_withdrawn",
          type: "charge.dispute.funds_withdrawn",
          created: 1100,
          data: {
            object: {
              id: "dp_conc_1",
              payment_intent: "pi_test_1",
              amount: 10000,
              status: "under_review",
              reason: "general",
            },
          },
        })
      ),
      stripeWebhookRoute(
        buildSignedWebhookRequest({
          id: "evt_conc_disp_won",
          type: "charge.dispute.closed",
          created: 2000,
          data: {
            object: {
              id: "dp_conc_1",
              payment_intent: "pi_test_1",
              amount: 10000,
              status: "won",
              reason: "general",
            },
          },
        })
      ),
    ]);
    for (const r of disputeRace) {
      assert.equal(r.status, 200);
    }

    const settledOrder = await getPaymentOrderByIdFromDb({ orderId: order.id });
    assert.equal(settledOrder?.status, "paid");
    assert.equal(settledOrder?.disputeStatus, "won");
    assert.equal(settledOrder?.disputeCreditsHeld, 0);
    assert.equal(state.contractors.get("pro-4")!.lead_credits, 4);
    assert.equal(state.paymentDisputes.get("dp_conc_1")?.status, "won");
  });
});
