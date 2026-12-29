import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "hd_admin_session";
export const PRO_COOKIE_NAME = "hd_pro_session";
export const HOMEOWNER_COOKIE_NAME = "hd_homeowner_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionPayload {
  role: "admin";
  exp: number;
}

export interface ContractorSessionPayload {
  role: "contractor";
  contractorId: string;
  businessName: string;
  exp: number;
}

export interface HomeownerSessionPayload {
  role: "homeowner";
  homeownerId: string;
  fullName: string;
  email: string;
  exp: number;
}

function getAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : null;
}

function signToken(payload: object): string {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured.");
  }
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token) return null;
  const secret = getAuthSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (typeof parsed.exp !== "number" || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminPasscode(input: string): boolean {
  const expected = process.env.ADMIN_PASSCODE?.trim();
  if (!expected) return false;
  return safeCompareStrings(input.trim(), expected);
}

export function extractBearerToken(request?: Request): string | undefined {
  const header = request?.headers.get("authorization");
  if (!header) return undefined;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1]?.trim() || undefined;
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  const parsed = verifyToken<AdminSessionPayload>(token);
  return parsed?.role === "admin" ? parsed : null;
}

export async function getContractorSession(
  request?: Request
): Promise<ContractorSessionPayload | null> {
  const bearerToken = extractBearerToken(request);
  if (bearerToken) {
    const parsedBearer = verifyToken<ContractorSessionPayload>(bearerToken);
    if (parsedBearer?.role === "contractor") {
      return parsedBearer;
    }
  }
  const store = await cookies();
  const token = store.get(PRO_COOKIE_NAME)?.value;
  const parsed = verifyToken<ContractorSessionPayload>(token);
  return parsed?.role === "contractor" ? parsed : null;
}

export async function getHomeownerSession(
  request?: Request
): Promise<HomeownerSessionPayload | null> {
  const bearerToken = extractBearerToken(request);
  if (bearerToken) {
    const parsedBearer = verifyToken<HomeownerSessionPayload>(bearerToken);
    if (parsedBearer?.role === "homeowner") {
      return parsedBearer;
    }
  }
  const store = await cookies();
  const token = store.get(HOMEOWNER_COOKIE_NAME)?.value;
  const parsed = verifyToken<HomeownerSessionPayload>(token);
  return parsed?.role === "homeowner" ? parsed : null;
}

export function createAdminCookieConfig() {
  const token = signToken({
    role: "admin",
    exp: Date.now() + SESSION_TTL_MS,
  } satisfies AdminSessionPayload);
  return {
    name: ADMIN_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export function createContractorToken(contractor: {
  contractorId: string;
  businessName: string;
}): string {
  return signToken({
    role: "contractor",
    contractorId: contractor.contractorId,
    businessName: contractor.businessName,
    exp: Date.now() + SESSION_TTL_MS,
  } satisfies ContractorSessionPayload);
}

export function createContractorCookieConfig(contractor: {
  contractorId: string;
  businessName: string;
}) {
  const token = createContractorToken(contractor);
  return {
    name: PRO_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export function createHomeownerToken(homeowner: {
  homeownerId: string;
  fullName: string;
  email: string;
}): string {
  return signToken({
    role: "homeowner",
    homeownerId: homeowner.homeownerId,
    fullName: homeowner.fullName,
    email: homeowner.email.trim().toLowerCase(),
    exp: Date.now() + SESSION_TTL_MS,
  } satisfies HomeownerSessionPayload);
}

export function createHomeownerCookieConfig(homeowner: {
  homeownerId: string;
  fullName: string;
  email: string;
}) {
  const token = createHomeownerToken(homeowner);
  return {
    name: HOMEOWNER_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export type EmailVerifyTokenPurpose =
  | "email_verified"
  | "homeowner_email_verified";

interface VerifiedEmailPayload {
  purpose: EmailVerifyTokenPurpose;
  email: string;
  exp: number;
}

export function createEmailVerificationToken(
  email: string,
  purpose: EmailVerifyTokenPurpose = "email_verified"
): string {
  return signToken({
    purpose,
    email: email.trim().toLowerCase(),
    exp: Date.now() + 1000 * 60 * 60, // 60 minutes
  } satisfies VerifiedEmailPayload);
}

export function verifyEmailVerificationToken(
  token: string | undefined,
  expectedEmail: string,
  purpose: EmailVerifyTokenPurpose = "email_verified"
): boolean {
  const parsed = verifyToken<VerifiedEmailPayload>(token);
  if (!parsed || parsed.purpose !== purpose) return false;
  return parsed.email === expectedEmail.trim().toLowerCase();
}
