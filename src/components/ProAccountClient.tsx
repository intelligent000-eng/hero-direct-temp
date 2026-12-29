"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Check,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Inbox,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Wallet,
} from "lucide-react";
import { GTA_SERVICES } from "@/data/services";
import type { ProAccountDetailsDto } from "@/lib/db";
import { ForgotPasswordPanel } from "@/components/ForgotPasswordPanel";
import { HeroPaymentOrderList } from "@/components/HeroPaymentOrderList";
import { PasswordInput } from "@/components/PasswordInput";

const SERVICE_LABEL_BY_SLUG = new Map(
  GTA_SERVICES.map((s) => [s.slug, s.shortName])
);

function formatMemberDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(parsed));
}

export function ProAccountClient() {
  const [account, setAccount] = useState<ProAccountDetailsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Sign-in state
  const [loginMethod, setLoginMethod] = useState<"password" | "accessCode">(
    "password"
  );
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginCode, setLoginCode] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetNotice, setResetNotice] = useState("");

  // Access code visibility + copy feedback
  const [showAccessCode, setShowAccessCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/pro/account", { cache: "no-store" });
      if (res.status === 401) {
        setAccount(null);
        return;
      }
      const json = (await res.json()) as {
        account?: ProAccountDetailsDto;
        error?: string;
      };
      if (!res.ok || !json.account) {
        setError(json.error ?? "Unable to load contractor account details.");
        setAccount(null);
        return;
      }
      setAccount(json.account);
    } catch {
      setError("Network error while loading your Hero Account.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  useEffect(() => {
    const onAuthChanged = (event: Event) => {
      const custom = event as CustomEvent<string | undefined>;
      if (custom.detail === "account") return;
      void loadAccount();
    };
    window.addEventListener("hd-pro-auth-changed", onAuthChanged);
    return () => {
      window.removeEventListener("hd-pro-auth-changed", onAuthChanged);
    };
  }, [loadAccount]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/contractor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          loginMethod === "password"
            ? {
                identifier: loginIdentifier.trim(),
                password: loginPassword,
              }
            : {
                identifier: loginIdentifier.trim(),
                accessCode: loginCode.trim(),
              }
        ),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !json.authenticated) {
        setLoginError(json.error ?? "Invalid contractor credentials.");
        return;
      }
      setLoginPassword("");
      setLoginCode("");
      window.dispatchEvent(
        new CustomEvent("hd-pro-auth-changed", { detail: "account" })
      );
      await loadAccount();
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/contractor", { method: "DELETE" });
    setAccount(null);
    setShowAccessCode(false);
    window.dispatchEvent(
      new CustomEvent("hd-pro-auth-changed", { detail: "account" })
    );
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard may be blocked on insecure origins
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
        Loading your Hero.direct Hero Account…
      </div>
    );
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-700 uppercase">
            <KeyRound className="h-4 w-4" />
            Hero Account Sign-In
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            Access your Hero.direct Contractor Account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View your verified profile details, lead credits, access code,
            billing history, and claimed GTA leads.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="mt-5 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setLoginMethod("password")}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                loginMethod === "password"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Email & Password
            </button>
            <button
              type="button"
              onClick={() => setLoginMethod("accessCode")}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                loginMethod === "accessCode"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Access Code
            </button>
          </div>

          {showForgotPassword ? (
            <ForgotPasswordPanel
              role="contractor"
              initialEmail={
                loginIdentifier.includes("@") ? loginIdentifier : ""
              }
              onBackToLogin={() => setShowForgotPassword(false)}
              onResetSuccess={(updatedEmail) => {
                setLoginMethod("password");
                setLoginIdentifier(updatedEmail);
                setLoginPassword("");
                setLoginError("");
                setResetNotice(
                  "Password updated! Sign in with your new password."
                );
              }}
            />
          ) : (
          <form onSubmit={handleSignIn} className="mt-5 space-y-4">
            {resetNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                {resetNotice}
              </div>
            )}
            <div>
              <label
                htmlFor="account-login-id"
                className="mb-1.5 block text-xs font-bold text-slate-700"
              >
                Dispatch Email or Business Name
              </label>
              <input
                id="account-login-id"
                type="text"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="dispatch@yourcompany.ca"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="account-login-secret"
                  className="block text-xs font-bold text-slate-700"
                >
                  {loginMethod === "password"
                    ? "Account Password"
                    : "Contractor Access Code"}
                </label>
                {loginMethod === "password" && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(true);
                      setLoginError("");
                      setResetNotice("");
                    }}
                    className="text-xs font-bold text-emerald-700 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              {loginMethod === "password" ? (
                <PasswordInput
                  id="account-login-secret"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              ) : (
                <PasswordInput
                  id="account-login-secret"
                  required
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value)}
                  placeholder="HD-PRO-XXXXXX"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 uppercase focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              )}
            </div>

            {loginError && (
              <p className="text-xs font-semibold text-red-600">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {loggingIn ? "Signing In..." : "Sign In to My Account"}
            </button>
          </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Not a registered partner yet?{" "}
            <Link
              href="/heroes"
              className="font-bold text-emerald-700 hover:underline"
            >
              Apply for a Hero Account on /heroes →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Account Summary Header */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <BadgeCheck className="h-3.5 w-3.5" />
                Verified Contractor Account
              </span>
              {account.emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" />
                  Email Verified
                </span>
              )}
              <span className="text-xs text-slate-500">
                Member since {formatMemberDate(account.memberSince)}
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {account.businessName}
            </h1>
            <p className="font-mono text-xs text-slate-500">
              Contractor ID: {account.contractorId}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/heroes#routing-demo"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <Inbox className="h-3.5 w-3.5 text-emerald-600" />
              Lead Inbox
            </Link>
            <Link
              href="/heroes#billing"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
            >
              <Wallet className="h-3.5 w-3.5" />
              Top Up Credits
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </section>

      {/* Account Snapshot Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Lead Credits</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {account.leadCredits}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Available slots to unlock leads
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Claimed Leads</span>
            <Inbox className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {account.claimedLeads.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Homeowner briefs unlocked by you
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Coverage Areas</span>
            <MapPin className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {account.regions.length}
          </div>
          <p className="mt-1 truncate text-xs text-slate-500">
            {account.regions.join(", ") || account.city}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Partner Rating</span>
            <Star className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {account.rating.toFixed(1)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {account.yearsInGta} yrs in GTA · {account.reviewCount} reviews
          </p>
        </div>
      </section>

      {/* Account Profile & Security Details */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Building2 className="h-5 w-5 text-emerald-600" />
            Account & Dispatch Information
          </h2>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <dt className="text-[11px] font-bold text-slate-500 uppercase">
                Business Name
              </dt>
              <dd className="mt-1 text-sm font-bold text-slate-900">
                {account.businessName}
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <dt className="text-[11px] font-bold text-slate-500 uppercase">
                Primary Municipality
              </dt>
              <dd className="mt-1 text-sm font-bold text-slate-900">
                {account.city}
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <dt className="flex items-center gap-1 text-[11px] font-bold text-slate-500 uppercase">
                <Mail className="h-3 w-3" />
                Dispatch Email
              </dt>
              <dd className="mt-1 break-all font-mono text-xs font-semibold text-slate-900">
                {account.dispatchEmail || "—"}
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <dt className="flex items-center gap-1 text-[11px] font-bold text-slate-500 uppercase">
                <Phone className="h-3 w-3" />
                Dispatch Phone
              </dt>
              <dd className="mt-1 font-mono text-xs font-semibold text-slate-900">
                {account.dispatchPhone || "—"}
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <dt className="text-[11px] font-bold text-slate-500 uppercase">
                Licensed Trades
              </dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {account.serviceSlugs.map((slug) => (
                  <span
                    key={slug}
                    className="rounded-lg bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800"
                  >
                    {SERVICE_LABEL_BY_SLUG.get(slug) ?? slug}
                  </span>
                ))}
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <dt className="text-[11px] font-bold text-slate-500 uppercase">
                GTA Coverage Regions
              </dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {account.regions.map((region) => (
                  <span
                    key={region}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700"
                  >
                    {region}
                  </span>
                ))}
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:col-span-2">
              <dt className="text-[11px] font-bold text-slate-500 uppercase">
                Credentials & Licensing on File
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {account.credentialBadge}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <KeyRound className="h-5 w-5 text-emerald-600" />
            Credentials & Account Status
          </h2>
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase">
                  Private Contractor Access Code
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAccessCode((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {showAccessCode ? (
                      <>
                        <EyeOff className="h-3 w-3" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" />
                        Reveal
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(account.accessCode)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="mt-2 font-mono text-base font-extrabold tracking-wider text-slate-900">
                {showAccessCode ? account.accessCode : "••••••••••••"}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Use your verified email + password or this private Access Code to
                sign in across web and mobile.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">
                  Account Status
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-800 uppercase">
                  {account.status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">
                  Email Verification
                </span>
                <span className="font-bold text-slate-900">
                  {account.emailVerified ? "Verified ✓" : "Admin Approved"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">
                  Callback Estimate
                </span>
                <span className="font-semibold text-slate-900">
                  {account.etaText}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Claimed Leads History */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Your Claimed Leads ({account.claimedLeads.length})
            </h2>
            <p className="text-xs text-slate-500">
              Homeowner inquiries unlocked by your account.
            </p>
          </div>
          <Link
            href="/heroes#routing-demo"
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            Browse Open GTA Leads →
          </Link>
        </div>

        {account.claimedLeads.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            You have not claimed any homeowner leads yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {account.claimedLeads.map((lead) => (
              <div
                key={lead.leadId}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-700">
                    {lead.leadId}
                  </span>
                  <span className="text-slate-500">Claimed {lead.claimedAt}</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold text-slate-900">
                  {lead.serviceName} · {lead.subTask}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {lead.cityName} ({lead.postalCode}) · {lead.urgency} ·{" "}
                  {lead.budgetRange}
                </div>
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                  <div className="font-bold text-emerald-800">
                    {lead.homeownerName} (Prefers {lead.contactMethod})
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 font-mono">
                    <span>{lead.homeownerPhone}</span>
                    <span>{lead.homeownerEmail}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Billing & Credit Orders History */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <CreditCard className="h-5 w-5 text-emerald-600" />
              Credit Orders & Billing History ({account.orders.length})
            </h2>
            <p className="text-xs text-slate-500">
              CAD credit purchases and transfer records linked to your account.
            </p>
          </div>
          <Link
            href="/heroes#billing"
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            Purchase More Credits →
          </Link>
        </div>

        {account.orders.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No credit orders recorded for this account yet.
          </div>
        ) : (
          <div className="mt-4">
            <HeroPaymentOrderList
              orders={account.orders}
              onOrdersUpdated={loadAccount}
            />
          </div>
        )}
      </section>
    </div>
  );
}
