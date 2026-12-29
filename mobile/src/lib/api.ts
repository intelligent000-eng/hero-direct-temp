import { API_BASE_URL } from "./theme";

export interface MatchedProPreview {
  id: string;
  businessName: string;
  city: string;
  rating: number;
  reviewCount: number;
  yearsInGta: number;
  credentialBadge: string;
  etaText: string;
  serviceSlugs: string[];
  regions: string[];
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
}

export interface SignedInContractor {
  contractorId: string;
  businessName: string;
}

export type PaymentMethodId =
  | "credit_card"
  | "debit_card"
  | "interac"
  | "payoneer";

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  amountCadCents: number;
  amountCadDisplay: string;
  perLeadDisplay: string;
  badge?: string;
}

export interface PaymentOrderDto {
  id: string;
  contractorId: string;
  packId: string;
  packName: string;
  credits: number;
  amountCadCents: number;
  paymentMethod: PaymentMethodId;
  referenceCode: string;
  status: string;
  payerReference: string;
  createdAt: string;
}

export interface BillingResponse {
  packs: CreditPack[];
  providers: {
    stripeConfigured: boolean;
    interacDepositEmail: string;
    payoneerAccountEmail: string;
  };
  billing: {
    leadCredits: number;
    orders: PaymentOrderDto[];
  } | null;
}

export interface CreateLeadPayload {
  serviceSlug: string;
  subTask: string;
  citySlug: string;
  postalCode: string;
  propertyType: string;
  urgency: string;
  budgetRange: string;
  notes: string;
  homeownerName: string;
  homeownerPhone: string;
  homeownerEmail: string;
  contactMethod: "Call" | "SMS" | "Email";
  caslConsent: boolean;
}

export interface PickedDocAsset {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
  file?: File;
}

export interface CreateProApplicationPayload {
  businessName: string;
  tradeSlug: string;
  primaryRegion: string;
  licenseNumber: string;
  contactEmail: string;
  contactPhone: string;
  fsaPrefixes: string;
  password: string;
  emailVerificationToken: string;
  proofOfAddress: PickedDocAsset;
  articlesOfIncorporation: PickedDocAsset;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(`Unexpected response (${res.status}) from server.`);
  }
  if (!res.ok) {
    const errMsg =
      typeof parsed.error === "string"
        ? parsed.error
        : `Request failed with status ${res.status}.`;
    throw Object.assign(new Error(errMsg), { data: parsed, status: res.status });
  }
  return parsed as T;
}

function buildHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchContractorSession(token?: string | null): Promise<{
  authenticated: boolean;
  contractor: SignedInContractor | null;
}> {
  const res = await fetch(`${API_BASE_URL}/api/auth/contractor`, {
    method: "GET",
    headers: buildHeaders(token),
  });
  return parseJsonResponse(res);
}

export async function signInContractor(
  identifier: string,
  credentials: { password?: string; accessCode?: string }
): Promise<{
  authenticated: boolean;
  contractor: SignedInContractor;
  token: string;
}> {
  const res = await fetch(`${API_BASE_URL}/api/auth/contractor`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({
      identifier,
      password: credentials.password,
      accessCode: credentials.accessCode,
    }),
  });
  return parseJsonResponse(res);
}

export async function sendProVerificationCode(
  email: string,
  businessName?: string
): Promise<{ ok: boolean; email: string; expiresInMinutes: number }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/contractor/send-code`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ email, businessName }),
  });
  return parseJsonResponse(res);
}

export async function verifyProEmailCode(
  email: string,
  code: string
): Promise<{ verified: boolean; email: string; verificationToken: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/contractor/verify-code`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ email, code }),
  });
  return parseJsonResponse(res);
}

