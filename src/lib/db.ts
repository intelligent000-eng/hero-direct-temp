import crypto from "node:crypto";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import {
  INITIAL_DEMO_LEADS,
  type MatchedProPreview,
  SAMPLE_VERIFIED_PROS,
} from "@/data/pros";
import { safeCompareStrings, verifyPassword } from "@/lib/auth";
import type { PaymentMethodId, PaymentOrderStatus } from "@/lib/payments";

export class DuplicateContractorEmailError extends Error {
  readonly conflict: "verified" | "pending";

  constructor(conflict: "verified" | "pending", message?: string) {
    super(
      message ??
        (conflict === "verified"
          ? "A verified contractor account already exists with this email. Sign in with your email and password instead."
          : "A contractor application with this email is already pending admin verification.")
    );
    this.name = "DuplicateContractorEmailError";
    this.conflict = conflict;
  }
}

export class DuplicateHomeownerEmailError extends Error {
  constructor(message?: string) {
    super(
      message ??
        "A homeowner account with this email already exists. Sign in instead."
    );
    this.name = "DuplicateHomeownerEmailError";
  }
}

export class PaymentVerificationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "PaymentVerificationError";
    this.statusCode = statusCode;
  }
}

export class RefundValidationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = "RefundValidationError";
    this.statusCode = statusCode;
  }
}

export class InactiveContractorError extends Error {
  constructor(
    message = "Verified contractor account is inactive or no longer approved."
  ) {
    super(message);
    this.name = "InactiveContractorError";
  }
}

export interface HomeownerLeadDto {
  id: string;
  createdAt: string;
  serviceName: string;
  subTask: string;
  cityName: string;
  region: string;
  postalCode: string;
  urgency: string;
  budgetRange: string;
  contactMethod: string;
  claimedCount: number;
  maxCap: number;
  isLocked: boolean;
  claimedPros: {
    id: string;
    businessName: string;
    city: string;
    rating: number;
    credentialBadge: string;
    etaText: string;
    claimedAt: string;
  }[];
}

export interface HomeownerAccountDto {
  homeownerId: string;
  fullName: string;
  email: string;
  phone: string;
  emailVerified: boolean;
  memberSince: string;
  leads: HomeownerLeadDto[];
}

export interface LeadDto {
  id: string;
  createdAt: string;
  createdAtIso: string;
  serviceSlug: string;
  serviceName: string;
  subTask: string;
  citySlug: string;
  cityName: string;
  region: string;
  postalCode: string;
  propertyType: string;
  urgency: string;
  budgetRange: string;
  notes: string;
  homeownerName: string;
  contactMethod: "Call" | "SMS" | "Email";
  claimedCount: number;
  maxCap: number;
  isLocked: boolean;
  qualityScore: number;
  claimedPros: { id: string; businessName: string; claimedAt: string }[];
  unlockedContact?: { phone: string; email: string };
  isDemo?: boolean;
}

export interface AdminContractorDto extends MatchedProPreview {
  accessCode: string;
  dispatchEmail: string;
  dispatchPhone: string;
  leadCredits: number;
  creditDeficit?: number;
  isDemo: boolean;
}

export interface PaymentOrderDto {
  id: string;
  contractorId: string;
  contractorName: string;
  contractorEmail: string;
  packId: string;
  packName: string;
  credits: number;
  amountCadCents: number;
  refundedAmountCadCents: number;
  refundedCredits: number;
  shortfallCredits?: number;
  requestedRefundCadCents: number;
  requestedRefundCredits: number;
  paymentMethod: PaymentMethodId;
  referenceCode: string;
  status: PaymentOrderStatus;
  stripeSessionId: string | null;
  stripePaymentIntentId?: string | null;
  stripeRefundId: string | null;
  refundReason: string;
  disputeId?: string | null;
  disputeStatus?: string;
  disputedAmountCadCents?: number;
  disputeCreditsHeld?: number;
  disputeReason?: string;
  disputedAt?: string | null;
  disputeClosedAt?: string | null;
  payerReference: string;
  notes: string;
  createdAt: string;
  paidAt: string | null;
  refundedAt: string | null;
}

export interface ProClaimedLeadDto {
  leadId: string;
  serviceName: string;
  subTask: string;
  cityName: string;
  region: string;
  postalCode: string;
  urgency: string;
  budgetRange: string;
  homeownerName: string;
  homeownerPhone: string;
  homeownerEmail: string;
  contactMethod: string;
  claimedAt: string;
}

export interface ProAccountDetailsDto {
  contractorId: string;
  businessName: string;
  city: string;
  rating: number;
  reviewCount: number;
  yearsInGta: number;
  credentialBadge: string;
  etaText: string;
  serviceSlugs: string[];
  regions: string[];
  status: string;
  accessCode: string;
  dispatchEmail: string;
  dispatchPhone: string;
  emailVerified: boolean;
  leadCredits: number;
  memberSince: string;
  claimedLeads: ProClaimedLeadDto[];
  orders: PaymentOrderDto[];
}

export type ApplicationDocType =
  | "proof_of_address_id"
  | "articles_of_incorporation";

export interface ApplicationDocumentDto {
  id: string;
  docType: ApplicationDocType;
  label: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface ContractorApplicationDto {
  id: string;
  businessName: string;
  tradeSlug: string;
  primaryRegion: string;
  licenseNumber: string;
  contactEmail: string;
  contactPhone: string;
  fsaPrefixes: string;
  status: string;
  createdAt: string;
  emailVerified?: boolean;
  documents?: ApplicationDocumentDto[];
}

export interface NotificationLogDto {
  id: string;
  leadId: string | null;
  recipientType: "homeowner" | "contractor";
  recipientName: string;
  recipientContact: string;
  channel: "SMS" | "Email";
  subject: string;
  body: string;
  provider: "twilio" | "resend" | "smtp" | "sandbox-log";
  status: "sent" | "simulated" | "failed";
  externalId: string | null;
  createdAt: string;
}

export interface AdminLeadDto extends LeadDto {
  homeownerPhone: string;
  homeownerEmail: string;
}

export interface SiteVisitStatsDto {
  totalViews: number;
  uniqueVisitorsAllTime: number;
  todayViews: number;
  todayUniqueVisitors: number;
  last7DaysViews: number;
  topPages: {
    path: string;
    views: number;
    uniqueVisitors: number;
  }[];
}

let _sql: NeonQueryFunction<false, false> | null = null;
let _schemaPromise: Promise<void> | null = null;

/**
 * Overrides the SQL tag function exclusively during automated test runs.
 */
export function setSqlForTests(
  mockSql: NeonQueryFunction<false, false> | null
): void {
  if (
    process.env.NODE_ENV !== "test" &&
    process.env.HERO_DIRECT_TEST_MODE !== "1"
  ) {
    throw new Error("Database test override is restricted to test environments.");
  }
  _sql = mockSql;
  _schemaPromise = null;
}

function getSql(): NeonQueryFunction<false, false> {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL is not configured. Connect Neon Postgres or pull .env.local."
      );
    }
    _sql = neon(url);
  }
  return _sql;
}

function toIsoString(val: Date | string): string {
  if (val instanceof Date) return val.toISOString();
  const parsed = Date.parse(val);
  return Number.isNaN(parsed) ? String(val) : new Date(parsed).toISOString();
}

function formatRelativeTime(isoOrDate: Date | string): string {
  const iso = toIsoString(isoOrDate);
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? "" : "s"} ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr === 1 ? "" : "s"} ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

function parseJsonArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function ensureSchema(): Promise<void> {
  if (_schemaPromise) return _schemaPromise;

  _schemaPromise = (async () => {
    const sql = getSql();

    await sql`
      CREATE TABLE IF NOT EXISTS contractors (
        id TEXT PRIMARY KEY,
        business_name TEXT NOT NULL,
        city TEXT NOT NULL,
        rating DOUBLE PRECISION NOT NULL DEFAULT 4.9,
        review_count INTEGER NOT NULL DEFAULT 0,
        years_in_gta INTEGER NOT NULL DEFAULT 1,
        credential_badge TEXT NOT NULL,
        eta_text TEXT NOT NULL,
        service_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
        regions JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'verified',
        access_code TEXT NOT NULL DEFAULT '',
        dispatch_email TEXT NOT NULL DEFAULT '',
        dispatch_phone TEXT NOT NULL DEFAULT '',
        lead_credits INTEGER NOT NULL DEFAULT 2,
        is_demo BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`ALTER TABLE contractors ADD COLUMN IF NOT EXISTS access_code TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE contractors ADD COLUMN IF NOT EXISTS dispatch_email TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE contractors ADD COLUMN IF NOT EXISTS dispatch_phone TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE contractors ADD COLUMN IF NOT EXISTS lead_credits INTEGER NOT NULL DEFAULT 2`;
    await sql`ALTER TABLE contractors ADD COLUMN IF NOT EXISTS credit_deficit INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE contractors ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE contractors ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`ALTER TABLE contractors ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE`;

    await sql`
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        service_slug TEXT NOT NULL,
        service_name TEXT NOT NULL,
        sub_task TEXT NOT NULL,
        city_slug TEXT NOT NULL,
        city_name TEXT NOT NULL,
        region TEXT NOT NULL,
        postal_code TEXT NOT NULL,
        property_type TEXT NOT NULL,
        urgency TEXT NOT NULL,
        budget_range TEXT NOT NULL,
        notes TEXT NOT NULL,
        homeowner_name TEXT NOT NULL,
        homeowner_phone TEXT NOT NULL,
        homeowner_email TEXT NOT NULL,
        contact_method TEXT NOT NULL,
        casl_consent BOOLEAN NOT NULL DEFAULT TRUE,
        max_cap INTEGER NOT NULL DEFAULT 3,
        quality_score INTEGER NOT NULL DEFAULT 90,
        is_demo BOOLEAN NOT NULL DEFAULT FALSE
      )
    `;

    await sql`ALTER TABLE leads ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`ALTER TABLE leads ADD COLUMN IF NOT EXISTS homeowner_id TEXT`;

    await sql`
      CREATE TABLE IF NOT EXISTS homeowners (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        email_verified BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_leads_region_service
      ON leads (region, service_slug, created_at DESC)
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS lead_claims (
        id BIGSERIAL PRIMARY KEY,
        lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        contractor_id TEXT NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
        claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (lead_id, contractor_id)
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS contractor_applications (
        id TEXT PRIMARY KEY,
        business_name TEXT NOT NULL,
        trade_slug TEXT NOT NULL,
        primary_region TEXT NOT NULL,
        license_number TEXT NOT NULL DEFAULT '',
        contact_email TEXT NOT NULL,
        contact_phone TEXT NOT NULL,
        fsa_prefixes TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL DEFAULT '',
        email_verified BOOLEAN NOT NULL DEFAULT FALSE,
        status TEXT NOT NULL DEFAULT 'pending_review',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`ALTER TABLE contractor_applications ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE contractor_applications ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE`;

    await sql`
      CREATE TABLE IF NOT EXISTS email_verification_codes (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        purpose TEXT NOT NULL DEFAULT 'pro_signup',
        expires_at TIMESTAMPTZ NOT NULL,
        verified_at TIMESTAMPTZ,
        attempts INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_email_codes_lookup
      ON email_verification_codes (LOWER(email), purpose, created_at DESC)
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS notifications_log (
        id TEXT PRIMARY KEY,
        lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL,
        recipient_type TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        recipient_contact TEXT NOT NULL,
        channel TEXT NOT NULL,
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        provider TEXT NOT NULL,
        status TEXT NOT NULL,
        external_id TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS payment_orders (
        id TEXT PRIMARY KEY,
        contractor_id TEXT NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
        pack_id TEXT NOT NULL,
        pack_name TEXT NOT NULL,
        credits INTEGER NOT NULL,
        amount_cad_cents INTEGER NOT NULL,
        payment_method TEXT NOT NULL,
        reference_code TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending_verification',
        stripe_session_id TEXT,
        payer_reference TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        paid_at TIMESTAMPTZ
      )
    `;

    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS refund_reason TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS stripe_refund_id TEXT`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS refunded_amount_cad_cents INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS refunded_credits INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS shortfall_credits INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS requested_refund_cad_cents INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS requested_refund_credits INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS dispute_id TEXT`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS dispute_status TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS disputed_amount_cad_cents INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS dispute_credits_held INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS dispute_reason TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS disputed_at TIMESTAMPTZ`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS dispute_closed_at TIMESTAMPTZ`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS refund_lock_until TIMESTAMPTZ`;
    await sql`ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS refund_lock_token TEXT`;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_payment_orders_contractor
      ON payment_orders (contractor_id, created_at DESC)
    `;

    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_reference_code
      ON payment_orders (reference_code)
    `;

    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_stripe_session
      ON payment_orders (stripe_session_id)
      WHERE stripe_session_id IS NOT NULL
    `;

    await sql`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM pg_class c
          JOIN pg_index i ON i.indexrelid = c.oid
          WHERE c.relname = 'idx_payment_orders_stripe_payment_intent'
            AND NOT i.indisunique
        ) THEN
          DROP INDEX idx_payment_orders_stripe_payment_intent;
        END IF;
      END $$;
    `;

    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_stripe_payment_intent
      ON payment_orders (stripe_payment_intent_id)
      WHERE stripe_payment_intent_id IS NOT NULL
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS payment_refunds (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES payment_orders(id) ON DELETE CASCADE,
        stripe_refund_id TEXT UNIQUE,
        amount_cad_cents INTEGER NOT NULL CHECK (amount_cad_cents > 0),
        credits_deducted INTEGER NOT NULL CHECK (credits_deducted >= 0),
        credit_shortfall INTEGER NOT NULL DEFAULT 0 CHECK (credit_shortfall >= 0),
        source TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`ALTER TABLE payment_refunds ADD COLUMN IF NOT EXISTS credit_shortfall INTEGER NOT NULL DEFAULT 0`;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_payment_refunds_order
      ON payment_refunds (order_id, created_at DESC)
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS payment_disputes (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES payment_orders(id) ON DELETE CASCADE,
        stripe_dispute_id TEXT NOT NULL UNIQUE,
        charge_id TEXT NOT NULL DEFAULT '',
        amount_cad_cents INTEGER NOT NULL CHECK (amount_cad_cents >= 0),
        credits_held INTEGER NOT NULL DEFAULT 0 CHECK (credits_held >= 0),
        credit_shortfall INTEGER NOT NULL DEFAULT 0 CHECK (credit_shortfall >= 0),
        status TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT '',
        funds_withdrawn BOOLEAN NOT NULL DEFAULT FALSE,
        last_event_created BIGINT NOT NULL DEFAULT 0,
        last_action TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        closed_at TIMESTAMPTZ
      )
    `;

    await sql`ALTER TABLE payment_disputes ADD COLUMN IF NOT EXISTS credit_shortfall INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_disputes ADD COLUMN IF NOT EXISTS last_event_created BIGINT NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE payment_disputes ADD COLUMN IF NOT EXISTS last_action TEXT NOT NULL DEFAULT ''`;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_payment_disputes_order
      ON payment_disputes (order_id, created_at DESC)
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS stripe_webhook_events (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    // Idempotent database integrity constraints
    await sql`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_contractors_lead_credits_nonneg'
        ) THEN
          ALTER TABLE contractors
          ADD CONSTRAINT chk_contractors_lead_credits_nonneg CHECK (lead_credits >= 0);
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_leads_max_cap_range'
        ) THEN
          ALTER TABLE leads
          ADD CONSTRAINT chk_leads_max_cap_range CHECK (max_cap >= 0 AND max_cap <= 3);
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_payment_orders_amounts'
        ) THEN
          ALTER TABLE payment_orders
          ADD CONSTRAINT chk_payment_orders_amounts CHECK (
            amount_cad_cents > 0
            AND credits > 0
            AND refunded_amount_cad_cents >= 0
            AND refunded_amount_cad_cents <= amount_cad_cents
            AND refunded_credits >= 0
            AND refunded_credits <= credits
          );
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_payment_orders_dispute_bounds'
        ) THEN
          ALTER TABLE payment_orders
          ADD CONSTRAINT chk_payment_orders_dispute_bounds CHECK (
            disputed_amount_cad_cents >= 0
            AND disputed_amount_cad_cents <= amount_cad_cents
            AND dispute_credits_held >= 0
            AND dispute_credits_held <= credits
          );
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_contractors_credit_deficit_nonneg'
        ) THEN
          ALTER TABLE contractors
          ADD CONSTRAINT chk_contractors_credit_deficit_nonneg CHECK (credit_deficit >= 0);
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_payment_orders_shortfall_bounds'
        ) THEN
          ALTER TABLE payment_orders
          ADD CONSTRAINT chk_payment_orders_shortfall_bounds CHECK (
            shortfall_credits >= 0
            AND shortfall_credits <= credits
          );
        END IF;
      END $$;
    `;

    await sql`
      DO $$
      BEGIN
        PERFORM pg_advisory_xact_lock(hashtext('hero_direct_schema_trigger_v1'));

        IF NOT EXISTS (
          SELECT 1 FROM pg_proc WHERE proname = 'hero_direct_enforce_lead_cap'
        ) THEN
          EXECUTE $sql$
            CREATE FUNCTION hero_direct_enforce_lead_cap()
            RETURNS TRIGGER
            LANGUAGE plpgsql
            AS $fn$
            DECLARE
              current_count INTEGER;
              lead_cap INTEGER;
            BEGIN
              PERFORM pg_advisory_xact_lock(hashtext('claim_lead:' || NEW.lead_id));
              SELECT LEAST(max_cap, 3) INTO lead_cap FROM leads WHERE id = NEW.lead_id;
              IF lead_cap IS NULL THEN
                RAISE EXCEPTION 'LEAD_NOT_FOUND';
              END IF;
              SELECT COUNT(*)::int INTO current_count FROM lead_claims WHERE lead_id = NEW.lead_id;
              IF current_count >= lead_cap THEN
                RAISE EXCEPTION 'LEAD_CAP_REACHED';
              END IF;
              RETURN NEW;
            END;
            $fn$;
          $sql$;
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_trigger WHERE tgname = 'trg_lead_claims_cap'
        ) THEN
          EXECUTE 'CREATE TRIGGER trg_lead_claims_cap BEFORE INSERT ON lead_claims FOR EACH ROW EXECUTE FUNCTION hero_direct_enforce_lead_cap()';
        END IF;
      END $$;
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS application_documents (
        id TEXT PRIMARY KEY,
        application_id TEXT NOT NULL REFERENCES contractor_applications(id) ON DELETE CASCADE,
        doc_type TEXT NOT NULL,
        file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        content_base64 TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_application_documents_app
      ON application_documents (application_id, created_at ASC)
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS site_visits (
        id BIGSERIAL PRIMARY KEY,
        path TEXT NOT NULL,
        visitor_hash TEXT NOT NULL,
        visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_site_visits_time_path
      ON site_visits (visited_at DESC, path)
    `;

    // Fail-closed Row Level Security across all application tables (HD-006)
    await sql`
      DO $$
      DECLARE
        tbl TEXT;
        pol TEXT;
        r TEXT;
      BEGIN
        PERFORM pg_advisory_xact_lock(hashtext('hero_direct_schema_rls_v1'));

        FOREACH tbl IN ARRAY ARRAY[
          'contractors',
          'leads',
          'homeowners',
          'lead_claims',
          'contractor_applications',
          'email_verification_codes',
          'notifications_log',
          'payment_orders',
          'payment_refunds',
          'payment_disputes',
          'stripe_webhook_events',
          'application_documents',
          'site_visits'
        ]
        LOOP
          IF EXISTS (
            SELECT 1 FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relname = tbl AND NOT c.relrowsecurity
          ) THEN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
          END IF;

          pol := 'deny_all_public_' || tbl;
          IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = tbl AND policyname = pol
          ) THEN
            EXECUTE format(
              'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR ALL TO PUBLIC USING (FALSE) WITH CHECK (FALSE)',
              pol,
              tbl
            );
          END IF;
        END LOOP;

        FOREACH r IN ARRAY ARRAY['anon', 'authenticated']
        LOOP
          IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', r);
            EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
          END IF;
        END LOOP;
      END $$;
    `;

    const contractorCountRows = (await sql`
      SELECT COUNT(*)::int AS count FROM contractors
    `) as { count: number }[];

    if ((contractorCountRows[0]?.count ?? 0) === 0) {
      for (const pro of SAMPLE_VERIFIED_PROS) {
        const code = `HD-PRO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
        const email = `dispatch@${pro.id.replace(/^pro-/, "")}.ca`;
        await sql`
          INSERT INTO contractors (
            id, business_name, city, rating, review_count, years_in_gta,
            credential_badge, eta_text, service_slugs, regions, status,
            access_code, dispatch_email, dispatch_phone, is_demo
          ) VALUES (
            ${pro.id},
            ${pro.businessName},
            ${pro.city},
            ${pro.rating},
            ${pro.reviewCount},
            ${pro.yearsInGta},
            ${pro.credentialBadge},
            ${pro.etaText},
            ${JSON.stringify(pro.serviceSlugs)}::jsonb,
            ${JSON.stringify(pro.regions)}::jsonb,
            'verified',
            ${code},
            ${email},
            '(416) 555-0190',
            TRUE
          )
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }

    // Backfill access codes / demo flag for any existing seeded contractors from earlier versions
    const missingCodeRows = (await sql`
      SELECT id FROM contractors WHERE access_code = ''
    `) as { id: string }[];
    for (const row of missingCodeRows) {
      const code = `HD-PRO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const isSeed = SAMPLE_VERIFIED_PROS.some((p) => p.id === row.id);
      const email = `dispatch@${row.id.replace(/^pro-/, "")}.ca`;
      await sql`
        UPDATE contractors
        SET access_code = ${code},
            dispatch_email = CASE WHEN dispatch_email = '' THEN ${email} ELSE dispatch_email END,
            is_demo = ${isSeed}
        WHERE id = ${row.id}
      `;
    }

    const leadCountRows = (await sql`
      SELECT COUNT(*)::int AS count FROM leads
    `) as { count: number }[];

    if ((leadCountRows[0]?.count ?? 0) === 0) {
      const allPros = await fetchVerifiedContractors();

      for (let idx = 0; idx < INITIAL_DEMO_LEADS.length; idx++) {
        const lead = INITIAL_DEMO_LEADS[idx];
        const createdIso = new Date(
          Date.now() - (idx + 1) * 32 * 60 * 1000
        ).toISOString();

        await sql`
          INSERT INTO leads (
            id, created_at, service_slug, service_name, sub_task,
            city_slug, city_name, region, postal_code, property_type,
            urgency, budget_range, notes, homeowner_name, homeowner_phone,
            homeowner_email, contact_method, casl_consent, max_cap, quality_score, is_demo
          ) VALUES (
            ${lead.id},
            ${createdIso}::timestamptz,
            ${lead.serviceSlug},
            ${lead.serviceName},
            ${lead.subTask},
            ${lead.citySlug},
            ${lead.cityName},
            ${lead.region},
            ${lead.postalCode},
            ${lead.propertyType},
            ${lead.urgency},
            ${lead.budgetRange},
            ${lead.notes},
            ${lead.homeownerName},
            '(416) 555-0100',
            'homeowner@hero.direct',
            ${lead.contactMethod},
            TRUE,
            ${lead.maxCap},
            ${lead.qualityScore},
            TRUE
          )
          ON CONFLICT (id) DO NOTHING
        `;

        const matchingPros = rankContractors(
          allPros,
          lead.serviceSlug,
          lead.region
        ).slice(0, lead.matchedProsCount);

        for (const pro of matchingPros) {
          await sql`
            INSERT INTO lead_claims (lead_id, contractor_id, claimed_at)
            VALUES (${lead.id}, ${pro.id}, ${createdIso}::timestamptz)
            ON CONFLICT (lead_id, contractor_id) DO NOTHING
          `;
        }
      }
    }
  })().catch((err) => {
    _schemaPromise = null;
    throw err;
  });

  return _schemaPromise;
}

