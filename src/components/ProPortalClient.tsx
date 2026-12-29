"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ForgotPasswordPanel } from "@/components/ForgotPasswordPanel";
import { HeroPaymentOrderList } from "@/components/HeroPaymentOrderList";
import { PasswordInput } from "@/components/PasswordInput";
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  FileText,
  Filter,
  KeyRound,
  Landmark,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  Wallet,
} from "lucide-react";
import type {
  ContractorApplicationDto,
  LeadDto,
  PaymentOrderDto,
} from "@/lib/db";
import type { CreditPack, PaymentMethodId } from "@/lib/payments";
import { GTA_SERVICES } from "@/data/services";

const REGIONS = [
  "All GTA",
  "Toronto",
  "Peel Region",
  "York Region",
  "Halton Region",
  "Durham Region",
];

interface SignedInContractor {
  contractorId: string;
  businessName: string;
}

export function ProPortalClient() {
  const [leads, setLeads] = useState<LeadDto[]>([]);
  const [applications, setApplications] = useState<ContractorApplicationDto[]>([]);
  const [contractorSession, setContractorSession] =
    useState<SignedInContractor | null>(null);
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginMethod, setLoginMethod] = useState<"password" | "accessCode">(
    "password"
  );
  const [loginPassword, setLoginPassword] = useState("");
  const [loginCode, setLoginCode] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetNotice, setResetNotice] = useState("");

  const [loadingLeads, setLoadingLeads] = useState(true);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [regionFilter, setRegionFilter] = useState("All GTA");
  const [serviceFilter, setServiceFilter] = useState("all");

  // Billing & 4-Method Checkout State
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [leadCredits, setLeadCredits] = useState<number>(0);
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrderDto[]>([]);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState("pack_starter");
  const [selectedMethod, setSelectedMethod] =
    useState<PaymentMethodId>("credit_card");
  const [checkingOut, setCheckingOut] = useState(false);
  const [billingError, setBillingError] = useState("");
  const [billingNotice, setBillingNotice] = useState("");
  const [activeInstructions, setActiveInstructions] = useState<{
    orderId: string;
    referenceCode: string;
    depositEmail: string;
    amountCadDisplay: string;
    steps: string[];
  } | null>(null);
  const [proofRef, setProofRef] = useState("");
  const [savingProof, setSavingProof] = useState(false);

  // Pro Application Form State
  const [bizName, setBizName] = useState("");
  const [tradeSlug, setTradeSlug] = useState("hvac");
  const [primaryRegion, setPrimaryRegion] = useState("Toronto");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [sendingEmailCode, setSendingEmailCode] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState("");
  const [verifyingEmailCode, setVerifyingEmailCode] = useState(false);
  const [emailVerificationToken, setEmailVerificationToken] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [fsaPrefixes, setFsaPrefixes] = useState("");
  const [proofOfAddressFile, setProofOfAddressFile] = useState<File | null>(null);
  const [articlesFile, setArticlesFile] = useState<File | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [latestApplication, setLatestApplication] =
    useState<ContractorApplicationDto | null>(null);

  const loadData = useCallback(async () => {
    setLoadingLeads(true);
    setActionError("");
    try {
      const params = new URLSearchParams();
      if (regionFilter !== "All GTA") params.set("region", regionFilter);
      if (serviceFilter !== "all") params.set("service", serviceFilter);

      const [authRes, leadsRes, prosRes, payRes] = await Promise.all([
        fetch("/api/auth/contractor", { cache: "no-store" }),
        fetch(`/api/leads?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/pros", { cache: "no-store" }),
        fetch("/api/payments", { cache: "no-store" }),
      ]);

      if (authRes.ok) {
        const authJson = (await authRes.json()) as {
          authenticated: boolean;
          contractor: SignedInContractor | null;
        };
        setContractorSession(authJson.authenticated ? authJson.contractor : null);
      }
      if (leadsRes.ok) {
        const leadsJson = (await leadsRes.json()) as { leads: LeadDto[] };
        setLeads(leadsJson.leads ?? []);
      }
      if (prosRes.ok) {
        const prosJson = (await prosRes.json()) as {
          applications: ContractorApplicationDto[];
        };
        setApplications(prosJson.applications ?? []);
      }
      if (payRes.ok) {
        const payJson = (await payRes.json()) as {
          packs?: CreditPack[];
          providers?: { stripeConfigured?: boolean };
          billing?: {
            leadCredits: number;
            orders: PaymentOrderDto[];
          } | null;
        };
        setPacks(payJson.packs ?? []);
        setStripeConfigured(Boolean(payJson.providers?.stripeConfigured));
        setLeadCredits(payJson.billing?.leadCredits ?? 0);
        setPaymentOrders(payJson.billing?.orders ?? []);
      }
    } catch {
      setActionError("Unable to reach the Hero.direct database API.");
    } finally {
      setLoadingLeads(false);
    }
  }, [regionFilter, serviceFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const onAuthChanged = (event: Event) => {
      const custom = event as CustomEvent<string | undefined>;
      if (custom.detail === "portal") return;
      void loadData();
    };
    window.addEventListener("hd-pro-auth-changed", onAuthChanged);
    return () => {
      window.removeEventListener("hd-pro-auth-changed", onAuthChanged);
    };
  }, [loadData]);

  // Verify Stripe return session (?payment=success&session_id=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const payState = url.searchParams.get("payment");
    const sessionId = url.searchParams.get("session_id");
    if (payState === "cancelled") {
      setBillingError("Card checkout was cancelled. No charge was made.");
      return;
    }
    if (payState === "success" && sessionId && contractorSession) {
      void (async () => {
        const res = await fetch("/api/payments/stripe/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        const json = (await res.json()) as {
          order?: PaymentOrderDto;
          newCredits?: number;
          error?: string;
        };
        if (res.ok && json.order) {
          setBillingNotice(
            `Card payment confirmed (+${json.order.credits} Lead Credits added! New balance: ${json.newCredits ?? 0}).`
          );
          url.searchParams.delete("payment");
          url.searchParams.delete("session_id");
          window.history.replaceState({}, "", url.toString());
          await loadData();
        } else if (json.error) {
          setBillingError(json.error);
        }
      })();
    }
  }, [contractorSession, loadData]);

  async function handleCheckout() {
    if (!contractorSession) {
      setBillingError("Sign in as a verified contractor above first.");
      return;
    }
    setBillingError("");
    setBillingNotice("");
    setCheckingOut(true);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packId: selectedPackId,
          paymentMethod: selectedMethod,
        }),
      });
      const json = (await res.json()) as {
        order?: PaymentOrderDto;
        checkoutUrl?: string;
        instructions?: {
          depositEmail: string;
          referenceCode: string;
          amountCadDisplay: string;
          steps: string[];
        };
        error?: string;
      };
      if (!res.ok) {
        setBillingError(json.error ?? "Unable to start payment.");
        return;
      }
      if (json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }
      if (json.instructions && json.order) {
        setActiveInstructions({
          orderId: json.order.id,
          referenceCode: json.instructions.referenceCode,
          depositEmail: json.instructions.depositEmail,
          amountCadDisplay: json.instructions.amountCadDisplay,
          steps: json.instructions.steps,
        });
        setBillingNotice(
          `Order ${json.order.referenceCode} created. Complete your transfer below.`
        );
        await loadData();
      }
    } catch {
      setBillingError("Network error starting checkout.");
    } finally {
      setCheckingOut(false);
    }
  }

  async function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!activeInstructions || !proofRef.trim()) return;
    setSavingProof(true);
    setBillingError("");
    try {
      const res = await fetch(
        `/api/payments/${encodeURIComponent(activeInstructions.orderId)}/proof`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payerReference: proofRef.trim() }),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBillingError(json.error ?? "Unable to save reference.");
        return;
      }
      setBillingNotice(
        `Saved confirmation # "${proofRef.trim()}" on ${activeInstructions.referenceCode}. Admin verification email sent!`
      );
      setProofRef("");
      await loadData();
    } finally {
      setSavingProof(false);
    }
  }

  async function handleContractorLogin(e: React.FormEvent) {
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
        contractor?: SignedInContractor;
        error?: string;
      };
      if (!res.ok || !json.authenticated || !json.contractor) {
        setLoginError(json.error ?? "Invalid contractor credentials.");
        return;
      }
      setLoginPassword("");
      setLoginCode("");
      window.dispatchEvent(
        new CustomEvent("hd-pro-auth-changed", { detail: "portal" })
      );
      await loadData();
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleContractorLogout() {
    await fetch("/api/auth/contractor", { method: "DELETE" });
    setContractorSession(null);
    window.dispatchEvent(
      new CustomEvent("hd-pro-auth-changed", { detail: "portal" })
    );
    await loadData();
  }

  async function handleClaim(leadId: string) {
    if (!contractorSession) {
      setActionError(
        "Sign in with your verified contractor Access Code above to claim a lead slot."
      );
      return;
    }

    setClaimingId(leadId);
    setActionError("");
    try {
      const res = await fetch(`/api/leads/${encodeURIComponent(leadId)}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const json = (await res.json()) as { lead?: LeadDto; error?: string };

      if (!res.ok) {
        setActionError(json.error ?? "Unable to claim lead slot.");
        if (json.lead) {
          setLeads((prev) => prev.map((l) => (l.id === leadId ? json.lead! : l)));
        }
        return;
      }

      if (json.lead) {
        setLeads((prev) => prev.map((l) => (l.id === leadId ? json.lead! : l)));
      }
    } catch {
      setActionError("Network error while claiming lead slot.");
    } finally {
      setClaimingId(null);
    }
  }

  async function handleSendEmailCode() {
    setApplyError("");
    setEmailNotice("");
    const cleanEmail = contactEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setApplyError("Enter your dispatch email first to receive a verification code.");
      return;
    }
    setSendingEmailCode(true);
    try {
      const res = await fetch("/api/auth/contractor/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          businessName: bizName.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setApplyError(json.error ?? "Unable to send verification code.");
        return;
      }
      setEmailCodeSent(true);
      setEmailVerificationToken("");
      setEmailNotice(
        `Sent a 6-digit verification code from info@hero-direct.ca to ${cleanEmail}.`
      );
    } catch {
      setApplyError("Network error while sending verification email.");
    } finally {
      setSendingEmailCode(false);
    }
  }

  async function handleVerifyEmailCode() {
    setApplyError("");
    setEmailNotice("");
    const cleanEmail = contactEmail.trim().toLowerCase();
    if (!/^\d{6}$/.test(emailOtpCode.trim())) {
      setApplyError("Enter the 6-digit numeric code sent to your email.");
      return;
    }
    setVerifyingEmailCode(true);
    try {
      const res = await fetch("/api/auth/contractor/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          code: emailOtpCode.trim(),
        }),
      });
      const json = (await res.json()) as {
        verified?: boolean;
        verificationToken?: string;
        error?: string;
      };
      if (!res.ok || !json.verified || !json.verificationToken) {
        setApplyError(json.error ?? "Invalid verification code.");
        return;
      }
      setEmailVerificationToken(json.verificationToken);
      setEmailNotice(`Email ${cleanEmail} verified!`);
    } catch {
      setApplyError("Network error while verifying email code.");
    } finally {
      setVerifyingEmailCode(false);
    }
  }

  async function handleProApply(e: React.FormEvent) {
    e.preventDefault();
    setApplyError("");
    if (!bizName.trim()) {
      setApplyError("Registered business name is required.");
      return;
    }
    if (!contactEmail.trim()) {
      setApplyError("Dispatch email is required.");
      return;
    }
    if (!emailVerificationToken) {
      setApplyError("Verify your email with the 6-digit code first.");
      return;
    }
    if (signupPassword.length < 8) {
      setApplyError("Create a password of at least 8 characters.");
      return;
    }
    if (signupPassword !== signupPasswordConfirm) {
      setApplyError("Passwords do not match.");
      return;
    }
    if (!proofOfAddressFile || !articlesFile) {
      setApplyError(
        "Please upload both Proof of Address (Bank Statement / Driver's Licence) and Articles of Incorporation."
      );
      return;
    }
    if (
      proofOfAddressFile.size > 2 * 1024 * 1024 ||
      articlesFile.size > 2 * 1024 * 1024
    ) {
      setApplyError("Each uploaded document must be 2 MB or smaller.");
      return;
    }

    setIsApplying(true);
    try {
      const formData = new FormData();
      formData.set("businessName", bizName.trim());
      formData.set("tradeSlug", tradeSlug);
      formData.set("primaryRegion", primaryRegion);
      formData.set("licenseNumber", licenseNumber.trim());
      formData.set("contactEmail", contactEmail.trim().toLowerCase());
      formData.set("contactPhone", contactPhone.trim());
      formData.set("fsaPrefixes", fsaPrefixes.trim());
      formData.set("password", signupPassword);
      formData.set("emailVerificationToken", emailVerificationToken);
      formData.set("proofOfAddress", proofOfAddressFile);
      formData.set("articlesOfIncorporation", articlesFile);

      const res = await fetch("/api/pros", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        application?: ContractorApplicationDto;
        error?: string;
      };
      if (!res.ok || !json.application) {
        setApplyError(json.error ?? "Failed to submit application.");
        return;
      }
      setLatestApplication(json.application);
      setApplications((prev) => [json.application!, ...prev]);
      setBizName("");
      setLicenseNumber("");
      setContactEmail("");
      setEmailCodeSent(false);
      setEmailOtpCode("");
      setEmailVerificationToken("");
      setEmailNotice("");
      setSignupPassword("");
      setSignupPasswordConfirm("");
      setContactPhone("");
      setFsaPrefixes("");
      setProofOfAddressFile(null);
      setArticlesFile(null);
    } catch {
      setApplyError("Network error while submitting application.");
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <div className="space-y-16">
      {/* Contractor Session Bar */}
      <section
        id="pro-signin"
        className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        {contractorSession ? (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <BadgeCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold tracking-wider text-emerald-700 uppercase">
                  Verified Contractor Session Active
                </p>
                <p className="text-base font-extrabold text-slate-900">
                  {contractorSession.businessName}{" "}
                  <span className="font-mono text-xs font-normal text-slate-500">
                    ({contractorSession.contractorId})
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/hero-account"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                My Hero Account
              </Link>
              <a
                href="#billing"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Wallet className="h-3.5 w-3.5" />
                {leadCredits} Lead Credits · Top Up
              </a>
              <button
                type="button"
                onClick={() => void handleContractorLogout()}
                className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleContractorLogin}
            className="grid items-end gap-3 lg:grid-cols-12"
          >
            <div className="lg:col-span-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase">
                  <KeyRound className="h-3.5 w-3.5" />
                  Verified Contractor Sign-In
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setLoginMethod("password")}
                    className={`rounded-md px-2 py-0.5 ${
                      loginMethod === "password"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginMethod("accessCode")}
                    className={`rounded-md px-2 py-0.5 ${
                      loginMethod === "accessCode"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    Access Code
                  </button>
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Sign in with your approved dispatch email and password (or Access
                Code) to claim lead slots.
              </p>
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="pro-login-id"
                className="mb-1 block text-[11px] font-bold text-slate-500 uppercase"
              >
                Dispatch Email or Business
              </label>
              <input
                id="pro-login-id"
                type="text"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="dispatch@company.ca"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="pro-login-secret"
                  className="block text-[11px] font-bold text-slate-500 uppercase"
                >
                  {loginMethod === "password" ? "Password" : "Access Code"}
                </label>
                {loginMethod === "password" && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword((v) => !v);
                      setLoginError("");
                      setResetNotice("");
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              {loginMethod === "password" ? (
                <PasswordInput
                  id="pro-login-secret"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Your account password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              ) : (
                <PasswordInput
                  id="pro-login-secret"
                  required
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value)}
                  placeholder="HD-PRO-XXXXXX"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              )}
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {loggingIn ? "Signing In..." : "Sign In"}
              </button>
            </div>

            {resetNotice && (
              <div className="lg:col-span-12 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
                {resetNotice}
              </div>
            )}
            {loginError && (
              <div className="lg:col-span-12 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
                {loginError}
              </div>
            )}
          </form>
        )}
        {!contractorSession && showForgotPassword && (
          <ForgotPasswordPanel
            role="contractor"
            initialEmail={loginIdentifier.includes("@") ? loginIdentifier : ""}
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
        )}
      </section>

      {/* Live Routing Inbox */}
      <section id="routing-demo" className="scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Database className="h-3.5 w-3.5" />
              Neon Postgres Hero Routing Inbox
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Live GTA homeowner leads & 3-hero cap enforcement
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Homeowner phone & email remain hidden until a verified contractor signs in
              and claims one of the 3 match slots.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              Filter:
            </span>
            <select
              aria-label="Filter by GTA region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
            >
              {REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by trade service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
            >
              <option value="all">All Trades</option>
              {GTA_SERVICES.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.shortName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void loadData()}
              aria-label="Refresh leads"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingLeads ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {actionError && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            <span>{actionError}</span>
            {actionError.toLowerCase().includes("credit") && (
              <a
                href="#billing"
                className="rounded-lg bg-red-700 px-3 py-1 text-white hover:bg-red-800"
              >
                Buy Lead Credits →
              </a>
            )}
          </div>
        )}

        {loadingLeads && leads.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading persisted GTA leads…
          </div>
        ) : leads.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No leads match your current region/trade filter.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {leads.map((lead) => {
              const isClaiming = claimingId === lead.id;
              const alreadyClaimedByMe = Boolean(
                contractorSession &&
                  lead.claimedPros.some(
                    (cp) => cp.id === contractorSession.contractorId
                  )
              );

              return (
                <div
                  key={lead.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition-all ${
                    !lead.isLocked
                      ? "border-emerald-300 shadow-sm"
                      : "border-slate-200"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {lead.id}
                        </span>
                        {!lead.isLocked && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                            <Sparkles className="h-2.5 w-2.5" />
                            Open Slots
                          </span>
                        )}
                        <span className="text-xs text-slate-400">{lead.createdAt}</span>
                      </div>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        Score {lead.qualityScore}/100
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-extrabold text-slate-900">
                      {lead.serviceName} · {lead.subTask}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
                        <MapPin className="h-3 w-3 text-emerald-600" />
                        {lead.cityName} ({lead.postalCode})
                      </span>
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                        {lead.propertyType}
                      </span>
                      <span className="rounded-md bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                        {lead.urgency}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{lead.notes}</p>

                    {lead.unlockedContact && (
                      <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                        <div className="font-bold text-emerald-800">
                          Unlocked Homeowner Contact ({lead.homeownerName}):
                        </div>
                        <div className="mt-1 flex flex-wrap gap-4 font-mono">
                          {lead.unlockedContact.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {lead.unlockedContact.phone}
                            </span>
                          )}
                          {lead.unlockedContact.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {lead.unlockedContact.email}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {lead.claimedPros.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {lead.claimedPros.map((cp) => (
                          <span
                            key={cp.id}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            {cp.businessName}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div className="text-xs">
                      <span className="font-semibold text-slate-700">
                        {lead.homeownerName} · Prefers {lead.contactMethod}
                      </span>
                      <div className="font-mono text-[11px] text-slate-500">
                        {lead.budgetRange}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold ${
                          lead.isLocked
                            ? "bg-slate-100 text-slate-600"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        {lead.claimedCount}/{lead.maxCap}
                      </span>

                      <button
                        type="button"
                        disabled={
                          !contractorSession ||
                          lead.isLocked ||
                          alreadyClaimedByMe ||
                          isClaiming
                        }
                        onClick={() => void handleClaim(lead.id)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                          alreadyClaimedByMe
                            ? "bg-emerald-100 text-emerald-800"
                            : lead.isLocked || !contractorSession
                            ? "cursor-not-allowed bg-slate-100 text-slate-400"
                            : "bg-slate-900 text-white hover:bg-emerald-700 disabled:opacity-60"
                        }`}
                      >
                        {isClaiming
                          ? "Claiming..."
                          : alreadyClaimedByMe
                          ? "Claimed by You ✓"
                          : lead.isLocked
                          ? "Cap Reached (Locked)"
                          : !contractorSession
                          ? "Sign In to Claim"
                          : "Claim Match Slot"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4-Method Billing & Lead Credits Checkout */}
      <section
        id="billing"
        className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Wallet className="h-3.5 w-3.5" />
              Hero Lead Credits & Billing (CAD)
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              Top up Lead Credits — Credit, Debit, Interac e-Transfer & Payoneer
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Each claimed GTA lead slot uses 1 Lead Credit. Choose any of the 4
              supported CAD payment methods below.
            </p>
          </div>
          {contractorSession && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-right">
              <div className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
                Available Balance
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {leadCredits} Credits
              </div>
            </div>
          )}
        </div>

        {/* Credit Packs Grid */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {packs.map((pack) => {
            const active = selectedPackId === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => setSelectedPackId(pack.id)}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/20"
                    : "border-slate-200 bg-slate-50/60 hover:bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase">
                      {pack.name}
                    </span>
                    {pack.badge && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {pack.badge}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-slate-900">
                    {pack.amountCadDisplay}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-700">
                    {pack.credits} Credit{pack.credits === 1 ? "" : "s"}
                  </span>
                  <span className="font-mono text-slate-500">
                    {pack.perLeadDisplay}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 4 Payment Methods Selector */}
        <div className="mt-6">
          <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Select Payment Method
          </p>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                id: "credit_card" as const,
                label: "Credit Card",
                sub: stripeConfigured
                  ? "Visa / Mastercard / Amex"
                  : "Visa / MC / Amex (Stripe)",
                icon: CreditCard,
              },
              {
                id: "debit_card" as const,
                label: "Debit Card",
                sub: "Visa Debit / Debit MC",
                icon: CreditCard,
              },
              {
                id: "interac" as const,
                label: "Interac e-Transfer",
                sub: "Auto-deposit · info@hero-direct.ca",
                icon: Landmark,
              },
              {
                id: "payoneer" as const,
                label: "Payoneer",
                sub: "Transfer to info@hero-direct.ca",
                icon: Building2,
              },
            ].map((m) => {
              const Icon = m.icon;
              const active = selectedMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMethod(m.id)}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      active ? "text-emerald-400" : "text-emerald-600"
                    }`}
                  />
                  <div>
                    <div className="text-xs font-extrabold">{m.label}</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        active ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      {m.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {contractorSession
              ? `Billing account: ${contractorSession.businessName}`
              : "Sign in above with your verified contractor Access Code to purchase credits."}
          </p>
          <button
            type="button"
            disabled={!contractorSession || checkingOut}
            onClick={() => void handleCheckout()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {checkingOut
              ? "Processing..."
              : selectedMethod === "credit_card" || selectedMethod === "debit_card"
              ? "Proceed to Card Checkout →"
              : selectedMethod === "interac"
              ? "Get Interac e-Transfer Instructions →"
              : "Get Payoneer Transfer Instructions →"}
          </button>
        </div>

        {billingError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            {billingError}
          </div>
        )}
        {billingNotice && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
            {billingNotice}
          </div>
        )}

        {activeInstructions && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-900 uppercase">
                Transfer Reference: {activeInstructions.referenceCode}
              </span>
              <span className="font-mono text-xs font-bold text-slate-800">
                {activeInstructions.amountCadDisplay} → {activeInstructions.depositEmail}
              </span>
            </div>
            <ol className="mt-2.5 list-inside list-decimal space-y-1 text-xs text-slate-700">
              {activeInstructions.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <form onSubmit={handleSubmitProof} className="mt-4 flex flex-wrap gap-2">
              <input
                type="text"
                required
                value={proofRef}
                onChange={(e) => setProofRef(e.target.value)}
                placeholder="Paste Interac Confirmation # or Payoneer Transaction ID"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900"
              />
              <button
                type="submit"
                disabled={savingProof}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {savingProof ? "Saving..." : "Submit Confirmation"}
              </button>
            </form>
          </div>
        )}

        {paymentOrders.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Your Recent Payment Orders ({paymentOrders.length})
            </p>
            <HeroPaymentOrderList
              orders={paymentOrders.slice(0, 10)}
              onOrdersUpdated={loadData}
              compact
            />
          </div>
        )}
      </section>

      {/* Pro Application Section */}
      <section className="grid gap-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            GTA Contractor Onboarding
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Apply to join the Hero.direct GTA network
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Once our team verifies your Ontario trade license and WSIB clearance, we
            issue your contractor Access Code so you can claim leads in your territory.
          </p>
          <ul className="space-y-2.5 pt-2 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-emerald-600" />
              Hard 3-hero cap enforced atomically in Postgres
            </li>
            <li className="flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-emerald-600" />
              Homeowner phone & email masked until slot claim
            </li>
            <li className="flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-emerald-600" />
              Pause or scale territories across Toronto, Peel, York, Halton & Durham
            </li>
          </ul>

          {applications.length > 0 && (
            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Recent Applications ({applications.length})
              </p>
              <ul className="mt-2.5 space-y-2">
                {applications.slice(0, 4).map((app) => (
                  <li
                    key={app.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{app.businessName}</span>
                      <span className="ml-2 text-slate-500">
                        {app.primaryRegion} · {app.tradeSlug}
                      </span>
                    </div>
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                      {app.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {latestApplication ? (
            <div className="flex h-full flex-col justify-center rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              <span className="mt-3 font-mono text-xs font-bold text-emerald-700">
                {latestApplication.id} · Pending Verification
              </span>
              <h3 className="mt-1 text-xl font-extrabold text-slate-900">
                Application received for {latestApplication.businessName}
              </h3>
              <p className="mt-2 text-sm text-slate-700">
                Territory requested: <strong>{latestApplication.primaryRegion}</strong> ·
                Trade: <strong>{latestApplication.tradeSlug}</strong>. Once approved in{" "}
                <Link href="/admin" className="font-bold underline">
                  /admin
                </Link>
                , your Access Code will be sent to your dispatch email.
              </p>
              <button
                type="button"
                onClick={() => setLatestApplication(null)}
                className="mt-5 w-fit rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
              >
                Submit Another Application
              </button>
            </div>
          ) : (
            <form onSubmit={handleProApply} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="pro-biz"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                >
                  Registered Business Name
                </label>
                <input
                  id="pro-biz"
                  type="text"
                  required
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  placeholder="e.g. MapleLeaf Mechanical Inc."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pro-trade"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                >
                  Primary Trade
                </label>
                <select
                  id="pro-trade"
                  value={tradeSlug}
                  onChange={(e) => setTradeSlug(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  {GTA_SERVICES.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="pro-region"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                >
                  Primary GTA Region
                </label>
                <select
                  id="pro-region"
                  value={primaryRegion}
                  onChange={(e) => setPrimaryRegion(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  {REGIONS.filter((r) => r !== "All GTA").map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="pro-email"
                    className="text-xs font-bold tracking-wider text-slate-700 uppercase"
                  >
                    Dispatch Email & 6-Digit Verification *
                  </label>
                  {emailVerificationToken ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <CheckCircle2 className="h-3 w-3" />
                      Email Verified
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  <input
                    id="pro-email"
                    type="email"
                    required
                    disabled={Boolean(emailVerificationToken)}
                    value={contactEmail}
                    onChange={(e) => {
                      setContactEmail(e.target.value);
                      setEmailCodeSent(false);
                      setEmailVerificationToken("");
                    }}
                    placeholder="dispatch@company.ca"
                    className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100"
                  />
                  {emailVerificationToken ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEmailVerificationToken("");
                        setEmailCodeSent(false);
                        setEmailOtpCode("");
                        setEmailNotice("");
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Change Email
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={sendingEmailCode}
                      onClick={() => void handleSendEmailCode()}
                      className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {sendingEmailCode
                        ? "Sending..."
                        : emailCodeSent
                        ? "Resend Code"
                        : "Send Verification Code"}
                    </button>
                  )}
                </div>

                {emailCodeSent && !emailVerificationToken && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={emailOtpCode}
                      onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="Enter 6-digit code"
                      className="w-48 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-sm font-bold tracking-widest text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={verifyingEmailCode}
                      onClick={() => void handleVerifyEmailCode()}
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {verifyingEmailCode ? "Verifying..." : "Verify Code"}
                    </button>
                  </div>
                )}

                {emailNotice && (
                  <p className="text-xs font-semibold text-emerald-800">
                    {emailNotice}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pro-password"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                >
                  Create Account Password *
                </label>
                <PasswordInput
                  id="pro-password"
                  required
                  minLength={8}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pro-password-confirm"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                >
                  Confirm Password *
                </label>
                <PasswordInput
                  id="pro-password-confirm"
                  required
                  minLength={8}
                  value={signupPasswordConfirm}
                  onChange={(e) => setSignupPasswordConfirm(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pro-phone"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                >
                  Dispatch Phone
                </label>
                <input
                  id="pro-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="(416) 555-0188"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pro-fsas"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                >
                  Target GTA FSAs (Optional)
                </label>
                <input
                  id="pro-fsas"
                  type="text"
                  value={fsaPrefixes}
                  onChange={(e) => setFsaPrefixes(e.target.value)}
                  placeholder="e.g. M4K, M5V, L5B, L3R"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pro-license"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                >
                  Ontario License / WSIB #
                </label>
                <input
                  id="pro-license"
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="e.g. TSSA #00091827"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div className="sm:col-span-2 flex items-center gap-2 text-xs font-bold text-slate-700 uppercase">
                  <Upload className="h-3.5 w-3.5 text-emerald-600" />
                  Required Verification Documents (PDF, JPG, PNG · Max 2 MB each)
                </div>

                <div>
                  <label
                    htmlFor="pro-doc-address"
                    className="mb-1.5 block text-xs font-bold text-slate-700"
                  >
                    1. Proof of Address (Bank Statement / Driver&apos;s Licence) *
                  </label>
                  <input
                    id="pro-doc-address"
                    type="file"
                    required
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setProofOfAddressFile(e.target.files?.[0] ?? null)
                    }
                    className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-emerald-700 hover:file:bg-emerald-100"
                  />
                  {proofOfAddressFile && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <FileText className="h-3 w-3" />
                      {proofOfAddressFile.name} (
                      {Math.max(1, Math.round(proofOfAddressFile.size / 1024))} KB)
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pro-doc-articles"
                    className="mb-1.5 block text-xs font-bold text-slate-700"
                  >
                    2. Articles of Incorporation *
                  </label>
                  <input
                    id="pro-doc-articles"
                    type="file"
                    required
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setArticlesFile(e.target.files?.[0] ?? null)
                    }
                    className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-emerald-700 hover:file:bg-emerald-100"
                  />
                  {articlesFile && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <FileText className="h-3 w-3" />
                      {articlesFile.name} (
                      {Math.max(1, Math.round(articlesFile.size / 1024))} KB)
                    </p>
                  )}
                </div>
              </div>

              {applyError && (
                <div className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                  {applyError}
                </div>
              )}

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={isApplying}
                  className="w-full rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isApplying
                    ? "Submitting Application..."
                    : "Submit Contractor Application"}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