export async function signOutContractor(token?: string | null): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/auth/contractor`, {
      method: "DELETE",
      headers: buildHeaders(token),
    });
  } catch {
    // Clearing local token is sufficient for stateless Bearer auth.
  }
}

export async function fetchLeads(params: {
  region?: string;
  service?: string;
  token?: string | null;
}): Promise<{ leads: LeadDto[] }> {
  const qs = new URLSearchParams();
  if (params.region && params.region !== "All GTA") {
    qs.set("region", params.region);
  }
  if (params.service && params.service !== "all") {
    qs.set("service", params.service);
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`${API_BASE_URL}/api/leads${suffix}`, {
    method: "GET",
    headers: buildHeaders(params.token),
  });
  return parseJsonResponse(res);
}

export async function submitLead(payload: CreateLeadPayload): Promise<{
  lead: LeadDto;
  notifiedPros: MatchedProPreview[];
  notificationsCount: number;
}> {
  const res = await fetch(`${API_BASE_URL}/api/leads`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function claimLeadSlot(
  leadId: string,
  token: string
): Promise<{ lead: LeadDto; claimedPro: { id: string; businessName: string } }> {
  const res = await fetch(
    `${API_BASE_URL}/api/leads/${encodeURIComponent(leadId)}/claim`,
    {
      method: "POST",
      headers: buildHeaders(token),
    }
  );
  return parseJsonResponse(res);
}

export async function fetchProsAndApplications(): Promise<{
  contractors: MatchedProPreview[];
  applications: ContractorApplicationDto[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/pros`, {
    method: "GET",
    headers: buildHeaders(),
  });
  return parseJsonResponse(res);
}

export async function submitProApplication(
  payload: CreateProApplicationPayload
): Promise<{ application: ContractorApplicationDto }> {
  const formData = new FormData();
  formData.append("businessName", payload.businessName);
  formData.append("tradeSlug", payload.tradeSlug);
  formData.append("primaryRegion", payload.primaryRegion);
  formData.append("licenseNumber", payload.licenseNumber);
  formData.append("contactEmail", payload.contactEmail);
  formData.append("contactPhone", payload.contactPhone);
  formData.append("fsaPrefixes", payload.fsaPrefixes);
  formData.append("password", payload.password);
  formData.append("emailVerificationToken", payload.emailVerificationToken);

  const appendAsset = (field: string, asset: PickedDocAsset) => {
    if (asset.file) {
      formData.append(field, asset.file);
    } else {
      formData.append(field, {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType || "application/pdf",
      } as unknown as Blob);
    }
  };

  appendAsset("proofOfAddress", payload.proofOfAddress);
  appendAsset("articlesOfIncorporation", payload.articlesOfIncorporation);

  const res = await fetch(`${API_BASE_URL}/api/pros`, {
    method: "POST",
    body: formData,
  });
  return parseJsonResponse(res);
}

export async function fetchBilling(
  token?: string | null
): Promise<BillingResponse> {
  const res = await fetch(`${API_BASE_URL}/api/payments`, {
    method: "GET",
    headers: buildHeaders(token),
  });
  return parseJsonResponse(res);
}

export async function startCheckout(params: {
  token: string;
  packId: string;
  paymentMethod: PaymentMethodId;
}): Promise<{
  order: PaymentOrderDto;
  checkoutUrl?: string;
  instructions?: {
    depositEmail: string;
    referenceCode: string;
    amountCadDisplay: string;
    steps: string[];
  };
}> {
  const res = await fetch(`${API_BASE_URL}/api/payments/checkout`, {
    method: "POST",
    headers: buildHeaders(params.token),
    body: JSON.stringify({
      packId: params.packId,
      paymentMethod: params.paymentMethod,
    }),
  });
  return parseJsonResponse(res);
}

export async function submitPaymentProof(params: {
  token: string;
  orderId: string;
  payerReference: string;
}): Promise<{ order: PaymentOrderDto }> {
  const res = await fetch(
    `${API_BASE_URL}/api/payments/${encodeURIComponent(params.orderId)}/proof`,
    {
      method: "POST",
      headers: buildHeaders(params.token),
      body: JSON.stringify({ payerReference: params.payerReference }),
    }
  );
  return parseJsonResponse(res);
}