interface ContractorRow {
  id: string;
  business_name: string;
  city: string;
  rating: number | string;
  review_count: number;
  years_in_gta: number;
  credential_badge: string;
  eta_text: string;
  service_slugs: unknown;
  regions: unknown;
}

async function fetchVerifiedContractors(): Promise<MatchedProPreview[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, business_name, city, rating, review_count, years_in_gta,
           credential_badge, eta_text, service_slugs, regions
    FROM contractors
    WHERE status = 'verified'
    ORDER BY rating DESC, review_count DESC
  `) as ContractorRow[];

  return rows.map((r) => ({
    id: r.id,
    businessName: r.business_name,
    city: r.city,
    rating: Number(r.rating),
    reviewCount: Number(r.review_count),
    yearsInGta: Number(r.years_in_gta),
    credentialBadge: r.credential_badge,
    etaText: r.eta_text,
    serviceSlugs: parseJsonArray(r.service_slugs),
    regions: parseJsonArray(r.regions),
  }));
}

export function rankContractors(
  contractors: MatchedProPreview[],
  serviceSlug: string,
  region: string
): MatchedProPreview[] {
  const exact = contractors.filter(
    (p) => p.serviceSlugs.includes(serviceSlug) && p.regions.includes(region)
  );
  const byService = contractors.filter((p) => p.serviceSlugs.includes(serviceSlug));
  const pool =
    byService.length > 0
      ? [...exact, ...byService]
      : [...contractors.filter((p) => p.regions.includes(region)), ...contractors];

  const seen = new Set<string>();
  const ordered: MatchedProPreview[] = [];
  for (const pro of pool) {
    if (!seen.has(pro.id)) {
      seen.add(pro.id);
      ordered.push(pro);
    }
  }
  return ordered;
}

export async function matchContractorsFromDb(
  serviceSlug: string,
  region: string,
  limit = 3
): Promise<MatchedProPreview[]> {
  await ensureSchema();
  const allPros = await fetchVerifiedContractors();
  return rankContractors(allPros, serviceSlug, region).slice(0, limit);
}

interface LeadRow {
  id: string;
  created_at: Date | string;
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
  contact_method: "Call" | "SMS" | "Email";
  max_cap: number;
  quality_score: number;
}

interface ClaimJoinRow {
  lead_id: string;
  contractor_id: string;
  business_name: string;
  claimed_at: Date | string;
}

export async function listLeadsFromDb(filters?: {
  region?: string;
  service?: string;
  unlockedForContractorId?: string;
}): Promise<LeadDto[]> {
  await ensureSchema();
  const sql = getSql();

  const clauses: string[] = [];
  const params: string[] = [];

  if (filters?.region && filters.region !== "All GTA") {
    params.push(filters.region);
    clauses.push(`region = $${params.length}`);
  }
  if (filters?.service && filters.service !== "all") {
    params.push(filters.service);
    clauses.push(`service_slug = $${params.length}`);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const leadRows = (await sql.query(
    `SELECT id, created_at, service_slug, service_name, sub_task,
            city_slug, city_name, region, postal_code, property_type,
            urgency, budget_range, notes, homeowner_name, homeowner_phone,
            homeowner_email, contact_method, max_cap, quality_score, is_demo
     FROM leads
     ${whereSql}
     ORDER BY created_at DESC
     LIMIT 50`,
    params
  )) as (LeadRow & {
    homeowner_phone: string;
    homeowner_email: string;
    is_demo: boolean;
  })[];

  const claimRows = (await sql`
    SELECT lc.lead_id, lc.contractor_id, c.business_name, lc.claimed_at
    FROM lead_claims lc
    JOIN contractors c ON c.id = lc.contractor_id
    ORDER BY lc.id ASC
  `) as ClaimJoinRow[];

  const claimsByLead = new Map<
    string,
    { id: string; businessName: string; claimedAt: string }[]
  >();
  for (const row of claimRows) {
    const list = claimsByLead.get(row.lead_id) ?? [];
    list.push({
      id: row.contractor_id,
      businessName: row.business_name,
      claimedAt: toIsoString(row.claimed_at),
    });
    claimsByLead.set(row.lead_id, list);
  }

  return leadRows.map((row) => {
    const claimedPros = claimsByLead.get(row.id) ?? [];
    const createdIso = toIsoString(row.created_at);
    const unlocked =
      Boolean(filters?.unlockedForContractorId) &&
      claimedPros.some((cp) => cp.id === filters?.unlockedForContractorId);

    // Mask full surname for public view unless contractor claimed this lead
    const nameParts = row.homeowner_name.trim().split(/\s+/);
    const maskedName =
      nameParts.length > 1
        ? `${nameParts[0]} ${nameParts[nameParts.length - 1][0]?.toUpperCase() ?? ""}.`
        : row.homeowner_name;

    return {
      id: row.id,
      createdAt: formatRelativeTime(createdIso),
      createdAtIso: createdIso,
      serviceSlug: row.service_slug,
      serviceName: row.service_name,
      subTask: row.sub_task,
      citySlug: row.city_slug,
      cityName: row.city_name,
      region: row.region,
      postalCode: row.postal_code,
      propertyType: row.property_type,
      urgency: row.urgency,
      budgetRange: row.budget_range,
      notes: row.notes,
      homeownerName: unlocked ? row.homeowner_name : maskedName,
      contactMethod: row.contact_method,
      claimedCount: claimedPros.length,
      maxCap: Number(row.max_cap),
      isLocked: claimedPros.length >= Number(row.max_cap),
      qualityScore: Number(row.quality_score),
      claimedPros,
      isDemo: Boolean(row.is_demo),
      ...(unlocked
        ? {
            unlockedContact: {
              phone: row.homeowner_phone,
              email: row.homeowner_email,
            },
          }
        : {}),
    };
  });
}

export interface CreateLeadInput {
  serviceSlug: string;
  serviceName: string;
  subTask: string;
  citySlug: string;
  cityName: string;
  region: string;
  postalCode: string;
  propertyType: string;
  urgency: string;
  budgetRange: string;
  notes: string;
  homeownerName: string;
  homeownerPhone: string;
  homeownerEmail: string;
  contactMethod: "Call" | "SMS" | "Email";
  qualityScore: number;
  homeownerId?: string;
}

export async function createLeadInDb(input: CreateLeadInput): Promise<{
  lead: LeadDto;
  notifiedPros: MatchedProPreview[];
}> {
  await ensureSchema();
  const sql = getSql();
  const id = `HD-GTA-${Math.floor(1000 + Math.random() * 9000)}`;
  const nowIso = new Date().toISOString();

  await sql`
    INSERT INTO leads (
      id, created_at, service_slug, service_name, sub_task,
      city_slug, city_name, region, postal_code, property_type,
      urgency, budget_range, notes, homeowner_name, homeowner_phone,
      homeowner_email, contact_method, casl_consent, max_cap, quality_score,
      homeowner_id
    ) VALUES (
      ${id},
      ${nowIso}::timestamptz,
      ${input.serviceSlug},
      ${input.serviceName},
      ${input.subTask},
      ${input.citySlug},
      ${input.cityName},
      ${input.region},
      ${input.postalCode},
      ${input.propertyType},
      ${input.urgency},
      ${input.budgetRange},
      ${input.notes},
      ${input.homeownerName},
      ${input.homeownerPhone},
      ${input.homeownerEmail},
      ${input.contactMethod},
      TRUE,
      3,
      ${input.qualityScore},
      ${input.homeownerId ?? null}
    )
  `;

  const notifiedPros = await matchContractorsFromDb(
    input.serviceSlug,
    input.region,
    3
  );
  const leads = await listLeadsFromDb();
  const created = leads.find((l) => l.id === id)!;
  return { lead: created, notifiedPros };
}

export async function claimLeadSlotInDb(
  leadId: string,
  contractorId: string
): Promise<
  | {
      status: "ok";
      lead: LeadDto;
      claimedPro: { id: string; businessName: string };
      remainingCredits: number;
    }
  | { status: "not_found" }
  | { status: "already_claimed"; lead: LeadDto }
  | { status: "cap_reached"; lead: LeadDto }
  | { status: "insufficient_credits"; lead: LeadDto; leadCredits: number }
> {
  await ensureSchema();
  const sql = getSql();

  const leadRows = (await sql`
    SELECT id, service_slug, region, max_cap
    FROM leads
    WHERE id = ${leadId}
  `) as { id: string; service_slug: string; region: string; max_cap: number }[];

  const leadRow = leadRows[0];
  if (!leadRow) {
    return { status: "not_found" };
  }

  const existingClaims = (await sql`
    SELECT contractor_id FROM lead_claims WHERE lead_id = ${leadId}
  `) as { contractor_id: string }[];

  const claimedSet = new Set(existingClaims.map((c) => c.contractor_id));
  if (claimedSet.has(contractorId)) {
    const current = (
      await listLeadsFromDb({ unlockedForContractorId: contractorId })
    ).find((l) => l.id === leadId)!;
    return { status: "already_claimed", lead: current };
  }

  if (existingClaims.length >= Number(leadRow.max_cap)) {
    const current = (
      await listLeadsFromDb({ unlockedForContractorId: contractorId })
    ).find((l) => l.id === leadId)!;
    return { status: "cap_reached", lead: current };
  }

  const contractorRows = (await sql`
    SELECT
      c.id,
      c.business_name,
      c.lead_credits,
      COALESCE((
        SELECT SUM(po.requested_refund_credits)::int
        FROM payment_orders po
        WHERE po.contractor_id = c.id AND po.status = 'refund_requested'
      ), 0) AS reserved_refund_credits
    FROM contractors c
    WHERE c.id = ${contractorId} AND c.status = 'verified'
    LIMIT 1
  `) as {
    id: string;
    business_name: string;
    lead_credits: number;
    reserved_refund_credits: number;
  }[];

  const contractor = contractorRows[0];
  if (!contractor) {
    return { status: "not_found" };
  }

  const currentCredits = Math.max(
    0,
    Number(contractor.lead_credits ?? 0) - Number(contractor.reserved_refund_credits ?? 0)
  );
  if (currentCredits < 1) {
    const current = (
      await listLeadsFromDb({ unlockedForContractorId: contractorId })
    ).find((l) => l.id === leadId)!;
    return {
      status: "insufficient_credits",
      lead: current,
      leadCredits: currentCredits,
    };
  }

  // Lock lead & contractor in transaction before reading fresh READ COMMITTED snapshot for INSERT+UPDATE.
  const txnResults = (await sql.transaction((txn) => [
    txn`SELECT pg_advisory_xact_lock(hashtext(${`claim_lead:${leadId}`})) AS ok`,
    txn`SELECT pg_advisory_xact_lock(hashtext(${`claim_contractor:${contractor.id}`})) AS ok`,
    txn`
      WITH claim_insert AS (
        INSERT INTO lead_claims (lead_id, contractor_id, claimed_at)
        SELECT ${leadId}, c.id, NOW()
        FROM leads l, contractors c
        WHERE l.id = ${leadId}
          AND c.id = ${contractor.id}
          AND c.status = 'verified'
          AND (
            c.lead_credits - COALESCE((
              SELECT SUM(po.requested_refund_credits)::int
              FROM payment_orders po
              WHERE po.contractor_id = c.id AND po.status = 'refund_requested'
            ), 0)
          ) >= 1
          AND (SELECT COUNT(*)::int FROM lead_claims WHERE lead_id = ${leadId}) < LEAST(l.max_cap, 3)
        ON CONFLICT (lead_id, contractor_id) DO NOTHING
        RETURNING contractor_id
      )
      UPDATE contractors
      SET lead_credits = lead_credits - 1
      FROM claim_insert
      WHERE contractors.id = claim_insert.contractor_id
        AND contractors.lead_credits >= 1
      RETURNING contractors.lead_credits
    `,
  ])) as [unknown[], unknown[], { lead_credits: number }[]];
  const claimedRows = txnResults[2] ?? [];

  if (claimedRows.length > 0) {
    const updated = (
      await listLeadsFromDb({ unlockedForContractorId: contractorId })
    ).find((l) => l.id === leadId)!;
    return {
      status: "ok",
      lead: updated,
      claimedPro: { id: contractor.id, businessName: contractor.business_name },
      remainingCredits: Number(claimedRows[0].lead_credits),
    };
  }

  const refreshedCreditsRows = (await sql`
    SELECT lead_credits FROM contractors WHERE id = ${contractor.id} LIMIT 1
  `) as { lead_credits: number }[];
  const refreshedCredits = Number(refreshedCreditsRows[0]?.lead_credits ?? 0);

  const current = (
    await listLeadsFromDb({ unlockedForContractorId: contractorId })
  ).find((l) => l.id === leadId)!;
  if (refreshedCredits < 1) {
    return {
      status: "insufficient_credits",
      lead: current,
      leadCredits: refreshedCredits,
    };
  }
  return { status: "cap_reached", lead: current };
}

function docLabelForType(docType: string): string {
  return docType === "articles_of_incorporation"
    ? "Articles of Incorporation"
    : "Proof of Address (Bank Statement / Driver's Licence)";
}

export async function listContractorsAndApplications(): Promise<{
  contractors: MatchedProPreview[];
  applications: ContractorApplicationDto[];
}> {
  await ensureSchema();
  const sql = getSql();
  const [contractors, appRows, docRows] = await Promise.all([
    fetchVerifiedContractors(),
    sql`
      SELECT id, business_name, trade_slug, primary_region, license_number,
             contact_email, contact_phone, fsa_prefixes, email_verified, status, created_at
      FROM contractor_applications
      ORDER BY created_at DESC
      LIMIT 25
    `,
    sql`
      SELECT id, application_id, doc_type, file_name, mime_type, size_bytes, created_at
      FROM application_documents
      ORDER BY created_at ASC
    `,
  ]) as [
    MatchedProPreview[],
    {
      id: string;
      business_name: string;
      trade_slug: string;
      primary_region: string;
      license_number: string;
      contact_email: string;
      contact_phone: string;
      fsa_prefixes: string;
      email_verified: boolean;
      status: string;
      created_at: Date | string;
    }[],
    {
      id: string;
      application_id: string;
      doc_type: string;
      file_name: string;
      mime_type: string;
      size_bytes: number;
      created_at: Date | string;
    }[]
  ];

  const docsByApp = new Map<string, ApplicationDocumentDto[]>();
  for (const d of docRows) {
    const arr = docsByApp.get(d.application_id) ?? [];
    arr.push({
      id: d.id,
      docType: d.doc_type as ApplicationDocType,
      label: docLabelForType(d.doc_type),
      fileName: d.file_name,
      mimeType: d.mime_type,
      sizeBytes: Number(d.size_bytes),
      createdAt: formatRelativeTime(d.created_at),
    });
    docsByApp.set(d.application_id, arr);
  }

  return {
    contractors,
    applications: appRows.map((a) => ({
      id: a.id,
      businessName: a.business_name,
      tradeSlug: a.trade_slug,
      primaryRegion: a.primary_region,
      licenseNumber: a.license_number,
      contactEmail: a.contact_email,
      contactPhone: a.contact_phone,
      fsaPrefixes: a.fsa_prefixes,
      status: a.status,
      createdAt: formatRelativeTime(a.created_at),
      emailVerified: Boolean(a.email_verified),
      documents: docsByApp.get(a.id) ?? [],
    })),
  };
}

export async function createContractorApplicationInDb(input: {
  businessName: string;
  tradeSlug: string;
  primaryRegion: string;
  licenseNumber: string;
  contactEmail: string;
  contactPhone: string;
  fsaPrefixes: string;
  passwordHash?: string;
  emailVerified?: boolean;
  documents?: {
    docType: ApplicationDocType;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    contentBase64: string;
  }[];
}): Promise<ContractorApplicationDto> {
  await ensureSchema();
  const sql = getSql();
  const id = `PRO-APP-${Math.floor(1000 + Math.random() * 9000)}`;
  const cleanEmail = input.contactEmail.trim().toLowerCase();

  // Serialize by normalized email so concurrent sign-ups cannot bypass duplicate checks.
  const inserted = (await sql`
    WITH lock_acq AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtext(${`contractor_email:${cleanEmail}`})) AS locked
    ),
    existing_verified AS (
      SELECT 1
      FROM lock_acq, contractors
      WHERE status = 'verified'
        AND LOWER(TRIM(dispatch_email)) = ${cleanEmail}
      LIMIT 1
    ),
    existing_pending AS (
      SELECT 1
      FROM lock_acq, contractor_applications
      WHERE status = 'pending_review'
        AND LOWER(TRIM(contact_email)) = ${cleanEmail}
      LIMIT 1
    )
    INSERT INTO contractor_applications (
      id, business_name, trade_slug, primary_region, license_number,
      contact_email, contact_phone, fsa_prefixes, password_hash, email_verified, status
    )
    SELECT
      ${id},
      ${input.businessName},
      ${input.tradeSlug},
      ${input.primaryRegion},
      ${input.licenseNumber},
      ${cleanEmail},
      ${input.contactPhone},
      ${input.fsaPrefixes},
      ${input.passwordHash ?? ""},
      ${Boolean(input.emailVerified)},
      'pending_review'
    FROM lock_acq
    WHERE NOT EXISTS (SELECT 1 FROM existing_verified)
      AND NOT EXISTS (SELECT 1 FROM existing_pending)
    RETURNING id
  `) as { id: string }[];

  if (inserted.length === 0) {
    const conflict = await findContractorEmailConflictInDb(cleanEmail);
    throw new DuplicateContractorEmailError(conflict ?? "pending");
  }

  const savedDocs: ApplicationDocumentDto[] = [];
  for (const doc of input.documents ?? []) {
    const docId = `DOC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    await sql`
      INSERT INTO application_documents (
        id, application_id, doc_type, file_name, mime_type, size_bytes, content_base64
      ) VALUES (
        ${docId},
        ${id},
        ${doc.docType},
        ${doc.fileName},
        ${doc.mimeType},
        ${doc.sizeBytes},
        ${doc.contentBase64}
      )
    `;
    savedDocs.push({
      id: docId,
      docType: doc.docType,
      label: docLabelForType(doc.docType),
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      sizeBytes: doc.sizeBytes,
      createdAt: "Just now",
    });
  }

  return {
    id,
    businessName: input.businessName,
    tradeSlug: input.tradeSlug,
    primaryRegion: input.primaryRegion,
    licenseNumber: input.licenseNumber,
    contactEmail: cleanEmail,
    contactPhone: input.contactPhone,
    fsaPrefixes: input.fsaPrefixes,
    status: "pending_review",
    createdAt: "Just now",
    emailVerified: Boolean(input.emailVerified),
    documents: savedDocs,
  };
}

