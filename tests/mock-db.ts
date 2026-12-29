import type { NeonQueryFunction } from "@neondatabase/serverless";

export interface MockContractor {
  id: string;
  business_name: string;
  city: string;
  rating: number;
  review_count: number;
  years_in_gta: number;
  credential_badge: string;
  eta_text: string;
  service_slugs: string[];
  regions: string[];
  status: string;
  access_code: string;
  dispatch_email: string;
  dispatch_phone: string;
  lead_credits: number;
  credit_deficit?: number;
  is_demo: boolean;
}

export interface MockLead {
  id: string;
  created_at: string;
  service_slug: string;
  service_name: string;
  sub_task: string;
  city_slug: string;
  city_name: string;
  region: string;
  postal_code: string;
  property_type: string;
  urgency: string;
  budget_range: string;
  notes: string;
  homeowner_name: string;
  homeowner_phone: string;
  homeowner_email: string;
  contact_method: string;
  casl_consent: boolean;
  max_cap: number;
  quality_score: number;
  is_demo: boolean;
}

export interface MockLeadClaim {
  id: number;
  lead_id: string;
  contractor_id: string;
  claimed_at: string;
}

export interface MockPaymentOrder {
  id: string;
  contractor_id: string;
  pack_id: string;
  pack_name: string;
  credits: number;
  amount_cad_cents: number;
  payment_method: string;
  reference_code: string;
  status: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  payer_reference: string;
  notes: string;
  refunded_amount_cad_cents: number;
  refunded_credits: number;
  shortfall_credits?: number;
  requested_refund_cad_cents: number;
  requested_refund_credits: number;
  refund_reason: string;
  stripe_refund_id: string | null;
  refunded_at: string | null;
  dispute_id: string | null;
  dispute_status: string;
  disputed_amount_cad_cents: number;
  dispute_credits_held: number;
  dispute_reason: string;
  disputed_at: string | null;
  dispute_closed_at: string | null;
  refund_lock_token: string | null;
  refund_lock_until: number | null;
  created_at: string;
  paid_at: string | null;
}

export interface MockPaymentRefund {
  id: string;
  order_id: string;
  stripe_refund_id: string | null;
  amount_cad_cents: number;
  credits_deducted: number;
  credit_shortfall: number;
  source: string;
  reason: string;
  created_at: string;
}

export interface MockPaymentDispute {
  id: string;
  order_id: string;
  stripe_dispute_id: string;
  charge_id: string;
  amount_cad_cents: number;
  credits_held: number;
  credit_shortfall: number;
  status: string;
  reason: string;
  funds_withdrawn: boolean;
  last_event_created: number;
  last_action: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
}

export interface MockState {
  contractors: Map<string, MockContractor>;
  leads: Map<string, MockLead>;
  leadClaims: MockLeadClaim[];
  nextClaimId: number;
  paymentOrders: Map<string, MockPaymentOrder>;
  paymentRefunds: MockPaymentRefund[];
  paymentDisputes: Map<string, MockPaymentDispute>;
  stripeWebhookEvents: Map<string, { event_id: string; event_type: string }>;
  notifications: unknown[];
  failNextNotificationInsert?: boolean;
}

export function createMockState(): MockState {
  return {
    contractors: new Map(),
    leads: new Map(),
    leadClaims: [],
    nextClaimId: 1,
    paymentOrders: new Map(),
    paymentRefunds: [],
    paymentDisputes: new Map(),
    stripeWebhookEvents: new Map(),
    notifications: [],
  };
}

function normalizeSql(strings: TemplateStringsArray): string {
  return strings.join(" __PARAM__ ").replace(/\s+/g, " ").trim();
}

