export type PaymentMethodId =
  | "credit_card"
  | "debit_card"
  | "interac"
  | "payoneer";

export type PaymentOrderStatus =
  | "pending_checkout"
  | "pending_verification"
  | "paid"
  | "refund_requested"
  | "partially_refunded"
  | "refunded"
  | "disputed"
  | "rejected"
  | "cancelled";

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  amountCadCents: number;
  amountCadDisplay: string;
  perLeadDisplay: string;
  badge?: string;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "pack_single",
    name: "Single Lead Slot",
    credits: 1,
    amountCadCents: 2500,
    amountCadDisplay: "$25 CAD",
    perLeadDisplay: "$25 / lead",
  },
  {
    id: "pack_starter",
    name: "Starter Pack",
    credits: 4,
    amountCadCents: 10000,
    amountCadDisplay: "$100 CAD",
    perLeadDisplay: "$25 / lead",
  },
  {
    id: "pack_growth",
    name: "Growth Pack",
    credits: 11,
    amountCadCents: 25000,
    amountCadDisplay: "$250 CAD",
    perLeadDisplay: "$22.73 / lead",
    badge: "+1 Bonus Credit",
  },
  {
    id: "pack_scale",
    name: "Scale Pack",
    credits: 24,
    amountCadCents: 50000,
    amountCadDisplay: "$500 CAD",
    perLeadDisplay: "$20.83 / lead",
    badge: "+4 Bonus Credits",
  },
];

export const PAYMENT_METHODS: {
  id: PaymentMethodId;
  label: string;
  subtitle: string;
  instant: boolean;
}[] = [
  {
    id: "credit_card",
    label: "Credit Card",
    subtitle: "Visa, Mastercard, Amex (Stripe Checkout)",
    instant: true,
  },
  {
    id: "debit_card",
    label: "Debit Card",
    subtitle: "Visa Debit & Debit Mastercard (Stripe Checkout)",
    instant: true,
  },
  {
    id: "interac",
    label: "Interac e-Transfer",
    subtitle: "Canadian bank transfer to info@hero-direct.ca",
    instant: false,
  },
  {
    id: "payoneer",
    label: "Payoneer",
    subtitle: "Send CAD/USD via Payoneer account transfer",
    instant: false,
  },
];

export function getCreditPackById(id: string): CreditPack | undefined {
  return CREDIT_PACKS.find((p) => p.id === id);
}

export function getInteracDepositEmail(): string {
  return process.env.INTERAC_DEPOSIT_EMAIL?.trim() || "info@hero-direct.ca";
}

export function getPayoneerAccountEmail(): string {
  return process.env.PAYONEER_ACCOUNT_EMAIL?.trim() || "info@hero-direct.ca";
}

export function getPaymentProviderStatus() {
  return {
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    stripeWebhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim()),
    interacDepositEmail: getInteracDepositEmail(),
    payoneerAccountEmail: getPayoneerAccountEmail(),
  };
}

const CANONICAL_ORIGINS = new Set([
  "https://www.hero-direct.ca",
  "https://hero-direct.ca",
]);

function isLocalDevOrigin(parsed: URL): boolean {
  return (
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
  );
}

function isAllowedOrigin(
  parsed: URL,
  allowed: Set<string>,
  allowLocalhost: boolean
): boolean {
  if (parsed.username || parsed.password) {
    return false;
  }
  const validScheme =
    parsed.protocol === "https:" || (allowLocalhost && isLocalDevOrigin(parsed));
  return validScheme && allowed.has(parsed.origin);
}

/**
 * Validates checkout redirect origins against an explicit canonical allowlist to prevent open redirects.
 */
export function resolveSafeReturnOrigin(candidate?: string | null): string {
  const allowLocalhost =
    process.env.NODE_ENV !== "production" && process.env.VERCEL !== "1";
  const allowed = new Set(CANONICAL_ORIGINS);
  if (allowLocalhost) {
    allowed.add("http://localhost:3000");
    allowed.add("http://127.0.0.1:3000");
  }

  let fallbackOrigin = "https://www.hero-direct.ca";
  const envOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envOrigin) {
    try {
      const parsedEnv = new URL(envOrigin);
      const validEnvScheme =
        parsedEnv.protocol === "https:" ||
        (allowLocalhost && isLocalDevOrigin(parsedEnv));
      if (!parsedEnv.username && !parsedEnv.password && validEnvScheme) {
        allowed.add(parsedEnv.origin);
        fallbackOrigin = parsedEnv.origin;
      }
    } catch {
      // Ignore malformed env origin
    }
  }

  if (candidate) {
    try {
      const parsed = new URL(candidate.trim());
      if (isAllowedOrigin(parsed, allowed, allowLocalhost)) {
        return parsed.origin;
      }
    } catch {
      // Fall back to canonical production origin
    }
  }

  return fallbackOrigin;
}