export async function getApplicationDocumentFromDb(
  applicationId: string,
  docId: string
): Promise<{
  id: string;
  applicationId: string;
  docType: ApplicationDocType;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentBase64: string;
} | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, application_id, doc_type, file_name, mime_type, size_bytes, content_base64
    FROM application_documents
    WHERE id = ${docId} AND application_id = ${applicationId}
    LIMIT 1
  `) as {
    id: string;
    application_id: string;
    doc_type: string;
    file_name: string;
    mime_type: string;
    size_bytes: number;
    content_base64: string;
  }[];

  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id,
    applicationId: r.application_id,
    docType: r.doc_type as ApplicationDocType,
    fileName: r.file_name,
    mimeType: r.mime_type,
    sizeBytes: Number(r.size_bytes),
    contentBase64: r.content_base64,
  };
}

export async function logNotificationInDb(input: {
  leadId?: string | null;
  recipientType: "homeowner" | "contractor";
  recipientName: string;
  recipientContact: string;
  channel: "SMS" | "Email";
  subject: string;
  body: string;
  provider: "twilio" | "resend" | "smtp" | "sandbox-log";
  status: "sent" | "simulated" | "failed";
  externalId?: string | null;
}): Promise<NotificationLogDto> {
  await ensureSchema();
  const sql = getSql();
  const id = `NTF-${Math.floor(1000 + Math.random() * 9000)}`;

  await sql`
    INSERT INTO notifications_log (
      id, lead_id, recipient_type, recipient_name, recipient_contact,
      channel, subject, body, provider, status, external_id
    ) VALUES (
      ${id},
      ${input.leadId ?? null},
      ${input.recipientType},
      ${input.recipientName},
      ${input.recipientContact},
      ${input.channel},
      ${input.subject},
      ${input.body},
      ${input.provider},
      ${input.status},
      ${input.externalId ?? null}
    )
  `;

  return {
    id,
    leadId: input.leadId ?? null,
    recipientType: input.recipientType,
    recipientName: input.recipientName,
    recipientContact: input.recipientContact,
    channel: input.channel,
    subject: input.subject,
    body: input.body,
    provider: input.provider,
    status: input.status,
    externalId: input.externalId ?? null,
    createdAt: "Just now",
  };
}

export async function listNotificationsFromDb(
  limit = 50
): Promise<NotificationLogDto[]> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, lead_id, recipient_type, recipient_name, recipient_contact,
           channel, subject, body, provider, status, external_id, created_at
    FROM notifications_log
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as {
    id: string;
    lead_id: string | null;
    recipient_type: "homeowner" | "contractor";
    recipient_name: string;
    recipient_contact: string;
    channel: "SMS" | "Email";
    subject: string;
    body: string;
    provider: "twilio" | "resend" | "smtp" | "sandbox-log";
    status: "sent" | "simulated" | "failed";
    external_id: string | null;
    created_at: Date | string;
  }[];

  return rows.map((r) => ({
    id: r.id,
    leadId: r.lead_id,
    recipientType: r.recipient_type,
    recipientName: r.recipient_name,
    recipientContact: r.recipient_contact,
    channel: r.channel,
    subject: r.subject,
    body: r.body,
    provider: r.provider,
    status: r.status,
    externalId: r.external_id,
    createdAt: formatRelativeTime(r.created_at),
  }));
}

export async function getLeadContactById(leadId: string): Promise<{
  id: string;
  homeownerName: string;
  homeownerPhone: string;
  homeownerEmail: string;
  contactMethod: "Call" | "SMS" | "Email";
  serviceSlug: string;
  serviceName: string;
  subTask: string;
  cityName: string;
  region: string;
  postalCode: string;
  urgency: string;
} | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, homeowner_name, homeowner_phone, homeowner_email, contact_method,
           service_slug, service_name, sub_task, city_name, region, postal_code, urgency
    FROM leads
    WHERE id = ${leadId}
  `) as {
    id: string;
    homeowner_name: string;
    homeowner_phone: string;
    homeowner_email: string;
    contact_method: "Call" | "SMS" | "Email";
    service_slug: string;
    service_name: string;
    sub_task: string;
    city_name: string;
    region: string;
    postal_code: string;
    urgency: string;
  }[];

  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    homeownerName: row.homeowner_name,
    homeownerPhone: row.homeowner_phone,
    homeownerEmail: row.homeowner_email,
    contactMethod: row.contact_method,
    serviceSlug: row.service_slug,
    serviceName: row.service_name,
    subTask: row.sub_task,
    cityName: row.city_name,
    region: row.region,
    postalCode: row.postal_code,
    urgency: row.urgency,
  };
}

export async function getAdminOverviewFromDb(): Promise<{
  stats: {
    totalLeads: number;
    openLeads: number;
    lockedLeads: number;
    verifiedPros: number;
    pendingApps: number;
    totalNotifications: number;
    pendingPayments: number;
    paidRevenueCadCents: number;
    demoLeadsCount: number;
    demoProsCount: number;
  };
  leads: AdminLeadDto[];
  applications: ContractorApplicationDto[];
  contractors: AdminContractorDto[];
  notifications: NotificationLogDto[];
  paymentOrders: PaymentOrderDto[];
  visits: SiteVisitStatsDto;
}> {
  await ensureSchema();
  const sql = getSql();

  const [
    baseLeads,
    rawContactRows,
    proData,
    rawContractorRows,
    notifications,
    paymentOrders,
    visits,
  ] = await Promise.all([
    listLeadsFromDb(),
    sql`SELECT id, homeowner_name, homeowner_phone, homeowner_email, is_demo FROM leads`,
    listContractorsAndApplications(),
    sql`
      SELECT id, business_name, city, rating, review_count, years_in_gta,
             credential_badge, eta_text, service_slugs, regions,
             access_code, dispatch_email, dispatch_phone, lead_credits, is_demo
      FROM contractors
      WHERE status = 'verified'
      ORDER BY is_demo ASC, rating DESC, review_count DESC
    `,
    listNotificationsFromDb(60),
    listPaymentOrdersFromDb(),
    getSiteVisitStatsFromDb(),
  ]);

  const contactRows = rawContactRows as {
    id: string;
    homeowner_name: string;
    homeowner_phone: string;
    homeowner_email: string;
    is_demo: boolean;
  }[];

  const contactMap = new Map(contactRows.map((c) => [c.id, c]));

  const leads: AdminLeadDto[] = baseLeads.map((l) => {
    const contact = contactMap.get(l.id);
    return {
      ...l,
      homeownerName: contact?.homeowner_name ?? l.homeownerName,
      homeownerPhone: contact?.homeowner_phone ?? "",
      homeownerEmail: contact?.homeowner_email ?? "",
      isDemo: Boolean(contact?.is_demo),
    };
  });

  const contractors: AdminContractorDto[] = (
    rawContractorRows as (ContractorRow & {
      access_code: string;
      dispatch_email: string;
      dispatch_phone: string;
      lead_credits: number;
      is_demo: boolean;
    })[]
  ).map((r) => ({
    id: r.id,
    businessName: r.business_name,
    city: r.city,
    rating: Number(r.rating),
    reviewCount: Number(r.review_count),
    yearsInGta: Number(r.years_in_gta),
    credentialBadge: r.credential_badge,
    etaText: r.eta_text,
    serviceSlugs: parseJsonArray(r.service_slugs),
    regions: parseJsonArray(r.regions),
    accessCode: r.access_code,
    dispatchEmail: r.dispatch_email,
    dispatchPhone: r.dispatch_phone,
    leadCredits: Number(r.lead_credits ?? 0),
    isDemo: Boolean(r.is_demo),
  }));

  return {
    stats: {
      totalLeads: leads.length,
      openLeads: leads.filter((l) => !l.isLocked).length,
      lockedLeads: leads.filter((l) => l.isLocked).length,
      verifiedPros: contractors.length,
      pendingApps: proData.applications.filter(
        (a) => a.status === "pending_review"
      ).length,
      totalNotifications: notifications.length,
      pendingPayments: paymentOrders.filter(
        (o) =>
          o.status === "pending_verification" ||
          o.status === "refund_requested"
      ).length,
      paidRevenueCadCents: paymentOrders
        .filter(
          (o) =>
            o.status === "paid" ||
            o.status === "refund_requested" ||
            o.status === "partially_refunded"
        )
        .reduce(
          (sum, o) =>
            sum + Math.max(0, o.amountCadCents - o.refundedAmountCadCents),
          0
        ),
      demoLeadsCount: leads.filter((l) => l.isDemo).length,
      demoProsCount: contractors.filter((c) => c.isDemo).length,
    },
    leads,
    applications: proData.applications,
    contractors,
    notifications,
    paymentOrders,
    visits,
  };
}

export async function recordSiteVisitInDb(
  path: string,
  visitorHash: string
): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql`
    INSERT INTO site_visits (path, visitor_hash)
    VALUES (${path}, ${visitorHash})
  `;
}