export function createMockSql(state: MockState) {
  const locks = new Map<string, Promise<void>>();

  async function withLock<T>(keys: string[], fn: () => Promise<T> | T): Promise<T> {
    const sorted = [...new Set(keys)].sort();
    async function acquire(index: number): Promise<T> {
      if (index >= sorted.length) {
        return fn();
      }
      const key = sorted[index];
      const prev = locks.get(key) ?? Promise.resolve();
      let release!: () => void;
      const next = new Promise<void>((resolve) => {
        release = resolve;
      });
      locks.set(key, prev.then(() => next));
      await prev;
      try {
        return await acquire(index + 1);
      } finally {
        release();
      }
    }
    return acquire(0);
  }

  function joinOrderRow(order: MockPaymentOrder) {
    const c = state.contractors.get(order.contractor_id);
    return {
      ...order,
      business_name: c?.business_name ?? "Unknown",
      dispatch_email: c?.dispatch_email ?? "",
    };
  }

  const sqlTag = async (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<unknown[]> => {
    const q = normalizeSql(strings);

    // Schema DDL & Trigger statements
    if (
      q.startsWith("CREATE TABLE") ||
      q.startsWith("CREATE UNIQUE INDEX") ||
      q.startsWith("CREATE INDEX") ||
      q.startsWith("CREATE OR REPLACE FUNCTION") ||
      q.startsWith("CREATE TRIGGER") ||
      q.startsWith("DROP TRIGGER") ||
      q.startsWith("ALTER TABLE") ||
      q.startsWith("DO $$")
    ) {
      return [];
    }

    if (q.startsWith("SELECT COUNT(*)::int AS count FROM contractors")) {
      return [{ count: state.contractors.size }];
    }
    if (q.startsWith("SELECT id FROM contractors WHERE access_code = ''")) {
      return [];
    }
    if (q.startsWith("SELECT COUNT(*)::int AS count FROM leads")) {
      return [{ count: state.leads.size }];
    }

    // Active verified contractor check
    if (
      q.includes("SELECT id, business_name, dispatch_email, lead_credits FROM contractors") &&
      q.includes("status = 'verified'")
    ) {
      const contractorId = String(values[0]);
      const c = state.contractors.get(contractorId);
      if (!c || c.status !== "verified") return [];
      return [
        {
          id: c.id,
          business_name: c.business_name,
          dispatch_email: c.dispatch_email,
          lead_credits: c.lead_credits,
        },
      ];
    }

    if (
      q.includes("AS reserved_refund_credits") &&
      q.includes("FROM contractors c")
    ) {
      const contractorId = String(values[0]);
      const c = state.contractors.get(contractorId);
      if (!c || c.status !== "verified") return [];
      const reserved = Array.from(state.paymentOrders.values())
        .filter((po) => po.contractor_id === c.id && po.status === "refund_requested")
        .reduce((sum, po) => sum + Number(po.requested_refund_credits ?? 0), 0);
      return [
        {
          id: c.id,
          business_name: c.business_name,
          lead_credits: c.lead_credits,
          reserved_refund_credits: reserved,
        },
      ];
    }

    if (
      q.includes("SELECT id, business_name, lead_credits FROM contractors") &&
      q.includes("status = 'verified'")
    ) {
      const contractorId = String(values[0]);
      const c = state.contractors.get(contractorId);
      if (!c || c.status !== "verified") return [];
      return [
        {
          id: c.id,
          business_name: c.business_name,
          lead_credits: c.lead_credits,
        },
      ];
    }

    if (q.startsWith("SELECT lead_credits FROM contractors WHERE id =")) {
      const contractorId = String(values[0]);
      const c = state.contractors.get(contractorId);
      return c ? [{ lead_credits: c.lead_credits }] : [];
    }

    // Leads & Claims
    if (q.startsWith("SELECT id, service_slug, region, max_cap FROM leads WHERE id =")) {
      const lead = state.leads.get(String(values[0]));
      return lead
        ? [
            {
              id: lead.id,
              service_slug: lead.service_slug,
              region: lead.region,
              max_cap: lead.max_cap,
            },
          ]
        : [];
    }

    if (q.startsWith("SELECT id, homeowner_name, homeowner_phone")) {
      const lead = state.leads.get(String(values[0]));
      return lead ? [lead] : [];
    }

    if (q.startsWith("SELECT contractor_id FROM lead_claims WHERE lead_id =")) {
      const leadId = String(values[0]);
      await new Promise((r) => setTimeout(r, 2));
      return state.leadClaims
        .filter((cl) => cl.lead_id === leadId)
        .map((cl) => ({ contractor_id: cl.contractor_id }));
    }

    if (q.includes("WITH claim_insert AS")) {
      const leadId = String(values[0]);
      const contractorId = String(values[2]);
      const lead = state.leads.get(leadId);
      const contractor = state.contractors.get(contractorId);
      if (!lead || !contractor || contractor.status !== "verified") return [];
      const reserved = Array.from(state.paymentOrders.values())
        .filter((po) => po.contractor_id === contractor.id && po.status === "refund_requested")
        .reduce((sum, po) => sum + Number(po.requested_refund_credits ?? 0), 0);
      if (contractor.lead_credits - reserved < 1 || contractor.lead_credits < 1) return [];
      const alreadyClaimed = state.leadClaims.some(
        (cl) => cl.lead_id === leadId && cl.contractor_id === contractorId
      );
      if (alreadyClaimed) return [];
      const claimCount = state.leadClaims.filter(
        (cl) => cl.lead_id === leadId
      ).length;
      const effectiveCap = Math.min(lead.max_cap, 3);
      if (claimCount >= effectiveCap) return [];

      state.leadClaims.push({
        id: state.nextClaimId++,
        lead_id: leadId,
        contractor_id: contractorId,
        claimed_at: new Date().toISOString(),
      });
      contractor.lead_credits -= 1;
      return [{ lead_credits: contractor.lead_credits }];
    }

    if (q.includes("FROM leads") && q.startsWith("SELECT *")) {
      return Array.from(state.leads.values());
    }

    if (q.includes("FROM lead_claims lc JOIN contractors c")) {
      return state.leadClaims.map((cl) => {
        const c = state.contractors.get(cl.contractor_id);
        return {
          lead_id: cl.lead_id,
          contractor_id: cl.contractor_id,
          business_name: c?.business_name ?? "Hero Pro",
          claimed_at: cl.claimed_at,
        };
      });
    }

    // Recent pending checkout rate-limit count
    if (
      q.includes("SELECT COUNT(*)::int AS count FROM payment_orders") &&
      q.includes("pending_checkout")
    ) {
      const contractorId = String(values[0]);
      const withinMins = Number(values[1] ?? 15);
      const cutoff = Date.now() - withinMins * 60 * 1000;
      const count = Array.from(state.paymentOrders.values()).filter(
        (po) =>
          po.contractor_id === contractorId &&
          (po.status === "pending_checkout" ||
            po.status === "pending_verification") &&
          Date.parse(po.created_at) > cutoff
      ).length;
      return [{ count }];
    }

    // Insert payment_order
    if (q.startsWith("INSERT INTO payment_orders")) {
      const [
        id,
        contractor_id,
        pack_id,
        pack_name,
        credits,
        amount_cad_cents,
        payment_method,
        reference_code,
        status,
        payer_reference,
        notes,
      ] = values;
      for (const po of state.paymentOrders.values()) {
        if (po.reference_code === String(reference_code)) {
          throw new Error("duplicate key value violates unique constraint idx_payment_orders_reference_code");
        }
      }
      state.paymentOrders.set(String(id), {
        id: String(id),
        contractor_id: String(contractor_id),
        pack_id: String(pack_id),
        pack_name: String(pack_name),
        credits: Number(credits),
        amount_cad_cents: Number(amount_cad_cents),
        payment_method: String(payment_method),
        reference_code: String(reference_code),
        status: String(status),
        stripe_session_id: null,
        stripe_payment_intent_id: null,
        payer_reference: String(payer_reference ?? ""),
        notes: String(notes ?? ""),
        refunded_amount_cad_cents: 0,
        refunded_credits: 0,
        shortfall_credits: 0,
        requested_refund_cad_cents: 0,
        requested_refund_credits: 0,
        refund_reason: "",
        stripe_refund_id: null,
        refunded_at: null,
        dispute_id: null,
        dispute_status: "",
        disputed_amount_cad_cents: 0,
        dispute_credits_held: 0,
        dispute_reason: "",
        disputed_at: null,
        dispute_closed_at: null,
        refund_lock_token: null,
        refund_lock_until: null,
        created_at: new Date().toISOString(),
        paid_at: null,
      });
      return [];
    }

    // Attach stripe_session_id with binding guard
    if (q.startsWith("UPDATE payment_orders SET stripe_session_id =")) {
      const sessionId = String(values[0]);
      const orderId = String(values[1]);
      for (const po of state.paymentOrders.values()) {
        if (po.stripe_session_id === sessionId && po.id !== orderId) {
          throw new Error("duplicate key value violates unique constraint idx_payment_orders_stripe_session");
        }
      }
      const order = state.paymentOrders.get(orderId);
      if (
        order &&
        order.status === "pending_checkout" &&
        (order.stripe_session_id === null || order.stripe_session_id === sessionId)
      ) {
        order.stripe_session_id = sessionId;
        return [{ id: order.id }];
      }
      return [];
    }

    // Admin refund lock acquire / release
    if (q.startsWith("UPDATE payment_orders SET refund_lock_token =")) {
      const token = values[0];
      if (token === null) {
        const orderId = String(values[1]);
        const expectedToken = String(values[2]);
        const po = state.paymentOrders.get(orderId);
        if (po && po.refund_lock_token === expectedToken) {
          po.refund_lock_token = null;
          po.refund_lock_until = null;
        }
        return [];
      }
      const orderId = String(values[1]);
      const po = state.paymentOrders.get(orderId);
      const now = Date.now();
      if (
        po &&
        (po.status === "paid" ||
          po.status === "refund_requested" ||
          po.status === "partially_refunded") &&
        (po.refund_lock_until === null || po.refund_lock_until < now)
      ) {
        po.refund_lock_token = String(token);
        po.refund_lock_until = now + 60_000;
        return [{ id: po.id }];
      }
      return [];
    }

    // Cancel pending_checkout order
    if (
      q.startsWith("UPDATE payment_orders SET status = 'cancelled'") &&
      q.includes("pending_checkout")
    ) {
      const cleanReason = String(values[0] ?? "");
      const orderId = String(values[2]);
      const po = state.paymentOrders.get(orderId);
      if (po && po.status === "pending_checkout") {
        po.status = "cancelled";
        if (cleanReason !== "") po.notes = cleanReason;
        return [{ id: po.id }];
      }
      return [];
    }

    // Reconcile pending/expired/failed inside webhook txn
    if (
      q.includes("WITH ins_evt AS") &&
      q.includes("upd_order AS") &&
      !q.includes("upsert_dispute AS")
    ) {
      const [evtId, evtType, cleanReason, , orderId] = values;
      const already = state.stripeWebhookEvents.has(String(evtId));
      if (!already) {
        state.stripeWebhookEvents.set(String(evtId), {
          event_id: String(evtId),
          event_type: String(evtType),
        });
      }
      const po = state.paymentOrders.get(String(orderId));
      let cancelled = false;
      if (!already && po && po.status === "pending_checkout") {
        po.status = "cancelled";
        if (String(cleanReason ?? "") !== "") po.notes = String(cleanReason);
        cancelled = true;
      }
      return [{ recorded: !already, cancelled }];
    }

    // Reject order
    if (q.startsWith("UPDATE payment_orders SET status = 'rejected'")) {
      const cleanReason = String(values[0] ?? "");
      const orderId = String(values[2]);
      const po = state.paymentOrders.get(orderId);
      if (
        po &&
        (po.status === "pending_checkout" || po.status === "pending_verification")
      ) {
        po.status = "rejected";
        if (cleanReason !== "") po.notes = cleanReason;
        return [{ id: po.id }];
      }
      return [];
    }

    // Webhook event dedup queries
    if (q.startsWith("SELECT event_id FROM stripe_webhook_events WHERE event_id =")) {
      const eventId = String(values[0]);
      return state.stripeWebhookEvents.has(eventId)
        ? [{ event_id: eventId }]
        : [];
    }
    if (q.startsWith("INSERT INTO stripe_webhook_events")) {
      const eventId = String(values[0]);
      const eventType = String(values[1]);
      if (state.stripeWebhookEvents.has(eventId)) return [];
      state.stripeWebhookEvents.set(eventId, {
        event_id: eventId,
        event_type: eventType,
      });
      return [{ event_id: eventId }];
    }

    // Select payment_order with contractor join variants
    if (
      !q.startsWith("WITH ") &&
      q.includes("FROM payment_orders po JOIN contractors c ON c.id = po.contractor_id") &&
      q.includes("LIMIT 1")
    ) {
      const key = String(values[0]);
      const bySession = q.includes("WHERE po.stripe_session_id =");
      const byPi = q.includes("WHERE po.stripe_payment_intent_id =");
      const order = bySession
        ? Array.from(state.paymentOrders.values()).find(
            (po) => po.stripe_session_id === key
          )
        : byPi
        ? Array.from(state.paymentOrders.values()).find(
            (po) => po.stripe_payment_intent_id === key
          )
        : state.paymentOrders.get(key);
      if (!order) return [];
      const c = state.contractors.get(order.contractor_id);
      if (!c) return [];

      if (q.includes("AND po.contractor_id =")) {
        const expectedContractorId = String(values[1]);
        if (
          order.contractor_id !== expectedContractorId ||
          c.status !== "verified" ||
          (order.status !== "paid" && order.status !== "partially_refunded")
        ) {
          return [];
        }
        const otherReserved = Array.from(state.paymentOrders.values())
          .filter(
            (po2) =>
              po2.contractor_id === c.id &&
              po2.status === "refund_requested" &&
              po2.id !== order.id
          )
          .reduce((sum, po2) => sum + Number(po2.requested_refund_credits ?? 0), 0);
        return [
          {
            ...joinOrderRow(order),
            contractor_credits: c.lead_credits,
            other_reserved_credits: otherReserved,
          },
        ];
      }

      return [
        {
          ...joinOrderRow(order),
          lead_credits: c.lead_credits,
          contractor_status: c.status,
        },
      ];
    }

    // List orders for contractor
    if (
      q.includes("FROM payment_orders po JOIN contractors c ON c.id = po.contractor_id") &&
      q.includes("ORDER BY po.created_at DESC")
    ) {
      const hasFilter = q.includes("WHERE po.contractor_id =");
      const cid = hasFilter ? String(values[0]) : null;
      return Array.from(state.paymentOrders.values())
        .filter((po) => !cid || po.contractor_id === cid)
        .map(joinOrderRow);
    }

    // Atomic markPaymentOrderPaidInDb WITH ins_evt + mark_paid
    if (q.includes("WITH ins_evt AS") && q.includes("mark_paid AS")) {
      const [
        evtId,
        evtType,
        sessionOverride,
        piOverride,
        orderId,
        expectedContractorId,
        expectedMethod,
        expectedAmount,
        expectedStatus,
      ] = values;
      if (state.stripeWebhookEvents.has(String(evtId))) {
        return [];
      }
      state.stripeWebhookEvents.set(String(evtId), {
        event_id: String(evtId),
        event_type: String(evtType),
      });
      const po = state.paymentOrders.get(String(orderId));
      if (!po) return [];
      const c = state.contractors.get(po.contractor_id);
      if (!c || c.status !== "verified") return [];
      if (
        po.contractor_id !== String(expectedContractorId) ||
        po.payment_method !== String(expectedMethod) ||
        po.amount_cad_cents !== Number(expectedAmount) ||
        po.status !== String(expectedStatus) ||
        (po.status !== "pending_checkout" && po.status !== "pending_verification") ||
        (sessionOverride && po.stripe_session_id && po.stripe_session_id !== String(sessionOverride))
      ) {
        return [];
      }
      if (piOverride) {
        for (const existing of state.paymentOrders.values()) {
          if (existing.id !== po.id && existing.stripe_payment_intent_id === String(piOverride)) {
            throw new Error("duplicate key value violates unique constraint idx_payment_orders_stripe_payment_intent");
          }
        }
      }
      po.status = "paid";
      po.paid_at = new Date().toISOString();
      if (sessionOverride) po.stripe_session_id = String(sessionOverride);
      if (piOverride) po.stripe_payment_intent_id = String(piOverride);
      const deficit = c.credit_deficit ?? 0;
      const clawback = Math.min(deficit, po.credits);
      c.credit_deficit = Math.max(0, deficit - clawback);
      c.lead_credits += po.credits - clawback;
      return [{ lead_credits: c.lead_credits }];
    }

    // Non-webhook markPaymentOrderPaidInDb WITH mark_paid
    if (q.includes("WITH mark_paid AS")) {
      const [
        sessionOverride,
        piOverride,
        orderId,
        expectedContractorId,
        expectedMethod,
        expectedAmount,
        expectedStatus,
      ] = values;
      const po = state.paymentOrders.get(String(orderId));
      if (!po) return [];
      const c = state.contractors.get(po.contractor_id);
      if (!c || c.status !== "verified") return [];
      if (
        po.contractor_id !== String(expectedContractorId) ||
        po.payment_method !== String(expectedMethod) ||
        po.amount_cad_cents !== Number(expectedAmount) ||
        po.status !== String(expectedStatus) ||
        (po.status !== "pending_checkout" && po.status !== "pending_verification") ||
        (sessionOverride && po.stripe_session_id && po.stripe_session_id !== String(sessionOverride))
      ) {
        return [];
      }
      if (piOverride) {
        for (const existing of state.paymentOrders.values()) {
          if (existing.id !== po.id && existing.stripe_payment_intent_id === String(piOverride)) {
            throw new Error("duplicate key value violates unique constraint idx_payment_orders_stripe_payment_intent");
          }
        }
      }
      po.status = "paid";
      po.paid_at = new Date().toISOString();
      if (sessionOverride) po.stripe_session_id = String(sessionOverride);
      if (piOverride) po.stripe_payment_intent_id = String(piOverride);
      const deficit = c.credit_deficit ?? 0;
      const clawback = Math.min(deficit, po.credits);
      c.credit_deficit = Math.max(0, deficit - clawback);
      c.lead_credits += po.credits - clawback;
      return [{ lead_credits: c.lead_credits }];
    }

    // Request refund
    if (q.startsWith("UPDATE payment_orders SET status = 'refund_requested'")) {
      const [reason, reqCents, reqCredits, orderId, contractorId] = values;
      const po = state.paymentOrders.get(String(orderId));
      if (
        po &&
        po.contractor_id === String(contractorId) &&
        (po.status === "paid" || po.status === "partially_refunded")
      ) {
        po.status = "refund_requested";
        po.refund_reason = String(reason ?? "");
        po.requested_refund_cad_cents = Number(reqCents);
        po.requested_refund_credits = Number(reqCredits);
      }
      return [];
    }

    // Decline refund
    if (
      q.includes("SET status = CASE WHEN COALESCE(refunded_amount_cad_cents, 0) > 0")
    ) {
      const cleanReason = String(values[0] ?? "");
      const orderId = String(values[2]);
      const po = state.paymentOrders.get(orderId);
      if (po && po.status === "refund_requested") {
        po.status = po.refunded_amount_cad_cents > 0 ? "partially_refunded" : "paid";
        po.requested_refund_cad_cents = 0;
        po.requested_refund_credits = 0;
        if (cleanReason !== "") po.notes = cleanReason;
        return [{ id: po.id }];
      }
      return [];
    }

    // Atomic SQL-computed markPaymentOrderRefundedInDb
    if (q.includes("WITH locked_calc AS")) {
      const stripeRefundId = values[0] ? String(values[0]) : null;
      const orderId = String(values[2]);
      const cumulativeParam = values[3] !== null && values[3] !== undefined ? Number(values[3]) : null;
      const explicitDeltaCents = values[5] !== null && values[5] !== undefined ? Number(values[5]) : null;
      const explicitDeltaCredits = values[7] !== null && values[7] !== undefined ? Number(values[7]) : null;
      const allowShortfall = Boolean(values[9]);
      const refundRecordId = String(values[10]);
      const source = String(values[12]);
      const cleanReason = String(values[13] ?? "");
      const piOverride = values[15] ? String(values[15]) : null;

      const po = state.paymentOrders.get(orderId);
      if (!po) return [];
      const c = state.contractors.get(po.contractor_id);
      if (!c) return [];

      const dupRefund =
        Boolean(stripeRefundId) &&
        state.paymentRefunds.some((r) => r.stripe_refund_id === stripeRefundId);

      const remainingCents = Math.max(0, po.amount_cad_cents - po.refunded_amount_cad_cents);
      const remainingCredits = Math.max(0, po.credits - po.refunded_credits);
      const eligibleStatus =
        po.status === "paid" ||
        po.status === "refund_requested" ||
        po.status === "partially_refunded";

      let appliedDeltaCents = 0;
      if (!dupRefund && eligibleStatus) {
        if (cumulativeParam !== null) {
          const clamped = Math.min(po.amount_cad_cents, Math.max(0, cumulativeParam));
          appliedDeltaCents = Math.min(
            remainingCents,
            Math.max(0, clamped - po.refunded_amount_cad_cents)
          );
        } else if (explicitDeltaCents !== null) {
          appliedDeltaCents = Math.min(remainingCents, explicitDeltaCents);
        } else {
          appliedDeltaCents = remainingCents;
        }
      }

      const isFullAfter = po.refunded_amount_cad_cents + appliedDeltaCents >= po.amount_cad_cents;
      let appliedCredits = 0;
      if (appliedDeltaCents > 0) {
        if (isFullAfter) {
          appliedCredits = remainingCredits;
        } else if (explicitDeltaCredits !== null) {
          appliedCredits = Math.min(remainingCredits, explicitDeltaCredits);
        } else {
          appliedCredits = Math.min(
            remainingCredits,
            Math.max(0, Math.round((appliedDeltaCents / Math.max(1, po.amount_cad_cents)) * po.credits))
          );
        }
      }

      const actualDeductedCredits = Math.min(c.lead_credits, appliedCredits);
      const unrecoveredShortfall = Math.max(0, appliedCredits - c.lead_credits);
      const shortfallOk = allowShortfall || appliedCredits <= c.lead_credits;
      const contractorBalanceSnapshot = c.lead_credits;

      let committedDelta = 0;
      let committedCredits = 0;
      let committedShortfall = 0;
      let updatedBalance: number | null = null;

      if (!dupRefund && appliedDeltaCents > 0 && shortfallOk) {
        if (piOverride) {
          for (const existing of state.paymentOrders.values()) {
            if (existing.id !== po.id && existing.stripe_payment_intent_id === piOverride) {
              throw new Error("duplicate key value violates unique constraint idx_payment_orders_stripe_payment_intent");
            }
          }
        }
        state.paymentRefunds.push({
          id: refundRecordId,
          order_id: orderId,
          stripe_refund_id: stripeRefundId,
          amount_cad_cents: appliedDeltaCents,
          credits_deducted: actualDeductedCredits,
          credit_shortfall: unrecoveredShortfall,
          source,
          reason: cleanReason,
          created_at: new Date().toISOString(),
        });

        po.status = isFullAfter ? "refunded" : "partially_refunded";
        po.refunded_at = new Date().toISOString();
        po.refunded_amount_cad_cents += appliedDeltaCents;
        po.refunded_credits += actualDeductedCredits + unrecoveredShortfall;
        po.shortfall_credits = (po.shortfall_credits ?? 0) + unrecoveredShortfall;
        po.requested_refund_cad_cents = 0;
        po.requested_refund_credits = 0;
        po.refund_lock_token = null;
        po.refund_lock_until = null;
        if (stripeRefundId) po.stripe_refund_id = stripeRefundId;
        if (piOverride) po.stripe_payment_intent_id = piOverride;
        if (cleanReason !== "") po.refund_reason = cleanReason;

        c.lead_credits = Math.max(0, c.lead_credits - actualDeductedCredits);
        c.credit_deficit = (c.credit_deficit ?? 0) + unrecoveredShortfall;
        committedDelta = appliedDeltaCents;
        committedCredits = actualDeductedCredits;
        committedShortfall = unrecoveredShortfall;
        updatedBalance = c.lead_credits;
      }

      return [
        {
          contractor_balance: contractorBalanceSnapshot,
          applied_delta_cents: appliedDeltaCents,
          applied_credits: appliedCredits,
          shortfall_ok: shortfallOk,
          dup_refund_id: dupRefund,
          committed_delta_cents: committedDelta,
          committed_credits: committedCredits,
          committed_shortfall_credits: committedShortfall,
          updated_balance: updatedBalance,
        },
      ];
    }

    // Atomic Stripe dispute lifecycle tracking with out-of-order & shortfall protection
    if (q.includes("WITH ins_evt AS") && q.includes("upsert_dispute AS")) {
      const evtId = values[0] !== null && values[0] !== undefined ? String(values[0]) : null;
      const evtType = String(values[1] ?? "");
      const orderId = String(values[4]);
      const stripeDisputeId = String(values[5]);
      const eventCreatedAt = Number(values[6] ?? 0);
      const rawAmount = Number(values[8]);
      const isNotClosedAction = Boolean(values[9]);
      const isClosedAction = Boolean(values[10]);
      const isOpenHoldAction = Boolean(values[12]);
      const isLostOutcome = Boolean(values[13]);
      const isWonOutcome = Boolean(values[15]);
      const disputeRecordId = String(values[17]);
      const cleanChargeId = String(values[19] ?? "");
      const normalizedStatus = String(values[20] ?? "");
      const cleanReason = String(values[21] ?? "");
      const fundsWithdrawnFlag =
        values[22] === null || values[22] === undefined ? null : Boolean(values[22]);
      const action = String(values[24] ?? "updated");
      const piOverride = values[values.length - 1] ? String(values[values.length - 1]) : null;

      let shouldApply = true;
      if (evtId) {
        if (state.stripeWebhookEvents.has(evtId)) {
          shouldApply = false;
        } else {
          state.stripeWebhookEvents.set(evtId, {
            event_id: evtId,
            event_type: evtType,
          });
        }
      }

      const po = state.paymentOrders.get(orderId);
      if (!po) return [];
      const c = state.contractors.get(po.contractor_id);
      if (!c) return [];

      const existingDispute = state.paymentDisputes.get(stripeDisputeId);
      const prevStatus = existingDispute?.status ?? null;
      const prevIsTerminal = Boolean(
        existingDispute?.closed_at ||
          prevStatus === "won" ||
          prevStatus === "lost" ||
          prevStatus === "warning_closed" ||
          prevStatus === "prevented"
      );
      const prevLastEventCreated = existingDispute?.last_event_created ?? 0;
      const isStaleTimestamp =
        eventCreatedAt > 0 &&
        prevLastEventCreated > 0 &&
        eventCreatedAt < prevLastEventCreated;

      const shouldAdvanceState =
        shouldApply &&
        !(prevIsTerminal && isNotClosedAction) &&
        !(prevIsTerminal && isClosedAction && isStaleTimestamp) &&
        (!isStaleTimestamp || isClosedAction);

      const clampedDisputeCents = Math.min(po.amount_cad_cents, Math.max(0, rawAmount));
      const unrefundedCredits = Math.max(0, po.credits - po.refunded_credits);
      const prevShortfall = existingDispute?.credit_shortfall ?? 0;

      let targetHoldCredits = 0;
      if (
        shouldApply &&
        (isOpenHoldAction || isLostOutcome) &&
        po.dispute_credits_held === 0 &&
        prevShortfall === 0 &&
        prevStatus !== "won" &&
        prevStatus !== "warning_closed" &&
        prevStatus !== "prevented"
      ) {
        targetHoldCredits = Math.min(
          unrefundedCredits,
          Math.max(
            1,
            Math.round((clampedDisputeCents / Math.max(1, po.amount_cad_cents)) * po.credits)
          )
        );
      }

      const creditsToDeduct = Math.min(c.lead_credits, targetHoldCredits);
      const shortfallToAdd = Math.max(0, targetHoldCredits - c.lead_credits);

      const creditsToRestore =
        shouldApply && isWonOutcome && po.dispute_credits_held > 0
          ? po.dispute_credits_held
          : 0;
      const shortfallToClear =
        shouldApply && isWonOutcome && prevShortfall > 0 ? prevShortfall : 0;

      let updatedBalance: number | null = null;
      if (shouldApply) {
        if (!existingDispute) {
          state.paymentDisputes.set(stripeDisputeId, {
            id: disputeRecordId,
            order_id: po.id,
            stripe_dispute_id: stripeDisputeId,
            charge_id: cleanChargeId,
            amount_cad_cents: clampedDisputeCents,
            credits_held: creditsToDeduct,
            credit_shortfall: shortfallToAdd,
            status: normalizedStatus,
            reason: cleanReason,
            funds_withdrawn: fundsWithdrawnFlag ?? false,
            last_event_created: eventCreatedAt,
            last_action: action,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            closed_at: isClosedAction ? new Date().toISOString() : null,
          });
        } else {
          if (shouldAdvanceState) {
            existingDispute.status = normalizedStatus;
            if (cleanReason !== "") existingDispute.reason = cleanReason;
            if (fundsWithdrawnFlag !== null) {
              existingDispute.funds_withdrawn = fundsWithdrawnFlag;
            }
            existingDispute.last_action = action;
          }
          if (cleanChargeId !== "") existingDispute.charge_id = cleanChargeId;
          if (isWonOutcome) {
            existingDispute.credits_held = 0;
            existingDispute.credit_shortfall = 0;
          } else {
            if (existingDispute.credits_held === 0 && creditsToDeduct > 0) {
              existingDispute.credits_held = creditsToDeduct;
            }
            if (existingDispute.credit_shortfall === 0 && shortfallToAdd > 0) {
              existingDispute.credit_shortfall = shortfallToAdd;
            }
          }
          existingDispute.last_event_created = Math.max(prevLastEventCreated, eventCreatedAt);
          existingDispute.updated_at = new Date().toISOString();
          if (isClosedAction && !existingDispute.closed_at) {
            existingDispute.closed_at = new Date().toISOString();
          }
        }

        if (shouldAdvanceState) {
          if (isWonOutcome) {
            po.status = po.refunded_amount_cad_cents > 0 ? "partially_refunded" : "paid";
            po.disputed_amount_cad_cents = 0;
            po.dispute_credits_held = 0;
          } else if (
            isLostOutcome ||
            isOpenHoldAction ||
            po.status === "paid" ||
            po.status === "refund_requested" ||
            po.status === "partially_refunded" ||
            po.status === "disputed"
          ) {
            po.status = "disputed";
            if (po.disputed_amount_cad_cents === 0) {
              po.disputed_amount_cad_cents = clampedDisputeCents;
            }
            po.dispute_credits_held += creditsToDeduct;
          }
          po.dispute_status = normalizedStatus;
          if (cleanReason !== "") po.dispute_reason = cleanReason;
          if (isClosedAction && !po.dispute_closed_at) {
            po.dispute_closed_at = new Date().toISOString();
          }
        } else {
          po.dispute_credits_held += creditsToDeduct;
        }
        po.dispute_id = stripeDisputeId;
        if (!po.disputed_at) po.disputed_at = new Date().toISOString();
        if (piOverride) po.stripe_payment_intent_id = piOverride;

        c.lead_credits = Math.max(
          0,
          c.lead_credits - creditsToDeduct + creditsToRestore
        );
        c.credit_deficit = Math.max(
          0,
          (c.credit_deficit ?? 0) + shortfallToAdd - shortfallToClear
        );
        updatedBalance = c.lead_credits;
      }

      return [
        {
          should_apply: shouldApply,
          should_advance_state: shouldAdvanceState,
          credits_to_deduct: creditsToDeduct,
          credits_to_restore: creditsToRestore,
          updated_balance: updatedBalance,
        },
      ];
    }

    // Notifications table inserts
    if (q.startsWith("INSERT INTO notifications")) {
      if (state.failNextNotificationInsert) {
        state.failNextNotificationInsert = false;
        throw new Error("Simulated notification log / provider error");
      }
      state.notifications.push({ values });
      return [];
    }

    throw new Error(`Unhandled mock SQL query: ${q}`);
  };

  (sqlTag as unknown as {
    query: (sql: string, params?: unknown[]) => Promise<unknown[]>;
    transaction: (
      queriesOrFn:
        | Array<{ strings: TemplateStringsArray; values: unknown[] }>
        | ((txn: (s: TemplateStringsArray, ...v: unknown[]) => { strings: TemplateStringsArray; values: unknown[] }) => Array<{ strings: TemplateStringsArray; values: unknown[] }>)
    ) => Promise<unknown[][]>;
  }).query = async (rawSql: string) => {
    if (rawSql.includes("FROM leads")) {
      return Array.from(state.leads.values());
    }
    throw new Error(`Unhandled mock sql.query: ${rawSql}`);
  };

  (sqlTag as unknown as {
    transaction: (
      queriesOrFn:
        | Array<{ strings: TemplateStringsArray; values: unknown[] }>
        | ((txn: (s: TemplateStringsArray, ...v: unknown[]) => { strings: TemplateStringsArray; values: unknown[] }) => Array<{ strings: TemplateStringsArray; values: unknown[] }>)
    ) => Promise<unknown[][]>;
  }).transaction = async (queriesOrFn) => {
    const txnTag = (strings: TemplateStringsArray, ...values: unknown[]) => ({
      strings,
      values,
    });
    const stmts =
      typeof queriesOrFn === "function" ? queriesOrFn(txnTag) : queriesOrFn;
    const lockKeys: string[] = [];
    for (const st of stmts) {
      const q = normalizeSql(st.strings);
      if (q.includes("pg_advisory_xact_lock")) {
        for (const v of st.values) {
          if (v !== null && v !== undefined) {
            lockKeys.push(String(v));
          }
        }
      }
    }
    await new Promise((r) => setTimeout(r, 2));
    return withLock(lockKeys, async () => {
      const out: unknown[][] = [];
      for (const st of stmts) {
        const q = normalizeSql(st.strings);
        if (q.includes("pg_advisory_xact_lock") || q === "SELECT 1 AS ok") {
          out.push([{ ok: "" }]);
        } else {
          out.push(await sqlTag(st.strings, ...st.values));
        }
      }
      return out;
    });
  };

  return sqlTag as unknown as NeonQueryFunction<false, false>;
}