export async function getSiteVisitStatsFromDb(): Promise<SiteVisitStatsDto> {
  await ensureSchema();
  const sql = getSql();

  const [summaryRows, topPageRows] = await Promise.all([
    sql`
      SELECT
        COUNT(*)::int AS total_views,
        COUNT(DISTINCT visitor_hash)::int AS unique_visitors_all_time,
        COUNT(*) FILTER (
          WHERE visited_at >= (DATE_TRUNC('day', NOW() AT TIME ZONE 'America/Toronto') AT TIME ZONE 'America/Toronto')
        )::int AS today_views,
        COUNT(DISTINCT visitor_hash) FILTER (
          WHERE visited_at >= (DATE_TRUNC('day', NOW() AT TIME ZONE 'America/Toronto') AT TIME ZONE 'America/Toronto')
        )::int AS today_unique_visitors,
        COUNT(*) FILTER (
          WHERE visited_at >= NOW() - INTERVAL '7 days'
        )::int AS last_7_days_views
      FROM site_visits
    `,
    sql`
      SELECT
        path,
        COUNT(*)::int AS views,
        COUNT(DISTINCT visitor_hash)::int AS unique_visitors
      FROM site_visits
      GROUP BY path
      ORDER BY views DESC, path ASC
      LIMIT 15
    `,
  ]);

  const summary = (summaryRows as {
    total_views: number;
    unique_visitors_all_time: number;
    today_views: number;
    today_unique_visitors: number;
    last_7_days_views: number;
  }[])[0];

  const topPages = (topPageRows as {
    path: string;
    views: number;
    unique_visitors: number;
  }[]).map((r) => ({
    path: r.path,
    views: Number(r.views ?? 0),
    uniqueVisitors: Number(r.unique_visitors ?? 0),
  }));

  return {
    totalViews: Number(summary?.total_views ?? 0),
    uniqueVisitorsAllTime: Number(summary?.unique_visitors_all_time ?? 0),
    todayViews: Number(summary?.today_views ?? 0),
    todayUniqueVisitors: Number(summary?.today_unique_visitors ?? 0),
    last7DaysViews: Number(summary?.last_7_days_views ?? 0),
    topPages,
  };
}

export async function clearSiteVisitsInDb(): Promise<number> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`DELETE FROM site_visits RETURNING id`) as { id: string }[];
  return rows.length;
}

export async function reviewApplicationInDb(
  appId: string,
  decision: "approve" | "reject"
): Promise<{
  application: ContractorApplicationDto;
  promotedContractorId?: string;
  accessCode?: string;
} | null> {
  await ensureSchema();
  const sql = getSql();

  const rows = (await sql`
    SELECT id, business_name, trade_slug, primary_region, license_number,
           contact_email, contact_phone, fsa_prefixes, password_hash, email_verified, status, created_at
    FROM contractor_applications
    WHERE id = ${appId}
  `) as {
    id: string;
    business_name: string;
    trade_slug: string;
    primary_region: string;
    license_number: string;
    contact_email: string;
    contact_phone: string;
    fsa_prefixes: string;
    password_hash: string;
    email_verified: boolean;
    status: string;
    created_at: Date | string;
  }[];

  const row = rows[0];
  if (!row) return null;

  let promotedContractorId: string | undefined;
  let accessCode: string | undefined;
  if (decision === "approve") {
    promotedContractorId = `pro-app-${row.id.toLowerCase()}`;
    const conflict = await findContractorEmailConflictInDb(row.contact_email, {
      excludeContractorId: promotedContractorId,
      includePending: false,
    });
    if (conflict === "verified") {
      throw new DuplicateContractorEmailError(
        "verified",
        `Cannot approve: a verified contractor account already exists for ${row.contact_email}. Reject or delete the duplicate application instead.`
      );
    }
  }

  const nextStatus = decision === "approve" ? "approved" : "rejected";
  await sql`
    UPDATE contractor_applications
    SET status = ${nextStatus}
    WHERE id = ${appId}
  `;

  if (decision === "approve" && promotedContractorId) {
    accessCode = `HD-PRO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const cleanEmail = row.contact_email.trim().toLowerCase();
    await sql`
      INSERT INTO contractors (
        id, business_name, city, rating, review_count, years_in_gta,
        credential_badge, eta_text, service_slugs, regions, status,
        access_code, dispatch_email, dispatch_phone, password_hash, email_verified, is_demo
      ) VALUES (
        ${promotedContractorId},
        ${row.business_name},
        ${row.primary_region},
        5.0,
        12,
        5,
        ${row.license_number || "Verified Ontario Trade · WSIB Clear"},
        'Calls back in ~20 mins',
        ${JSON.stringify([row.trade_slug])}::jsonb,
        ${JSON.stringify([row.primary_region])}::jsonb,
        'verified',
        ${accessCode},
        ${cleanEmail},
        ${row.contact_phone},
        ${row.password_hash ?? ""},
        ${Boolean(row.email_verified)},
        FALSE
      )
      ON CONFLICT (id) DO UPDATE SET
        business_name = EXCLUDED.business_name,
        city = EXCLUDED.city,
        credential_badge = EXCLUDED.credential_badge,
        service_slugs = EXCLUDED.service_slugs,
        regions = EXCLUDED.regions,
        dispatch_email = EXCLUDED.dispatch_email,
        dispatch_phone = EXCLUDED.dispatch_phone,
        password_hash = CASE
          WHEN EXCLUDED.password_hash <> '' THEN EXCLUDED.password_hash
          ELSE contractors.password_hash
        END,
        email_verified = contractors.email_verified OR EXCLUDED.email_verified,
        status = 'verified'
    `;
  }

  return {
    application: {
      id: row.id,
      businessName: row.business_name,
      tradeSlug: row.trade_slug,
      primaryRegion: row.primary_region,
      licenseNumber: row.license_number,
      contactEmail: row.contact_email,
      contactPhone: row.contact_phone,
      fsaPrefixes: row.fsa_prefixes,
      status: nextStatus,
      createdAt: formatRelativeTime(row.created_at),
      emailVerified: Boolean(row.email_verified),
    },
    promotedContractorId,
    accessCode,
  };
}

export async function findContractorEmailConflictInDb(
  email: string,
  options?: { excludeContractorId?: string; includePending?: boolean }
): Promise<"verified" | "pending" | null> {
  await ensureSchema();
  const sql = getSql();
  const clean = email.trim().toLowerCase();
  if (!clean) return null;

  const verifiedRows = options?.excludeContractorId
    ? ((await sql`
        SELECT id FROM contractors
        WHERE status = 'verified'
          AND LOWER(TRIM(dispatch_email)) = ${clean}
          AND id <> ${options.excludeContractorId}
        LIMIT 1
      `) as { id: string }[])
    : ((await sql`
        SELECT id FROM contractors
        WHERE status = 'verified'
          AND LOWER(TRIM(dispatch_email)) = ${clean}
        LIMIT 1
      `) as { id: string }[]);

  if (verifiedRows.length > 0) {
    return "verified";
  }

  if (options?.includePending !== false) {
    const pendingRows = (await sql`
      SELECT id FROM contractor_applications
      WHERE status = 'pending_review'
        AND LOWER(TRIM(contact_email)) = ${clean}
      LIMIT 1
    `) as { id: string }[];
    if (pendingRows.length > 0) {
      return "pending";
    }
  }

  return null;
}

export async function isVerifiedContractorEmailInDb(
  email: string
): Promise<boolean> {
  return (await findContractorEmailConflictInDb(email, { includePending: false })) === "verified";
}

function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

export async function createEmailVerificationCodeInDb(
  email: string,
  purpose = "pro_signup"
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = email.trim().toLowerCase();

  const recentRows = (await sql`
    SELECT COUNT(*)::int AS count
    FROM email_verification_codes
    WHERE LOWER(email) = ${cleanEmail}
      AND purpose = ${purpose}
      AND created_at > NOW() - INTERVAL '15 minutes'
  `) as { count: number }[];

  if (Number(recentRows[0]?.count ?? 0) >= 5) {
    return {
      ok: false,
      error: "Too many verification codes sent recently. Wait a few minutes before retrying.",
    };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const id = `OTP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const codeHash = hashOtpCode(cleanEmail, code);

  await sql`
    INSERT INTO email_verification_codes (
      id, email, code_hash, purpose, expires_at
    ) VALUES (
      ${id},
      ${cleanEmail},
      ${codeHash},
      ${purpose},
      NOW() + INTERVAL '15 minutes'
    )
  `;

  return { ok: true, code };
}

export async function verifyEmailCodeInDb(
  email: string,
  code: string,
  purpose = "pro_signup"
): Promise<{ ok: true } | { ok: false; error: string }> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();

  const rows = (await sql`
    SELECT id, code_hash, expires_at, verified_at, attempts
    FROM email_verification_codes
    WHERE LOWER(email) = ${cleanEmail}
      AND purpose = ${purpose}
    ORDER BY created_at DESC
    LIMIT 1
  `) as {
    id: string;
    code_hash: string;
    expires_at: Date | string;
    verified_at: Date | string | null;
    attempts: number;
  }[];

  const latest = rows[0];
  if (!latest) {
    return {
      ok: false,
      error: "No verification code found for this email. Request a new code first.",
    };
  }
  if (latest.verified_at) {
    return { ok: false, error: "This code has already been used. Request a new code." };
  }
  if (Date.parse(String(latest.expires_at)) < Date.now()) {
    return { ok: false, error: "Verification code expired. Request a new 6-digit code." };
  }
  if (Number(latest.attempts ?? 0) >= 5) {
    return {
      ok: false,
      error: "Too many incorrect attempts. Request a new 6-digit code.",
    };
  }

  const submittedHash = hashOtpCode(cleanEmail, cleanCode);
  if (!safeCompareStrings(submittedHash, latest.code_hash)) {
    await sql`
      UPDATE email_verification_codes
      SET attempts = attempts + 1
      WHERE id = ${latest.id}
    `;
    return { ok: false, error: "Invalid 6-digit verification code." };
  }

  await sql`
    UPDATE email_verification_codes
    SET verified_at = NOW()
    WHERE id = ${latest.id}
  `;

  return { ok: true };
}

export async function verifyContractorLoginInDb(
  identifier: string,
  credentials: { password?: string; accessCode?: string }
): Promise<{ contractorId: string; businessName: string } | null> {
  await ensureSchema();
  const sql = getSql();
  const cleanId = identifier.trim().toLowerCase();
  const password = credentials.password ?? "";
  const cleanCode = (credentials.accessCode ?? "").trim().toUpperCase();
  if (!cleanId || (!password && !cleanCode)) return null;

  const rows = (await sql`
    SELECT id, business_name, access_code, password_hash
    FROM contractors
    WHERE status = 'verified'
      AND (
        LOWER(id) = ${cleanId}
        OR LOWER(TRIM(dispatch_email)) = ${cleanId}
        OR LOWER(TRIM(business_name)) = ${cleanId}
      )
    ORDER BY created_at DESC
    LIMIT 10
  `) as {
    id: string;
    business_name: string;
    access_code: string;
    password_hash: string;
  }[];

  if (rows.length === 0) return null;

  for (const match of rows) {
    if (password) {
      if (match.password_hash && verifyPassword(password, match.password_hash)) {
        return { contractorId: match.id, businessName: match.business_name };
      }
      continue;
    }

    if (
      match.access_code &&
      safeCompareStrings(cleanCode, match.access_code.trim().toUpperCase())
    ) {
      return { contractorId: match.id, businessName: match.business_name };
    }
  }

  return null;
}

export async function createVerifiedContractorInDb(input: {
  businessName: string;
  city: string;
  credentialBadge: string;
  serviceSlugs: string[];
  regions: string[];
  dispatchEmail: string;
  dispatchPhone: string;
}): Promise<AdminContractorDto> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = input.dispatchEmail.trim().toLowerCase();
  const conflict = await findContractorEmailConflictInDb(cleanEmail, {
    includePending: false,
  });
  if (conflict === "verified") {
    throw new DuplicateContractorEmailError(
      "verified",
      "A verified contractor already uses this dispatch email."
    );
  }
  const id = `pro-real-${crypto.randomBytes(3).toString("hex")}`;
  const accessCode = `HD-PRO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  await sql`
    INSERT INTO contractors (
      id, business_name, city, rating, review_count, years_in_gta,
      credential_badge, eta_text, service_slugs, regions, status,
      access_code, dispatch_email, dispatch_phone, is_demo
    ) VALUES (
      ${id},
      ${input.businessName},
      ${input.city},
      5.0,
      0,
      5,
      ${input.credentialBadge},
      'Calls back in ~15 mins',
      ${JSON.stringify(input.serviceSlugs)}::jsonb,
      ${JSON.stringify(input.regions)}::jsonb,
      'verified',
      ${accessCode},
      ${cleanEmail},
      ${input.dispatchPhone},
      FALSE
    )
  `;

  return {
    id,
    businessName: input.businessName,
    city: input.city,
    rating: 5.0,
    reviewCount: 0,
    yearsInGta: 5,
    credentialBadge: input.credentialBadge,
    etaText: "Calls back in ~15 mins",
    serviceSlugs: input.serviceSlugs,
    regions: input.regions,
    accessCode,
    dispatchEmail: input.dispatchEmail,
    dispatchPhone: input.dispatchPhone,
    leadCredits: 2,
    isDemo: false,
  };
}

export async function resetDemoDataInDb(mode: "demo_only" | "all_leads"): Promise<{
  deletedLeads: number;
  deletedPros: number;
  deletedNotifications: number;
}> {
  await ensureSchema();
  const sql = getSql();

  const deletedLeadsRows =
    mode === "all_leads"
      ? ((await sql`DELETE FROM leads RETURNING id`) as { id: string }[])
      : ((await sql`DELETE FROM leads WHERE is_demo = TRUE RETURNING id`) as {
          id: string;
        }[]);

  const deletedProsRows =
    mode === "demo_only"
      ? ((await sql`DELETE FROM contractors WHERE is_demo = TRUE RETURNING id`) as {
          id: string;
        }[])
      : [];

  const deletedNotifRows = (await sql`
    DELETE FROM notifications_log WHERE status = 'simulated' RETURNING id
  `) as { id: string }[];

  return {
    deletedLeads: deletedLeadsRows.length,
    deletedPros: deletedProsRows.length,
    deletedNotifications: deletedNotifRows.length,
  };
}

export async function countRecentLeadsByContact(
  email: string,
  phone: string
): Promise<number> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT COUNT(*)::int AS count
    FROM leads
    WHERE created_at > NOW() - INTERVAL '15 minutes'
      AND (
        (homeowner_email <> '' AND LOWER(homeowner_email) = LOWER(${email}))
        OR (homeowner_phone <> '' AND homeowner_phone = ${phone})
      )
  `) as { count: number }[];
  return rows[0]?.count ?? 0;
}

export async function updateLeadInDb(
  leadId: string,
  patch: { action?: "lock" | "reopen"; qualityScore?: number }
): Promise<LeadDto | null> {
  await ensureSchema();
  const sql = getSql();

  const rows = (await sql`
    SELECT id FROM leads WHERE id = ${leadId}
  `) as { id: string }[];
  if (rows.length === 0) return null;

  if (patch.action === "lock") {
    const counts = (await sql`
      SELECT COUNT(*)::int AS count FROM lead_claims WHERE lead_id = ${leadId}
    `) as { count: number }[];
    const count = counts[0]?.count ?? 0;
    await sql`UPDATE leads SET max_cap = ${count} WHERE id = ${leadId}`;
  } else if (patch.action === "reopen") {
    const counts = (await sql`
      SELECT COUNT(*)::int AS count FROM lead_claims WHERE lead_id = ${leadId}
    `) as { count: number }[];
    const count = counts[0]?.count ?? 0;
    const nextCap = Math.min(3, Math.max(3, count + 1));
    await sql`UPDATE leads SET max_cap = ${nextCap} WHERE id = ${leadId}`;
  }

  if (
    typeof patch.qualityScore === "number" &&
    patch.qualityScore >= 1 &&
    patch.qualityScore <= 100
  ) {
    const rounded = Math.round(patch.qualityScore);
    await sql`UPDATE leads SET quality_score = ${rounded} WHERE id = ${leadId}`;
  }

  const leads = await listLeadsFromDb();
  return leads.find((l) => l.id === leadId) ?? null;
}

export async function deleteLeadFromDb(leadId: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const deleted = (await sql`
    DELETE FROM leads WHERE id = ${leadId} RETURNING id
  `) as { id: string }[];
  return deleted.length > 0;
}

export async function deleteApplicationFromDb(appId: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const deleted = (await sql`
    DELETE FROM contractor_applications WHERE id = ${appId} RETURNING id
  `) as { id: string }[];
  return deleted.length > 0;
}

export async function deleteContractorFromDb(contractorId: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const deleted = (await sql`
    DELETE FROM contractors WHERE id = ${contractorId} RETURNING id
  `) as { id: string }[];
  return deleted.length > 0;
}

export async function deleteNotificationFromDb(notifId: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const deleted = (await sql`
    DELETE FROM notifications_log WHERE id = ${notifId} RETURNING id
  `) as { id: string }[];
  return deleted.length > 0;
}

export async function clearNotificationsFromDb(
  channel?: "SMS" | "Email"
): Promise<number> {
  await ensureSchema();
  const sql = getSql();
  const deleted = channel
    ? ((await sql`
        DELETE FROM notifications_log WHERE channel = ${channel} RETURNING id
      `) as { id: string }[])
    : ((await sql`
        DELETE FROM notifications_log RETURNING id
      `) as { id: string }[]);
  return deleted.length;
}

interface RawPaymentOrderRow {
  id: string;
  contractor_id: string;
  business_name?: string;
  dispatch_email?: string;
  pack_id: string;
  pack_name: string;
  credits: number;
  amount_cad_cents: number;
  payment_method: string;
  reference_code: string;
  status: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id?: string | null;
  stripe_refund_id?: string | null;
  refund_reason?: string;
  refunded_amount_cad_cents?: number;
  refunded_credits?: number;
  shortfall_credits?: number;
  requested_refund_cad_cents?: number;
  requested_refund_credits?: number;
  dispute_id?: string | null;
  dispute_status?: string;
  disputed_amount_cad_cents?: number;
  dispute_credits_held?: number;
  dispute_reason?: string;
  disputed_at?: Date | string | null;
  dispute_closed_at?: Date | string | null;
  payer_reference: string;
  notes: string;
  created_at: Date | string;
  paid_at: Date | string | null;
  refunded_at?: Date | string | null;
}

function mapPaymentOrderRow(r: RawPaymentOrderRow): PaymentOrderDto {
  return {
    id: r.id,
    contractorId: r.contractor_id,
    contractorName: r.business_name ?? r.contractor_id,
    contractorEmail: r.dispatch_email ?? "",
    packId: r.pack_id,
    packName: r.pack_name,
    credits: Number(r.credits),
    amountCadCents: Number(r.amount_cad_cents),
    refundedAmountCadCents: Number(r.refunded_amount_cad_cents ?? 0),
    refundedCredits: Number(r.refunded_credits ?? 0),
    shortfallCredits: Number(r.shortfall_credits ?? 0),
    requestedRefundCadCents: Number(r.requested_refund_cad_cents ?? 0),
    requestedRefundCredits: Number(r.requested_refund_credits ?? 0),
    paymentMethod: r.payment_method as PaymentMethodId,
    referenceCode: r.reference_code,
    status: r.status as PaymentOrderStatus,
    stripeSessionId: r.stripe_session_id,
    stripePaymentIntentId: r.stripe_payment_intent_id ?? null,
    stripeRefundId: r.stripe_refund_id ?? null,
    refundReason: r.refund_reason ?? "",
    disputeId: r.dispute_id ?? null,
    disputeStatus: r.dispute_status ?? "",
    disputedAmountCadCents: Number(r.disputed_amount_cad_cents ?? 0),
    disputeCreditsHeld: Number(r.dispute_credits_held ?? 0),
    disputeReason: r.dispute_reason ?? "",
    disputedAt: r.disputed_at ? formatRelativeTime(r.disputed_at) : null,
    disputeClosedAt: r.dispute_closed_at ? formatRelativeTime(r.dispute_closed_at) : null,
    payerReference: r.payer_reference ?? "",
    notes: r.notes ?? "",
    createdAt: formatRelativeTime(r.created_at),
    paidAt: r.paid_at ? formatRelativeTime(r.paid_at) : null,
    refundedAt: r.refunded_at ? formatRelativeTime(r.refunded_at) : null,
  };
}

export async function listPaymentOrdersFromDb(
  contractorId?: string,
  limit = 50
): Promise<PaymentOrderDto[]> {
  await ensureSchema();
  const sql = getSql();

  const rows = contractorId
    ? ((await sql`
        SELECT po.*, c.business_name, c.dispatch_email
        FROM payment_orders po
        JOIN contractors c ON c.id = po.contractor_id
        WHERE po.contractor_id = ${contractorId}
        ORDER BY po.created_at DESC
        LIMIT ${limit}
      `) as RawPaymentOrderRow[])
    : ((await sql`
        SELECT po.*, c.business_name, c.dispatch_email
        FROM payment_orders po
        JOIN contractors c ON c.id = po.contractor_id
        ORDER BY po.created_at DESC
        LIMIT ${limit}
      `) as RawPaymentOrderRow[]);

  return rows.map(mapPaymentOrderRow);
}

export async function getContractorBillingFromDb(contractorId: string): Promise<{
  contractorId: string;
  businessName: string;
  dispatchEmail: string;
  dispatchPhone: string;
  leadCredits: number;
  orders: PaymentOrderDto[];
} | null> {
  await ensureSchema();
  const sql = getSql();

  const rows = (await sql`
    SELECT id, business_name, dispatch_email, dispatch_phone, lead_credits
    FROM contractors
    WHERE id = ${contractorId} AND status = 'verified'
    LIMIT 1
  `) as {
    id: string;
    business_name: string;
    dispatch_email: string;
    dispatch_phone: string;
    lead_credits: number;
  }[];

  const c = rows[0];
  if (!c) return null;

  const orders = await listPaymentOrdersFromDb(contractorId, 25);
  return {
    contractorId: c.id,
    businessName: c.business_name,
    dispatchEmail: c.dispatch_email,
    dispatchPhone: c.dispatch_phone,
    leadCredits: Number(c.lead_credits ?? 0),
    orders,
  };
}

export async function getContractorAccountDetailsFromDb(
  contractorId: string
): Promise<ProAccountDetailsDto | null> {
  await ensureSchema();
  const sql = getSql();

  const rows = (await sql`
    SELECT id, business_name, city, rating, review_count, years_in_gta,
           credential_badge, eta_text, service_slugs, regions, status,
           access_code, dispatch_email, dispatch_phone, lead_credits,
           email_verified, created_at
    FROM contractors
    WHERE id = ${contractorId} AND status = 'verified'
    LIMIT 1
  `) as {
    id: string;
    business_name: string;
    city: string;
    rating: number;
    review_count: number;
    years_in_gta: number;
    credential_badge: string;
    eta_text: string;
    service_slugs: unknown;
    regions: unknown;
    status: string;
    access_code: string;
    dispatch_email: string;
    dispatch_phone: string;
    lead_credits: number;
    email_verified: boolean;
    created_at: Date | string;
  }[];

  const c = rows[0];
  if (!c) return null;

  const [orders, claimedRowsRaw] = await Promise.all([
    listPaymentOrdersFromDb(contractorId, 25),
    sql`
      SELECT lc.lead_id, lc.claimed_at,
             l.service_name, l.sub_task, l.city_name, l.region,
             l.postal_code, l.urgency, l.budget_range,
             l.homeowner_name, l.homeowner_phone, l.homeowner_email, l.contact_method
      FROM lead_claims lc
      JOIN leads l ON l.id = lc.lead_id
      WHERE lc.contractor_id = ${contractorId}
      ORDER BY lc.claimed_at DESC
      LIMIT 50
    `,
  ]);

  const claimedRows = claimedRowsRaw as {
    lead_id: string;
    claimed_at: Date | string;
    service_name: string;
    sub_task: string;
    city_name: string;
    region: string;
    postal_code: string;
    urgency: string;
    budget_range: string;
    homeowner_name: string;
    homeowner_phone: string;
    homeowner_email: string;
    contact_method: string;
  }[];

  return {
    contractorId: c.id,
    businessName: c.business_name,
    city: c.city,
    rating: Number(c.rating ?? 5.0),
    reviewCount: Number(c.review_count ?? 0),
    yearsInGta: Number(c.years_in_gta ?? 1),
    credentialBadge: c.credential_badge,
    etaText: c.eta_text,
    serviceSlugs: parseJsonArray(c.service_slugs),
    regions: parseJsonArray(c.regions),
    status: c.status,
    accessCode: c.access_code,
    dispatchEmail: c.dispatch_email,
    dispatchPhone: c.dispatch_phone,
    emailVerified: Boolean(c.email_verified),
    leadCredits: Number(c.lead_credits ?? 0),
    memberSince: toIsoString(c.created_at),
    claimedLeads: claimedRows.map((r) => ({
      leadId: r.lead_id,
      serviceName: r.service_name,
      subTask: r.sub_task,
      cityName: r.city_name,
      region: r.region,
      postalCode: r.postal_code,
      urgency: r.urgency,
      budgetRange: r.budget_range,
      homeownerName: r.homeowner_name,
      homeownerPhone: r.homeowner_phone,
      homeownerEmail: r.homeowner_email,
      contactMethod: r.contact_method,
      claimedAt: formatRelativeTime(r.claimed_at),
    })),
    orders,
  };
}

export async function getActiveVerifiedContractorInDb(
  contractorId: string
): Promise<{
  id: string;
  businessName: string;
  dispatchEmail: string;
  leadCredits: number;
} | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, business_name, dispatch_email, lead_credits
    FROM contractors
    WHERE id = ${contractorId} AND status = 'verified'
    LIMIT 1
  `) as {
    id: string;
    business_name: string;
    dispatch_email: string;
    lead_credits: number;
  }[];

  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    businessName: row.business_name,
    dispatchEmail: row.dispatch_email,
    leadCredits: Number(row.lead_credits ?? 0),
  };
}

export async function countRecentPendingOrdersInDb(
  contractorId: string,
  withinMinutes = 15
): Promise<number> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT COUNT(*)::int AS count
    FROM payment_orders
    WHERE contractor_id = ${contractorId}
      AND status IN ('pending_checkout', 'pending_verification')
      AND created_at > NOW() - (${withinMinutes} * INTERVAL '1 minute')
  `) as { count: number }[];
  return Number(rows[0]?.count ?? 0);
}

export async function createPaymentOrderInDb(input: {
  contractorId: string;
  packId: string;
  packName: string;
  credits: number;
  amountCadCents: number;
  paymentMethod: PaymentMethodId;
  status: PaymentOrderStatus;
  payerReference?: string;
  notes?: string;
}): Promise<PaymentOrderDto> {
  await ensureSchema();
  const sql = getSql();

  const active = await getActiveVerifiedContractorInDb(input.contractorId);
  if (!active) {
    throw new InactiveContractorError();
  }

  const id = `PAY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const prefix =
    input.paymentMethod === "interac"
      ? "HD-INT"
      : input.paymentMethod === "payoneer"
      ? "HD-PYN"
      : "HD-STR";
  const referenceCode = `${prefix}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  await sql`
    INSERT INTO payment_orders (
      id, contractor_id, pack_id, pack_name, credits, amount_cad_cents,
      payment_method, reference_code, status, payer_reference, notes
    ) VALUES (
      ${id},
      ${input.contractorId},
      ${input.packId},
      ${input.packName},
      ${input.credits},
      ${input.amountCadCents},
      ${input.paymentMethod},
      ${referenceCode},
      ${input.status},
      ${(input.payerReference ?? "").trim()},
      ${(input.notes ?? "").trim()}
    )
  `;

  const rows = (await sql`
    SELECT po.*, c.business_name, c.dispatch_email
    FROM payment_orders po
    JOIN contractors c ON c.id = po.contractor_id
    WHERE po.id = ${id}
    LIMIT 1
  `) as RawPaymentOrderRow[];

  return mapPaymentOrderRow(rows[0]);
}

export async function attachStripeSessionToOrderInDb(
  orderId: string,
  stripeSessionId: string
): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  const updated = (await sql`
    UPDATE payment_orders
    SET stripe_session_id = ${stripeSessionId}
    WHERE id = ${orderId}
      AND status = 'pending_checkout'
      AND (stripe_session_id IS NULL OR stripe_session_id = ${stripeSessionId})
    RETURNING id
  `) as { id: string }[];
  if (updated.length === 0) {
    throw new PaymentVerificationError(
      "Unable to bind Stripe Checkout Session to payment order.",
      409
    );
  }
}

async function resolveBoundPaymentOrderRow(params: {
  orderId?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string | null;
}): Promise<
  | (RawPaymentOrderRow & {
      lead_credits: number;
      contractor_status: string;
    })
  | null
> {
  const sql = getSql();

  const findById = async (id: string) =>
    (await sql`
      SELECT po.*, c.business_name, c.dispatch_email, c.lead_credits, c.status AS contractor_status
      FROM payment_orders po
      JOIN contractors c ON c.id = po.contractor_id
      WHERE po.id = ${id}
      LIMIT 1
    `) as (RawPaymentOrderRow & {
      lead_credits: number;
      contractor_status: string;
    })[];

  const findBySession = async (sessionId: string) =>
    (await sql`
      SELECT po.*, c.business_name, c.dispatch_email, c.lead_credits, c.status AS contractor_status
      FROM payment_orders po
      JOIN contractors c ON c.id = po.contractor_id
      WHERE po.stripe_session_id = ${sessionId}
      LIMIT 1
    `) as (RawPaymentOrderRow & {
      lead_credits: number;
      contractor_status: string;
    })[];

  const findByPaymentIntent = async (paymentIntentId: string) =>
    (await sql`
      SELECT po.*, c.business_name, c.dispatch_email, c.lead_credits, c.status AS contractor_status
      FROM payment_orders po
      JOIN contractors c ON c.id = po.contractor_id
      WHERE po.stripe_payment_intent_id = ${paymentIntentId}
      LIMIT 1
    `) as (RawPaymentOrderRow & {
      lead_credits: number;
      contractor_status: string;
    })[];

  let byOrder = params.orderId ? (await findById(params.orderId))[0] : undefined;
  const bySession = params.stripeSessionId
    ? (await findBySession(params.stripeSessionId))[0]
    : undefined;
  const byPi = params.stripePaymentIntentId
    ? (await findByPaymentIntent(params.stripePaymentIntentId))[0]
    : undefined;

  if (byOrder && bySession && byOrder.id !== bySession.id) {
    throw new PaymentVerificationError(
      "Stripe Checkout Session ID is already bound to a different order.",
      409
    );
  }
  if (byOrder && byPi && byOrder.id !== byPi.id) {
    throw new PaymentVerificationError(
      "Stripe PaymentIntent ID is already bound to a different order.",
      409
    );
  }
  if (bySession && byPi && bySession.id !== byPi.id) {
    throw new PaymentVerificationError(
      "Stripe Session and PaymentIntent refer to different orders.",
      409
    );
  }

  byOrder = byOrder ?? bySession ?? byPi;
  if (!byOrder) return null;

  if (
    params.stripeSessionId &&
    byOrder.stripe_session_id &&
    byOrder.stripe_session_id !== params.stripeSessionId
  ) {
    throw new PaymentVerificationError(
      "Order is already bound to a different Stripe Checkout Session.",
      409
    );
  }

  if (
    params.stripePaymentIntentId &&
    byOrder.stripe_payment_intent_id &&
    byOrder.stripe_payment_intent_id !== params.stripePaymentIntentId
  ) {
    throw new PaymentVerificationError(
      "Order is already bound to a different Stripe PaymentIntent.",
      409
    );
  }

  return byOrder;
}

export async function cancelCheckoutOrderInDb(params: {
  orderId?: string;
  stripeSessionId?: string;
  reason?: string;
  expectedContractorId?: string | null;
}): Promise<PaymentOrderDto | null> {
  await ensureSchema();
  const sql = getSql();
  const cleanReason = (params.reason ?? "Checkout session expired or failed").trim();

  const row = await resolveBoundPaymentOrderRow({
    orderId: params.orderId,
    stripeSessionId: params.stripeSessionId,
  });
  if (!row) return null;

  if (
    params.expectedContractorId &&
    row.contractor_id !== params.expectedContractorId
  ) {
    throw new PaymentVerificationError(
      "Order does not belong to the checkout session contractor.",
      403
    );
  }

  const updated = (await sql`
    UPDATE payment_orders
    SET status = 'cancelled',
        notes = CASE WHEN ${cleanReason} <> '' THEN ${cleanReason} ELSE notes END
    WHERE id = ${row.id}
      AND status = 'pending_checkout'
    RETURNING id
  `) as { id: string }[];

  if (updated.length === 0) return null;
  return getPaymentOrderByIdFromDb({ orderId: updated[0].id });
}

export async function reconcileStripeSessionOutcomeInDb(params: {
  eventId: string;
  eventType: string;
  orderId?: string;
  stripeSessionId?: string;
  expectedContractorId?: string | null;
  expectedPaymentMethod?: string | null;
  action: "cancel_pending" | "noop_if_exists";
  reason?: string;
}): Promise<{
  reconciled: boolean;
  duplicate: boolean;
  order: PaymentOrderDto | null;
}> {
  await ensureSchema();
  const sql = getSql();

  const row = await resolveBoundPaymentOrderRow({
    orderId: params.orderId,
    stripeSessionId: params.stripeSessionId,
  });
  if (!row) {
    return { reconciled: false, duplicate: false, order: null };
  }

  if (
    params.expectedContractorId &&
    row.contractor_id !== params.expectedContractorId
  ) {
    throw new PaymentVerificationError(
      "Order contractor mismatch during Stripe webhook reconciliation.",
      403
    );
  }
  if (
    params.expectedPaymentMethod &&
    row.payment_method !== params.expectedPaymentMethod
  ) {
    throw new PaymentVerificationError(
      "Order payment method mismatch during Stripe webhook reconciliation.",
      400
    );
  }

  const cleanReason = (params.reason ?? "").trim();

  if (params.action === "cancel_pending") {
    const txnResults = (await sql.transaction((txn) => [
      txn`SELECT pg_advisory_xact_lock(hashtext(${`stripe_event:${params.eventId}`})) AS ok`,
      txn`SELECT pg_advisory_xact_lock(hashtext(${`order:${row.id}`})) AS ok`,
      txn`
        WITH ins_evt AS (
          INSERT INTO stripe_webhook_events (event_id, event_type)
          VALUES (${params.eventId}, ${params.eventType})
          ON CONFLICT (event_id) DO NOTHING
          RETURNING event_id
        ),
        upd_order AS (
          UPDATE payment_orders
          SET status = 'cancelled',
              notes = CASE WHEN ${cleanReason} <> '' THEN ${cleanReason} ELSE notes END
          FROM ins_evt
          WHERE payment_orders.id = ${row.id}
            AND payment_orders.status = 'pending_checkout'
          RETURNING payment_orders.id
        )
        SELECT
          EXISTS(SELECT 1 FROM ins_evt) AS recorded,
          EXISTS(SELECT 1 FROM upd_order) AS cancelled
      `,
    ])) as [unknown[], unknown[], { recorded: boolean; cancelled: boolean }[]];
    const flag = txnResults[2]?.[0];
    const refreshed = await getPaymentOrderByIdFromDb({ orderId: row.id });
    return {
      reconciled: true,
      duplicate: !flag?.recorded,
      order: refreshed,
    };
  }

  const txnResults = (await sql.transaction((txn) => [
    txn`SELECT pg_advisory_xact_lock(hashtext(${`stripe_event:${params.eventId}`})) AS ok`,
    txn`
      INSERT INTO stripe_webhook_events (event_id, event_type)
      VALUES (${params.eventId}, ${params.eventType})
      ON CONFLICT (event_id) DO NOTHING
      RETURNING event_id
    `,
  ])) as [unknown[], { event_id: string }[]];
  const recorded = (txnResults[1]?.length ?? 0) > 0;
  return {
    reconciled: true,
    duplicate: !recorded,
    order: mapPaymentOrderRow(row),
  };
}

export async function hasProcessedStripeEventInDb(
  eventId: string
): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT event_id FROM stripe_webhook_events WHERE event_id = ${eventId} LIMIT 1
  `) as { event_id: string }[];
  return rows.length > 0;
}

export async function recordProcessedStripeEventInDb(
  eventId: string,
  eventType: string
): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const inserted = (await sql`
    INSERT INTO stripe_webhook_events (event_id, event_type)
    VALUES (${eventId}, ${eventType})
    ON CONFLICT (event_id) DO NOTHING
    RETURNING event_id
  `) as { event_id: string }[];
  return inserted.length > 0;
}

export async function submitManualPaymentProofInDb(
  orderId: string,
  contractorId: string,
  payerReference: string,
  notes?: string
): Promise<PaymentOrderDto | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE payment_orders
    SET payer_reference = ${payerReference.trim()},
        notes = ${notes?.trim() ?? ""},
        status = CASE WHEN status = 'pending_checkout' THEN 'pending_verification' ELSE status END
    WHERE id = ${orderId}
      AND contractor_id = ${contractorId}
      AND payment_method IN ('interac', 'payoneer')
      AND status IN ('pending_checkout', 'pending_verification')
    RETURNING id
  `) as { id: string }[];

  if (rows.length === 0) return null;

  const fullRows = (await sql`
    SELECT po.*, c.business_name, c.dispatch_email
    FROM payment_orders po
    JOIN contractors c ON c.id = po.contractor_id
    WHERE po.id = ${orderId}
    LIMIT 1
  `) as RawPaymentOrderRow[];
  return fullRows[0] ? mapPaymentOrderRow(fullRows[0]) : null;
}

export async function markPaymentOrderPaidInDb(params: {
  orderId?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string | null;
  expectedContractorId?: string | null;
  expectedPaymentMethod?: string | null;
  expectedAmountCadCents?: number | null;
  expectedCurrency?: string | null;
  requireManualMethod?: boolean;
  requireCardMethod?: boolean;
  stripeEvent?: { eventId: string; eventType: string };
}): Promise<{
  order: PaymentOrderDto;
  newCredits: number;
  alreadyPaid: boolean;
  duplicateEvent?: boolean;
} | null> {
  await ensureSchema();
  const sql = getSql();

  const row = await resolveBoundPaymentOrderRow({
    orderId: params.orderId,
    stripeSessionId: params.stripeSessionId,
    stripePaymentIntentId: params.stripePaymentIntentId,
  });
  if (!row) return null;

  if (row.contractor_status !== "verified") {
    throw new InactiveContractorError();
  }

  if (
    params.expectedContractorId &&
    row.contractor_id !== params.expectedContractorId
  ) {
    throw new PaymentVerificationError(
      "Order does not belong to the authenticated contractor.",
      403
    );
  }

  if (
    params.requireManualMethod &&
    row.payment_method !== "interac" &&
    row.payment_method !== "payoneer"
  ) {
    throw new PaymentVerificationError(
      "Card orders can only be marked paid after Stripe payment confirmation.",
      400
    );
  }

  if (
    params.requireCardMethod &&
    row.payment_method !== "credit_card" &&
    row.payment_method !== "debit_card"
  ) {
    throw new PaymentVerificationError(
      "Stripe checkout cannot settle a non-card payment order.",
      400
    );
  }

  if (
    params.expectedPaymentMethod &&
    row.payment_method !== params.expectedPaymentMethod
  ) {
    throw new PaymentVerificationError(
      `Payment method mismatch: expected ${row.payment_method}, received ${params.expectedPaymentMethod}.`,
      400
    );
  }

  const normalizedCurrency =
    typeof params.expectedCurrency === "string"
      ? params.expectedCurrency.trim().toLowerCase()
      : null;

  if (params.requireCardMethod && normalizedCurrency !== "cad") {
    throw new PaymentVerificationError(
      `Currency mismatch: expected CAD, received ${params.expectedCurrency ?? "missing"}.`,
      400
    );
  }
  if (normalizedCurrency !== null && normalizedCurrency !== "cad") {
    throw new PaymentVerificationError(
      `Currency mismatch: expected CAD, received ${params.expectedCurrency}.`,
      400
    );
  }

  if (
    params.requireCardMethod &&
    (typeof params.expectedAmountCadCents !== "number" ||
      !Number.isFinite(params.expectedAmountCadCents))
  ) {
    throw new PaymentVerificationError(
      "Paid amount is missing from Stripe checkout session.",
      400
    );
  }

  if (
    typeof params.expectedAmountCadCents === "number" &&
    params.expectedAmountCadCents !== Number(row.amount_cad_cents)
  ) {
    throw new PaymentVerificationError(
      `Paid amount mismatch: expected ${row.amount_cad_cents} cents, received ${params.expectedAmountCadCents}.`,
      400
    );
  }

  if (
    row.status === "paid" ||
    row.status === "refund_requested" ||
    row.status === "partially_refunded"
  ) {
    let duplicateEvent = false;
    if (params.stripeEvent) {
      const evRes = (await sql.transaction((txn) => [
        txn`SELECT pg_advisory_xact_lock(hashtext(${`stripe_event:${params.stripeEvent!.eventId}`})) AS ok`,
        txn`
          INSERT INTO stripe_webhook_events (event_id, event_type)
          VALUES (${params.stripeEvent!.eventId}, ${params.stripeEvent!.eventType})
          ON CONFLICT (event_id) DO NOTHING
          RETURNING event_id
        `,
      ])) as [unknown[], { event_id: string }[]];
      duplicateEvent = (evRes[1]?.length ?? 0) === 0;
    }
    return {
      order: mapPaymentOrderRow(row),
      newCredits: Number(row.lead_credits ?? 0),
      alreadyPaid: true,
      duplicateEvent,
    };
  }

  if (
    row.status === "cancelled" ||
    row.status === "rejected" ||
    row.status === "refunded" ||
    row.status === "disputed"
  ) {
    throw new PaymentVerificationError(
      `Order ${row.reference_code} is ${row.status} and cannot be credited.`,
      409
    );
  }

  const expectedStatus = params.requireManualMethod
    ? "pending_verification"
    : row.status;

  let updatedCreditsRows: { lead_credits: number }[] = [];
  let duplicateEvent = false;

  if (params.stripeEvent) {
    const evt = params.stripeEvent;
    const txnResults = (await sql.transaction((txn) => [
      txn`SELECT pg_advisory_xact_lock(hashtext(${`stripe_event:${evt.eventId}`})) AS ok`,
      txn`SELECT pg_advisory_xact_lock(hashtext(${`order:${row.id}`})) AS ok`,
      txn`
        WITH ins_evt AS (
          INSERT INTO stripe_webhook_events (event_id, event_type)
          VALUES (${evt.eventId}, ${evt.eventType})
          ON CONFLICT (event_id) DO NOTHING
          RETURNING event_id
        ),
        mark_paid AS (
          UPDATE payment_orders
          SET status = 'paid',
              paid_at = NOW(),
              stripe_session_id = COALESCE(${params.stripeSessionId ?? null}::text, payment_orders.stripe_session_id),
              stripe_payment_intent_id = COALESCE(${params.stripePaymentIntentId ?? null}::text, payment_orders.stripe_payment_intent_id)
          FROM ins_evt
          WHERE payment_orders.id = ${row.id}
            AND payment_orders.contractor_id = ${row.contractor_id}
            AND payment_orders.payment_method = ${row.payment_method}
            AND payment_orders.amount_cad_cents = ${Number(row.amount_cad_cents)}
            AND payment_orders.status = ${expectedStatus}
            AND payment_orders.status IN ('pending_checkout', 'pending_verification')
            AND (${params.stripeSessionId ?? null}::text IS NULL OR payment_orders.stripe_session_id IS NULL OR payment_orders.stripe_session_id = ${params.stripeSessionId ?? null}::text)
          RETURNING payment_orders.contractor_id, payment_orders.credits
        )
        UPDATE contractors
        SET lead_credits = contractors.lead_credits + GREATEST(0, mark_paid.credits - COALESCE(contractors.credit_deficit, 0)),
            credit_deficit = GREATEST(0, COALESCE(contractors.credit_deficit, 0) - mark_paid.credits)
        FROM mark_paid
        WHERE contractors.id = mark_paid.contractor_id
          AND contractors.status = 'verified'
        RETURNING contractors.lead_credits
      `,
      txn`SELECT event_id FROM stripe_webhook_events WHERE event_id = ${evt.eventId} LIMIT 1`,
    ])) as [unknown[], unknown[], { lead_credits: number }[], { event_id: string }[]];
    updatedCreditsRows = txnResults[2] ?? [];
    duplicateEvent = updatedCreditsRows.length === 0 && (txnResults[3]?.length ?? 0) > 0;
  } else {
    const txnResults = (await sql.transaction((txn) => [
      txn`SELECT pg_advisory_xact_lock(hashtext(${`order:${row.id}`})) AS ok`,
      txn`
        WITH mark_paid AS (
          UPDATE payment_orders
          SET status = 'paid',
              paid_at = NOW(),
              stripe_session_id = COALESCE(${params.stripeSessionId ?? null}::text, payment_orders.stripe_session_id),
              stripe_payment_intent_id = COALESCE(${params.stripePaymentIntentId ?? null}::text, payment_orders.stripe_payment_intent_id)
          WHERE payment_orders.id = ${row.id}
            AND payment_orders.contractor_id = ${row.contractor_id}
            AND payment_orders.payment_method = ${row.payment_method}
            AND payment_orders.amount_cad_cents = ${Number(row.amount_cad_cents)}
            AND payment_orders.status = ${expectedStatus}
            AND payment_orders.status IN ('pending_checkout', 'pending_verification')
            AND (${params.stripeSessionId ?? null}::text IS NULL OR payment_orders.stripe_session_id IS NULL OR payment_orders.stripe_session_id = ${params.stripeSessionId ?? null}::text)
          RETURNING payment_orders.contractor_id, payment_orders.credits
        )
        UPDATE contractors
        SET lead_credits = contractors.lead_credits + GREATEST(0, mark_paid.credits - COALESCE(contractors.credit_deficit, 0)),
            credit_deficit = GREATEST(0, COALESCE(contractors.credit_deficit, 0) - mark_paid.credits)
        FROM mark_paid
        WHERE contractors.id = mark_paid.contractor_id
          AND contractors.status = 'verified'
        RETURNING contractors.lead_credits
      `,
    ])) as [unknown[], { lead_credits: number }[]];
    updatedCreditsRows = txnResults[1] ?? [];
  }

  const refreshed = (await sql`
    SELECT po.*, c.business_name, c.dispatch_email, c.lead_credits
    FROM payment_orders po
    JOIN contractors c ON c.id = po.contractor_id
    WHERE po.id = ${row.id}
    LIMIT 1
  `) as (RawPaymentOrderRow & { lead_credits: number })[];

  return {
    order: mapPaymentOrderRow(refreshed[0]),
    newCredits: Number(updatedCreditsRows[0]?.lead_credits ?? refreshed[0].lead_credits ?? 0),
    alreadyPaid: updatedCreditsRows.length === 0,
    duplicateEvent,
  };
}

export async function rejectPaymentOrderInDb(
  orderId: string,
  reason?: string
): Promise<PaymentOrderDto | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE payment_orders
    SET status = 'rejected',
        notes = CASE WHEN ${reason?.trim() ?? ""} <> '' THEN ${reason?.trim() ?? ""} ELSE notes END
    WHERE id = ${orderId}
      AND status IN ('pending_checkout', 'pending_verification')
    RETURNING id
  `) as { id: string }[];

  if (rows.length === 0) return null;
  const fullRows = (await sql`
    SELECT po.*, c.business_name, c.dispatch_email
    FROM payment_orders po
    JOIN contractors c ON c.id = po.contractor_id
    WHERE po.id = ${orderId}
    LIMIT 1
  `) as RawPaymentOrderRow[];
  return fullRows[0] ? mapPaymentOrderRow(fullRows[0]) : null;
}

export async function getPaymentOrderByIdFromDb(params: {
  orderId?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
}): Promise<PaymentOrderDto | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = params.orderId
    ? ((await sql`
        SELECT po.*, c.business_name, c.dispatch_email
        FROM payment_orders po
        JOIN contractors c ON c.id = po.contractor_id
        WHERE po.id = ${params.orderId}
        LIMIT 1
      `) as RawPaymentOrderRow[])
    : params.stripeSessionId
    ? ((await sql`
        SELECT po.*, c.business_name, c.dispatch_email
        FROM payment_orders po
        JOIN contractors c ON c.id = po.contractor_id
        WHERE po.stripe_session_id = ${params.stripeSessionId}
        LIMIT 1
      `) as RawPaymentOrderRow[])
    : params.stripePaymentIntentId
    ? ((await sql`
        SELECT po.*, c.business_name, c.dispatch_email
        FROM payment_orders po
        JOIN contractors c ON c.id = po.contractor_id
        WHERE po.stripe_payment_intent_id = ${params.stripePaymentIntentId}
        LIMIT 1
      `) as RawPaymentOrderRow[])
    : [];

  return rows[0] ? mapPaymentOrderRow(rows[0]) : null;
}

export async function requestPaymentOrderRefundInDb(
  orderId: string,
  contractorId: string,
  input: {
    reason: string;
    amountCadCents?: number;
    creditsToReturn?: number;
  }
): Promise<PaymentOrderDto | null> {
  await ensureSchema();
  const sql = getSql();
  const existingRows = (await sql`
    SELECT
      po.*,
      c.business_name,
      c.dispatch_email,
      c.lead_credits AS contractor_credits,
      COALESCE((
        SELECT SUM(po2.requested_refund_credits)::int
        FROM payment_orders po2
        WHERE po2.contractor_id = c.id
          AND po2.status = 'refund_requested'
          AND po2.id <> po.id
      ), 0) AS other_reserved_credits
    FROM payment_orders po
    JOIN contractors c ON c.id = po.contractor_id
    WHERE po.id = ${orderId}
      AND po.contractor_id = ${contractorId}
      AND c.status = 'verified'
      AND po.status IN ('paid', 'partially_refunded')
    LIMIT 1
  `) as (RawPaymentOrderRow & {
    contractor_credits: number;
    other_reserved_credits: number;
  })[];

  const row = existingRows[0];
  if (!row) return null;

  const totalCents = Number(row.amount_cad_cents);
  const alreadyRefundedCents = Number(row.refunded_amount_cad_cents ?? 0);
  const remainingCents = Math.max(0, totalCents - alreadyRefundedCents);
  const remainingCredits = Math.max(
    0,
    Number(row.credits) - Number(row.refunded_credits ?? 0)
  );
  const availableBalance = Math.max(
    0,
    Number(row.contractor_credits ?? 0) - Number(row.other_reserved_credits ?? 0)
  );
  if (remainingCents <= 0) return null;

  const reqCents =
    typeof input.amountCadCents === "number" && Number.isFinite(input.amountCadCents)
      ? Math.min(remainingCents, Math.max(100, Math.round(input.amountCadCents)))
      : remainingCents;

  const reqCredits =
    typeof input.creditsToReturn === "number" && Number.isFinite(input.creditsToReturn)
      ? Math.min(remainingCredits, Math.max(0, Math.round(input.creditsToReturn)))
      : Math.min(
          remainingCredits,
          Math.max(
            0,
            Math.round((reqCents / Math.max(1, totalCents)) * Number(row.credits))
          )
        );

  if (reqCredits > availableBalance) {
    throw new RefundValidationError(
      `Cannot request refund for ${reqCredits} credits because only ${availableBalance} unused Lead Credits remain on your account.`,
      409
    );
  }

  await sql`
    UPDATE payment_orders
    SET status = 'refund_requested',
        refund_reason = ${input.reason.trim()},
        requested_refund_cad_cents = ${reqCents},
        requested_refund_credits = ${reqCredits}
    WHERE id = ${orderId}
      AND contractor_id = ${contractorId}
      AND status IN ('paid', 'partially_refunded')
  `;

  return getPaymentOrderByIdFromDb({ orderId });
}

export async function declinePaymentOrderRefundInDb(
  orderId: string,
  reason?: string
): Promise<PaymentOrderDto | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE payment_orders
    SET status = CASE
          WHEN COALESCE(refunded_amount_cad_cents, 0) > 0 THEN 'partially_refunded'
          ELSE 'paid'
        END,
        requested_refund_cad_cents = 0,
        requested_refund_credits = 0,
        notes = CASE WHEN ${reason?.trim() ?? ""} <> '' THEN ${reason?.trim() ?? ""} ELSE notes END
    WHERE id = ${orderId}
      AND status = 'refund_requested'
    RETURNING id
  `) as { id: string }[];

  if (rows.length === 0) return null;
  return getPaymentOrderByIdFromDb({ orderId });
}

export async function acquireAdminRefundLockInDb(
  orderId: string
): Promise<string | null> {
  await ensureSchema();
  const sql = getSql();
  const token = `RFLK-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  const locked = (await sql`
    UPDATE payment_orders
    SET refund_lock_token = ${token},
        refund_lock_until = NOW() + INTERVAL '60 seconds'
    WHERE id = ${orderId}
      AND status IN ('paid', 'refund_requested', 'partially_refunded')
      AND (refund_lock_until IS NULL OR refund_lock_until < NOW())
    RETURNING id
  `) as { id: string }[];
  return locked.length > 0 ? token : null;
}

export async function releaseAdminRefundLockInDb(
  orderId: string,
  lockToken: string
): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql`
    UPDATE payment_orders
    SET refund_lock_token = NULL,
        refund_lock_until = NULL
    WHERE id = ${orderId}
      AND refund_lock_token = ${lockToken}
  `;
}

export async function markPaymentOrderRefundedInDb(params: {
  orderId?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  expectedContractorId?: string | null;
  stripeRefundId?: string;
  reason?: string;
  source?: "admin" | "webhook";
  deltaCents?: number;
  deltaCredits?: number;
  cumulativeRefundedCents?: number;
  allowCreditShortfall?: boolean;
  stripeEvent?: { eventId: string; eventType: string };
}): Promise<{
  order: PaymentOrderDto;
  newCredits: number;
  refundedDeltaCents: number;
  deductedCredits: number;
  shortfallCredits: number;
  alreadyRefunded: boolean;
} | null> {
  await ensureSchema();
  const sql = getSql();

  const row = await resolveBoundPaymentOrderRow({
    orderId: params.orderId,
    stripeSessionId: params.stripeSessionId,
    stripePaymentIntentId: params.stripePaymentIntentId,
  });
  if (!row) return null;

  if (
    params.expectedContractorId &&
    row.contractor_id !== params.expectedContractorId
  ) {
    throw new PaymentVerificationError(
      "Refund order does not match contractor metadata.",
      403
    );
  }

  const cleanReason = params.reason?.trim() ?? "";
  const refundRecordId = `REF-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const source = params.source ?? "admin";
  const cumulativeParam =
    typeof params.cumulativeRefundedCents === "number" &&
    Number.isFinite(params.cumulativeRefundedCents)
      ? Math.max(0, Math.round(params.cumulativeRefundedCents))
      : null;
  const explicitDeltaCentsParam =
    typeof params.deltaCents === "number" && Number.isFinite(params.deltaCents)
      ? Math.max(1, Math.round(params.deltaCents))
      : null;
  const explicitDeltaCreditsParam =
    typeof params.deltaCredits === "number" && Number.isFinite(params.deltaCredits)
      ? Math.max(0, Math.round(params.deltaCredits))
      : null;
  const allowShortfall = Boolean(params.allowCreditShortfall);

  const txnResults = (await sql.transaction((txn) => [
    txn`SELECT pg_advisory_xact_lock(hashtext(${`order:${row.id}`})) AS ok`,
    txn`
      WITH locked_calc AS (
        SELECT
          po.id AS order_id,
          po.contractor_id,
          po.status AS current_status,
          po.amount_cad_cents,
          po.credits,
          COALESCE(po.refunded_amount_cad_cents, 0) AS prev_refunded_cents,
          COALESCE(po.refunded_credits, 0) AS prev_refunded_credits,
          c.lead_credits AS contractor_balance,
          EXISTS (
            SELECT 1 FROM payment_refunds pr
            WHERE ${params.stripeRefundId ?? null}::text IS NOT NULL
              AND pr.stripe_refund_id = ${params.stripeRefundId ?? null}::text
          ) AS dup_refund_id
        FROM payment_orders po
        JOIN contractors c ON c.id = po.contractor_id
        WHERE po.id = ${row.id}
      ),
      computed AS (
        SELECT
          *,
          GREATEST(0, amount_cad_cents - prev_refunded_cents) AS remaining_cents,
          GREATEST(0, credits - prev_refunded_credits) AS remaining_credits,
          CASE
            WHEN dup_refund_id OR current_status NOT IN ('paid', 'refund_requested', 'partially_refunded') THEN 0
            WHEN ${cumulativeParam}::int IS NOT NULL THEN
              LEAST(GREATEST(0, amount_cad_cents - prev_refunded_cents), GREATEST(0, LEAST(amount_cad_cents, ${cumulativeParam}::int) - prev_refunded_cents))
            WHEN ${explicitDeltaCentsParam}::int IS NOT NULL THEN
              LEAST(GREATEST(0, amount_cad_cents - prev_refunded_cents), ${explicitDeltaCentsParam}::int)
            ELSE
              GREATEST(0, amount_cad_cents - prev_refunded_cents)
          END AS applied_delta_cents
        FROM locked_calc
      ),
      credits_calc AS (
        SELECT
          *,
          (prev_refunded_cents + applied_delta_cents) >= amount_cad_cents AS is_full_after,
          CASE
            WHEN applied_delta_cents <= 0 THEN 0
            WHEN (prev_refunded_cents + applied_delta_cents) >= amount_cad_cents THEN remaining_credits
            WHEN ${explicitDeltaCreditsParam}::int IS NOT NULL THEN
              LEAST(remaining_credits, ${explicitDeltaCreditsParam}::int)
            ELSE
              LEAST(
                remaining_credits,
                GREATEST(0, ROUND((applied_delta_cents::numeric / GREATEST(1, amount_cad_cents)) * credits)::int)
              )
          END AS applied_credits
        FROM computed
      ),
      eligibility AS (
        SELECT
          *,
          LEAST(contractor_balance, applied_credits) AS actual_deducted_credits,
          GREATEST(0, applied_credits - contractor_balance) AS unrecovered_shortfall_credits,
          (${allowShortfall}::boolean OR applied_credits <= contractor_balance) AS shortfall_ok,
          CASE
            WHEN is_full_after THEN 'refunded'
            ELSE 'partially_refunded'
          END AS next_status
        FROM credits_calc
      ),
      ins_refund AS (
        INSERT INTO payment_refunds (
          id, order_id, stripe_refund_id, amount_cad_cents, credits_deducted, credit_shortfall, source, reason
        )
        SELECT
          ${refundRecordId},
          order_id,
          ${params.stripeRefundId ?? null}::text,
          applied_delta_cents,
          actual_deducted_credits,
          unrecovered_shortfall_credits,
          ${source},
          ${cleanReason}
        FROM eligibility
        WHERE NOT dup_refund_id
          AND applied_delta_cents > 0
          AND shortfall_ok
        ON CONFLICT (stripe_refund_id) DO NOTHING
        RETURNING order_id, amount_cad_cents, credits_deducted, credit_shortfall
      ),
      mark_refunded AS (
        UPDATE payment_orders
        SET status = eligibility.next_status,
            refunded_at = NOW(),
            refunded_amount_cad_cents = COALESCE(refunded_amount_cad_cents, 0) + ins_refund.amount_cad_cents,
            refunded_credits = COALESCE(refunded_credits, 0) + ins_refund.credits_deducted + ins_refund.credit_shortfall,
            shortfall_credits = COALESCE(shortfall_credits, 0) + ins_refund.credit_shortfall,
            requested_refund_cad_cents = 0,
            requested_refund_credits = 0,
            refund_lock_token = NULL,
            refund_lock_until = NULL,
            stripe_refund_id = COALESCE(${params.stripeRefundId ?? null}::text, stripe_refund_id),
            stripe_payment_intent_id = COALESCE(${params.stripePaymentIntentId ?? null}::text, stripe_payment_intent_id),
            refund_reason = CASE WHEN ${cleanReason} <> '' THEN ${cleanReason} ELSE refund_reason END
        FROM ins_refund, eligibility
        WHERE payment_orders.id = ins_refund.order_id
          AND payment_orders.status IN ('paid', 'refund_requested', 'partially_refunded')
        RETURNING payment_orders.contractor_id, ins_refund.amount_cad_cents, ins_refund.credits_deducted, ins_refund.credit_shortfall
      ),
      upd_contractor AS (
        UPDATE contractors
        SET lead_credits = GREATEST(contractors.lead_credits - mark_refunded.credits_deducted, 0),
            credit_deficit = COALESCE(contractors.credit_deficit, 0) + mark_refunded.credit_shortfall
        FROM mark_refunded
        WHERE contractors.id = mark_refunded.contractor_id
        RETURNING contractors.lead_credits
      )
      SELECT
        e.contractor_balance,
        e.applied_delta_cents,
        e.applied_credits,
        e.shortfall_ok,
        e.dup_refund_id,
        COALESCE((SELECT amount_cad_cents FROM mark_refunded LIMIT 1), 0) AS committed_delta_cents,
        COALESCE((SELECT credits_deducted FROM mark_refunded LIMIT 1), 0) AS committed_credits,
        COALESCE((SELECT credit_shortfall FROM mark_refunded LIMIT 1), 0) AS committed_shortfall_credits,
        (SELECT lead_credits FROM upd_contractor LIMIT 1) AS updated_balance
      FROM eligibility e
    `,
  ])) as [
    unknown[],
    {
      contractor_balance: number;
      applied_delta_cents: number;
      applied_credits: number;
      shortfall_ok: boolean;
      dup_refund_id: boolean;
      committed_delta_cents: number;
      committed_credits: number;
      committed_shortfall_credits: number;
      updated_balance: number | null;
    }[],
  ];

  const summary = txnResults[1]?.[0];
  if (summary && summary.applied_delta_cents > 0 && !summary.shortfall_ok) {
    throw new RefundValidationError(
      `Contractor only has ${summary.contractor_balance} unused credits remaining (refund deducts ${summary.applied_credits}). Confirm shortfall override if issuing a goodwill refund.`,
      409
    );
  }

  const refreshed = (await sql`
    SELECT po.*, c.business_name, c.dispatch_email, c.lead_credits
    FROM payment_orders po
    JOIN contractors c ON c.id = po.contractor_id
    WHERE po.id = ${row.id}
    LIMIT 1
  `) as (RawPaymentOrderRow & { lead_credits: number })[];

  const committedDelta = Number(summary?.committed_delta_cents ?? 0);
  const committedCredits = Number(summary?.committed_credits ?? 0);
  const committedShortfall = Number(summary?.committed_shortfall_credits ?? 0);

  return {
    order: mapPaymentOrderRow(refreshed[0]),
    newCredits: Number(summary?.updated_balance ?? refreshed[0].lead_credits ?? 0),
    refundedDeltaCents: committedDelta,
    deductedCredits: committedCredits,
    shortfallCredits: committedShortfall,
    alreadyRefunded: committedDelta === 0,
  };
}

export async function applyStripeDisputeEventInDb(params: {
  orderId?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  stripeDisputeId: string;
  chargeId?: string;
  disputeStatus: string;
  amountCadCents: number;
  reason?: string;
  action: "created" | "updated" | "funds_withdrawn" | "funds_reinstated" | "closed";
  eventCreatedAt?: number;
  stripeEvent?: { eventId: string; eventType: string };
}): Promise<{
  order: PaymentOrderDto;
  newCredits: number;
  creditsDelta: number;
  disputeStatus: string;
  duplicateEvent?: boolean;
  staleEventIgnored?: boolean;
} | null> {
  await ensureSchema();
  const sql = getSql();

  const row = await resolveBoundPaymentOrderRow({
    orderId: params.orderId,
    stripeSessionId: params.stripeSessionId,
    stripePaymentIntentId: params.stripePaymentIntentId,
  });
  if (!row) return null;

  const disputeRecordId = `DSP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const cleanReason = (params.reason ?? "").trim();
  const cleanChargeId = (params.chargeId ?? "").trim();
  const normalizedDisputeStatus = params.disputeStatus.trim().toLowerCase();
  const eventCreatedAt =
    typeof params.eventCreatedAt === "number" && Number.isFinite(params.eventCreatedAt)
      ? Math.max(0, Math.floor(params.eventCreatedAt))
      : 0;
  const isWonOutcome =
    params.action === "closed" &&
    (normalizedDisputeStatus === "won" ||
      normalizedDisputeStatus === "warning_closed" ||
      normalizedDisputeStatus === "prevented");
  const isLostOutcome =
    params.action === "closed" && normalizedDisputeStatus === "lost";
  const isOpenHoldAction =
    params.action === "created" || params.action === "funds_withdrawn";
  const fundsWithdrawnFlag =
    params.action === "funds_withdrawn"
      ? true
      : params.action === "funds_reinstated" || isWonOutcome
      ? false
      : null;

  const evtId = params.stripeEvent?.eventId ?? null;
  const evtType = params.stripeEvent?.eventType ?? "";

  const txnResults = (await sql.transaction((txn) => [
    txn`SELECT pg_advisory_xact_lock(hashtext(${`stripe_event:${evtId ?? params.stripeDisputeId}`})) AS ok`,
    txn`SELECT pg_advisory_xact_lock(hashtext(${`order:${row.id}`})) AS ok`,
    txn`SELECT pg_advisory_xact_lock(hashtext(${`dispute:${params.stripeDisputeId}`})) AS ok`,
    txn`
      WITH ins_evt AS (
        INSERT INTO stripe_webhook_events (event_id, event_type)
        SELECT ${evtId}::text, ${evtType}::text
        WHERE ${evtId}::text IS NOT NULL
        ON CONFLICT (event_id) DO NOTHING
        RETURNING event_id
      ),
      evt_guard AS (
        SELECT (${evtId}::text IS NULL OR EXISTS(SELECT 1 FROM ins_evt)) AS should_apply
      ),
      state_snapshot AS (
        SELECT
          po.id AS order_id,
          po.contractor_id,
          po.amount_cad_cents,
          po.credits,
          COALESCE(po.refunded_amount_cad_cents, 0) AS refunded_amount_cad_cents,
          COALESCE(po.refunded_credits, 0) AS refunded_credits,
          COALESCE(po.dispute_credits_held, 0) AS prev_held_credits,
          c.lead_credits AS contractor_balance,
          eg.should_apply,
          pd.status AS prev_dispute_status,
          pd.closed_at AS prev_closed_at,
          COALESCE(pd.last_event_created, 0) AS prev_last_event_created,
          COALESCE(pd.credit_shortfall, 0) AS prev_dispute_shortfall
        FROM evt_guard eg
        JOIN payment_orders po ON po.id = ${row.id}
        JOIN contractors c ON c.id = po.contractor_id
        LEFT JOIN payment_disputes pd ON pd.stripe_dispute_id = ${params.stripeDisputeId}
      ),
      ordering AS (
        SELECT
          *,
          (
            prev_closed_at IS NOT NULL
            OR COALESCE(prev_dispute_status, '') IN ('won', 'lost', 'warning_closed', 'prevented')
          ) AS prev_is_terminal,
          (
            ${eventCreatedAt}::bigint > 0
            AND prev_last_event_created > 0
            AND ${eventCreatedAt}::bigint < prev_last_event_created
          ) AS is_stale_timestamp
        FROM state_snapshot
      ),
      hold_calc AS (
        SELECT
          *,
          LEAST(amount_cad_cents, GREATEST(0, ${Math.round(params.amountCadCents)})) AS clamped_dispute_cents,
          GREATEST(0, credits - refunded_credits) AS unrefunded_credits,
          (
            should_apply
            AND NOT (prev_is_terminal AND ${params.action !== "closed"}::boolean)
            AND NOT (prev_is_terminal AND ${params.action === "closed"}::boolean AND is_stale_timestamp)
            AND (NOT is_stale_timestamp OR ${params.action === "closed"}::boolean)
          ) AS should_advance_state,
          CASE
            WHEN NOT should_apply THEN 0
            WHEN (${isOpenHoldAction}::boolean OR ${isLostOutcome}::boolean)
              AND prev_held_credits = 0
              AND prev_dispute_shortfall = 0
              AND COALESCE(prev_dispute_status, '') NOT IN ('won', 'warning_closed', 'prevented')
            THEN
              LEAST(
                GREATEST(0, credits - refunded_credits),
                GREATEST(
                  1,
                  ROUND((LEAST(amount_cad_cents, GREATEST(0, ${Math.round(params.amountCadCents)}))::numeric / GREATEST(1, amount_cad_cents)) * credits)::int
                )
              )
            ELSE 0
          END AS target_hold_credits,
          CASE
            WHEN NOT should_apply THEN 0
            WHEN ${isWonOutcome}::boolean AND prev_held_credits > 0 THEN prev_held_credits
            ELSE 0
          END AS credits_to_restore,
          CASE
            WHEN NOT should_apply THEN 0
            WHEN ${isWonOutcome}::boolean AND prev_dispute_shortfall > 0 THEN prev_dispute_shortfall
            ELSE 0
          END AS shortfall_to_clear
        FROM ordering
      ),
      split_hold AS (
        SELECT
          *,
          LEAST(contractor_balance, target_hold_credits) AS credits_to_deduct,
          GREATEST(0, target_hold_credits - contractor_balance) AS shortfall_to_add
        FROM hold_calc
      ),
      upsert_dispute AS (
        INSERT INTO payment_disputes (
          id, order_id, stripe_dispute_id, charge_id, amount_cad_cents,
          credits_held, credit_shortfall, status, reason, funds_withdrawn,
          last_event_created, last_action, created_at, updated_at, closed_at
        )
        SELECT
          ${disputeRecordId},
          order_id,
          ${params.stripeDisputeId},
          ${cleanChargeId},
          clamped_dispute_cents,
          credits_to_deduct,
          shortfall_to_add,
          ${normalizedDisputeStatus},
          ${cleanReason},
          COALESCE(${fundsWithdrawnFlag}::boolean, FALSE),
          ${eventCreatedAt}::bigint,
          ${params.action},
          NOW(),
          NOW(),
          CASE WHEN ${params.action === "closed"}::boolean THEN NOW() ELSE NULL END
        FROM split_hold
        WHERE should_apply
        ON CONFLICT (stripe_dispute_id) DO UPDATE SET
          status = CASE
            WHEN (payment_disputes.closed_at IS NOT NULL OR payment_disputes.status IN ('won', 'lost', 'warning_closed', 'prevented'))
              AND ${params.action !== "closed"}::boolean THEN payment_disputes.status
            WHEN (${eventCreatedAt}::bigint > 0 AND payment_disputes.last_event_created > 0 AND ${eventCreatedAt}::bigint < payment_disputes.last_event_created AND ${params.action !== "closed"}::boolean) THEN payment_disputes.status
            ELSE EXCLUDED.status
          END,
          reason = CASE
            WHEN (payment_disputes.closed_at IS NOT NULL OR payment_disputes.status IN ('won', 'lost', 'warning_closed', 'prevented'))
              AND ${params.action !== "closed"}::boolean THEN payment_disputes.reason
            WHEN (${eventCreatedAt}::bigint > 0 AND payment_disputes.last_event_created > 0 AND ${eventCreatedAt}::bigint < payment_disputes.last_event_created AND ${params.action !== "closed"}::boolean) THEN payment_disputes.reason
            WHEN EXCLUDED.reason <> '' THEN EXCLUDED.reason
            ELSE payment_disputes.reason
          END,
          charge_id = CASE WHEN EXCLUDED.charge_id <> '' THEN EXCLUDED.charge_id ELSE payment_disputes.charge_id END,
          funds_withdrawn = CASE
            WHEN (payment_disputes.closed_at IS NOT NULL OR payment_disputes.status IN ('won', 'lost', 'warning_closed', 'prevented'))
              AND ${params.action !== "closed"}::boolean THEN payment_disputes.funds_withdrawn
            WHEN (${eventCreatedAt}::bigint > 0 AND payment_disputes.last_event_created > 0 AND ${eventCreatedAt}::bigint < payment_disputes.last_event_created AND ${params.action !== "closed"}::boolean) THEN payment_disputes.funds_withdrawn
            ELSE COALESCE(${fundsWithdrawnFlag}::boolean, payment_disputes.funds_withdrawn)
          END,
          credits_held = CASE
            WHEN ${isWonOutcome}::boolean THEN 0
            WHEN payment_disputes.credits_held = 0 AND EXCLUDED.credits_held > 0 THEN EXCLUDED.credits_held
            ELSE payment_disputes.credits_held
          END,
          credit_shortfall = CASE
            WHEN ${isWonOutcome}::boolean THEN 0
            WHEN payment_disputes.credit_shortfall = 0 AND EXCLUDED.credit_shortfall > 0 THEN EXCLUDED.credit_shortfall
            ELSE payment_disputes.credit_shortfall
          END,
          last_event_created = GREATEST(COALESCE(payment_disputes.last_event_created, 0), ${eventCreatedAt}::bigint),
          last_action = CASE
            WHEN (payment_disputes.closed_at IS NOT NULL OR payment_disputes.status IN ('won', 'lost', 'warning_closed', 'prevented'))
              AND ${params.action !== "closed"}::boolean THEN payment_disputes.last_action
            WHEN (${eventCreatedAt}::bigint > 0 AND payment_disputes.last_event_created > 0 AND ${eventCreatedAt}::bigint < payment_disputes.last_event_created AND ${params.action !== "closed"}::boolean) THEN payment_disputes.last_action
            ELSE EXCLUDED.last_action
          END,
          updated_at = NOW(),
          closed_at = CASE
            WHEN ${params.action === "closed"}::boolean THEN COALESCE(payment_disputes.closed_at, NOW())
            ELSE payment_disputes.closed_at
          END
        RETURNING order_id
      ),
      upd_order AS (
        UPDATE payment_orders
        SET status = CASE
              WHEN NOT hc.should_advance_state THEN payment_orders.status
              WHEN ${isWonOutcome}::boolean THEN
                CASE WHEN payment_orders.refunded_amount_cad_cents > 0 THEN 'partially_refunded' ELSE 'paid' END
              WHEN ${isLostOutcome}::boolean OR ${isOpenHoldAction}::boolean OR payment_orders.status IN ('paid', 'refund_requested', 'partially_refunded', 'disputed') THEN 'disputed'
              ELSE payment_orders.status
            END,
            dispute_id = ${params.stripeDisputeId},
            dispute_status = CASE
              WHEN NOT hc.should_advance_state THEN payment_orders.dispute_status
              ELSE ${normalizedDisputeStatus}
            END,
            disputed_amount_cad_cents = CASE
              WHEN hc.should_advance_state AND ${isWonOutcome}::boolean THEN 0
              WHEN payment_orders.disputed_amount_cad_cents > 0 THEN payment_orders.disputed_amount_cad_cents
              WHEN hc.should_advance_state THEN hc.clamped_dispute_cents
              ELSE payment_orders.disputed_amount_cad_cents
            END,
            dispute_credits_held = CASE
              WHEN hc.should_advance_state AND ${isWonOutcome}::boolean THEN 0
              ELSE payment_orders.dispute_credits_held + hc.credits_to_deduct
            END,
            dispute_reason = CASE
              WHEN hc.should_advance_state AND ${cleanReason} <> '' THEN ${cleanReason}
              ELSE payment_orders.dispute_reason
            END,
            disputed_at = COALESCE(payment_orders.disputed_at, NOW()),
            dispute_closed_at = CASE
              WHEN hc.should_advance_state AND ${params.action === "closed"}::boolean THEN COALESCE(payment_orders.dispute_closed_at, NOW())
              ELSE payment_orders.dispute_closed_at
            END,
            stripe_payment_intent_id = COALESCE(${params.stripePaymentIntentId ?? null}::text, payment_orders.stripe_payment_intent_id)
        FROM upsert_dispute, split_hold hc
        WHERE payment_orders.id = upsert_dispute.order_id
        RETURNING payment_orders.contractor_id
      ),
      upd_contractor AS (
        UPDATE contractors
        SET lead_credits = GREATEST(0, contractors.lead_credits - hc.credits_to_deduct + hc.credits_to_restore),
            credit_deficit = GREATEST(0, COALESCE(contractors.credit_deficit, 0) + hc.shortfall_to_add - hc.shortfall_to_clear)
        FROM upd_order, split_hold hc
        WHERE contractors.id = upd_order.contractor_id
        RETURNING contractors.lead_credits
      )
      SELECT
        hc.should_apply,
        hc.should_advance_state,
        hc.credits_to_deduct,
        hc.credits_to_restore,
        (SELECT lead_credits FROM upd_contractor LIMIT 1) AS updated_balance
      FROM split_hold hc
    `,
  ])) as [
    unknown[],
    unknown[],
    unknown[],
    {
      should_apply: boolean;
      should_advance_state: boolean;
      credits_to_deduct: number;
      credits_to_restore: number;
      updated_balance: number | null;
    }[],
  ];

  const summary = txnResults[3]?.[0];
  const refreshed = (await sql`
    SELECT po.*, c.business_name, c.dispatch_email, c.lead_credits
    FROM payment_orders po
    JOIN contractors c ON c.id = po.contractor_id
    WHERE po.id = ${row.id}
    LIMIT 1
  `) as (RawPaymentOrderRow & { lead_credits: number })[];

  const creditsDelta = summary?.should_apply
    ? Number(summary.credits_to_restore ?? 0) - Number(summary.credits_to_deduct ?? 0)
    : 0;

  return {
    order: mapPaymentOrderRow(refreshed[0]),
    newCredits: Number(summary?.updated_balance ?? refreshed[0].lead_credits ?? 0),
    creditsDelta,
    disputeStatus: refreshed[0].dispute_status ?? normalizedDisputeStatus,
    duplicateEvent: summary ? !summary.should_apply : false,
    staleEventIgnored: summary ? Boolean(summary.should_apply && !summary.should_advance_state) : false,
  };
}

export async function adjustContractorCreditsInDb(
  contractorId: string,
  delta: number
): Promise<number | null> {
  await ensureSchema();
  const sql = getSql();
  const rows =
    delta > 0
      ? ((await sql`
          UPDATE contractors
          SET lead_credits = lead_credits + GREATEST(0, ${delta} - COALESCE(credit_deficit, 0)),
              credit_deficit = GREATEST(0, COALESCE(credit_deficit, 0) - ${delta})
          WHERE id = ${contractorId}
          RETURNING lead_credits
        `) as { lead_credits: number }[])
      : ((await sql`
          UPDATE contractors
          SET lead_credits = GREATEST(lead_credits + ${delta}, 0)
          WHERE id = ${contractorId}
          RETURNING lead_credits
        `) as { lead_credits: number }[]);
  return rows[0] ? Number(rows[0].lead_credits) : null;
}

export async function findHomeownerByEmailInDb(email: string): Promise<{
  id: string;
  fullName: string;
  email: string;
  phone: string;
  emailVerified: boolean;
} | null> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;

  const rows = (await sql`
    SELECT id, full_name, email, phone, email_verified
    FROM homeowners
    WHERE LOWER(TRIM(email)) = ${cleanEmail}
    LIMIT 1
  `) as {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    email_verified: boolean;
  }[];

  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    emailVerified: Boolean(row.email_verified),
  };
}

export async function createHomeownerInDb(input: {
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  emailVerified?: boolean;
}): Promise<{
  homeownerId: string;
  fullName: string;
  email: string;
  phone: string;
}> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = input.email.trim().toLowerCase();
  const id = `HM-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const inserted = (await sql`
    WITH lock_acq AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtext(${`homeowner_email:${cleanEmail}`})) AS locked
    ),
    existing AS (
      SELECT 1
      FROM lock_acq, homeowners
      WHERE LOWER(TRIM(email)) = ${cleanEmail}
      LIMIT 1
    )
    INSERT INTO homeowners (
      id, full_name, email, phone, password_hash, email_verified
    )
    SELECT
      ${id},
      ${input.fullName.trim()},
      ${cleanEmail},
      ${input.phone.trim()},
      ${input.passwordHash},
      ${Boolean(input.emailVerified)}
    FROM lock_acq
    WHERE NOT EXISTS (SELECT 1 FROM existing)
    RETURNING id, full_name, email, phone
  `) as {
    id: string;
    full_name: string;
    email: string;
    phone: string;
  }[];

  const row = inserted[0];
  if (!row) {
    throw new DuplicateHomeownerEmailError();
  }

  return {
    homeownerId: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
  };
}

export async function verifyHomeownerLoginInDb(
  email: string,
  password: string
): Promise<{
  homeownerId: string;
  fullName: string;
  email: string;
  phone: string;
} | null> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) return null;

  const rows = (await sql`
    SELECT id, full_name, email, phone, password_hash
    FROM homeowners
    WHERE LOWER(TRIM(email)) = ${cleanEmail}
    LIMIT 1
  `) as {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    password_hash: string;
  }[];

  const match = rows[0];
  if (!match || !match.password_hash) return null;
  if (!verifyPassword(password, match.password_hash)) return null;

  return {
    homeownerId: match.id,
    fullName: match.full_name,
    email: match.email,
    phone: match.phone,
  };
}

export async function getHomeownerAccountDetailsFromDb(
  homeownerId: string
): Promise<HomeownerAccountDto | null> {
  await ensureSchema();
  const sql = getSql();

  const rows = (await sql`
    SELECT id, full_name, email, phone, email_verified, created_at
    FROM homeowners
    WHERE id = ${homeownerId}
    LIMIT 1
  `) as {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    email_verified: boolean;
    created_at: Date | string;
  }[];

  const hm = rows[0];
  if (!hm) return null;

  const cleanEmail = hm.email.trim().toLowerCase();
  const leadRows = (await sql`
    SELECT id, created_at, service_name, sub_task, city_name, region,
           postal_code, urgency, budget_range, contact_method, max_cap
    FROM leads
    WHERE homeowner_id = ${hm.id}
       OR LOWER(TRIM(homeowner_email)) = ${cleanEmail}
    ORDER BY created_at DESC
    LIMIT 50
  `) as {
    id: string;
    created_at: Date | string;
    service_name: string;
    sub_task: string;
    city_name: string;
    region: string;
    postal_code: string;
    urgency: string;
    budget_range: string;
    contact_method: string;
    max_cap: number;
  }[];

  const leadIds = leadRows.map((l) => l.id);
  const claimsByLead = new Map<
    string,
    HomeownerLeadDto["claimedPros"]
  >();

  if (leadIds.length > 0) {
    const claimRows = (await sql`
      SELECT lc.lead_id, c.id AS contractor_id, c.business_name,
             c.city, c.rating, c.credential_badge, c.eta_text, lc.claimed_at
      FROM lead_claims lc
      JOIN contractors c ON c.id = lc.contractor_id
      WHERE lc.lead_id = ANY(${leadIds})
      ORDER BY lc.id ASC
    `) as {
      lead_id: string;
      contractor_id: string;
      business_name: string;
      city: string;
      rating: number;
      credential_badge: string;
      eta_text: string;
      claimed_at: Date | string;
    }[];

    for (const c of claimRows) {
      const list = claimsByLead.get(c.lead_id) ?? [];
      list.push({
        id: c.contractor_id,
        businessName: c.business_name,
        city: c.city,
        rating: Number(c.rating ?? 5.0),
        credentialBadge: c.credential_badge,
        etaText: c.eta_text,
        claimedAt: formatRelativeTime(c.claimed_at),
      });
      claimsByLead.set(c.lead_id, list);
    }
  }

  return {
    homeownerId: hm.id,
    fullName: hm.full_name,
    email: hm.email,
    phone: hm.phone,
    emailVerified: Boolean(hm.email_verified),
    memberSince: toIsoString(hm.created_at),
    leads: leadRows.map((l) => {
      const claimed = claimsByLead.get(l.id) ?? [];
      const maxCap = Number(l.max_cap ?? 3);
      return {
        id: l.id,
        createdAt: formatRelativeTime(l.created_at),
        serviceName: l.service_name,
        subTask: l.sub_task,
        cityName: l.city_name,
        region: l.region,
        postalCode: l.postal_code,
        urgency: l.urgency,
        budgetRange: l.budget_range,
        contactMethod: l.contact_method,
        claimedCount: claimed.length,
        maxCap,
        isLocked: claimed.length >= maxCap,
        claimedPros: claimed,
      };
    }),
  };
}

export async function closeLeadByHomeownerInDb(
  leadId: string,
  homeownerId: string,
  homeownerEmail: string
): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = homeownerEmail.trim().toLowerCase();

  const updated = (await sql`
    UPDATE leads
    SET max_cap = (
      SELECT COUNT(*)::int FROM lead_claims WHERE lead_id = ${leadId}
    )
    WHERE id = ${leadId}
      AND (
        homeowner_id = ${homeownerId}
        OR LOWER(TRIM(homeowner_email)) = ${cleanEmail}
      )
    RETURNING id
  `) as { id: string }[];

  return updated.length > 0;
}

export async function updateHomeownerPasswordByEmailInDb(
  email: string,
  passwordHash: string
): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return false;

  const updated = (await sql`
    UPDATE homeowners
    SET password_hash = ${passwordHash},
        email_verified = TRUE
    WHERE LOWER(TRIM(email)) = ${cleanEmail}
    RETURNING id
  `) as { id: string }[];

  return updated.length > 0;
}

export async function updateContractorPasswordByEmailInDb(
  email: string,
  passwordHash: string
): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return false;

  const updated = (await sql`
    UPDATE contractors
    SET password_hash = ${passwordHash},
        email_verified = TRUE
    WHERE status = 'verified'
      AND LOWER(TRIM(dispatch_email)) = ${cleanEmail}
    RETURNING id
  `) as { id: string }[];

  return updated.length > 0;
}
