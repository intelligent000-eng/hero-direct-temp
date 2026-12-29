"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Star,
  UserCheck,
} from "lucide-react";
import type { HomeownerAccountDto } from "@/lib/db";
import { ForgotPasswordPanel } from "@/components/ForgotPasswordPanel";
import { PasswordInput } from "@/components/PasswordInput";

function formatMemberDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(parsed));
}

export function HomeownerAccountClient() {
  const [account, setAccount] = useState<HomeownerAccountDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBanner, setActionBanner] = useState("");
  const [closingId, setClosingId] = useState<string | null>(null);

  // Auth mode when signed out
  const [authTab, setAuthTab] = useState<"login" | "register">("login");

  // Sign-In state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetNotice, setResetNotice] = useState("");

  // Sign-Up state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [verificationToken, setVerificationToken] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");
  const [registering, setRegistering] = useState(false);
  const [regError, setRegError] = useState("");

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/homeowner/account", { cache: "no-store" });
      if (res.status === 401) {
        setAccount(null);
        return;
      }
      const json = (await res.json()) as {
        account?: HomeownerAccountDto;
        error?: string;
      };
      if (!res.ok || !json.account) {
        setError(json.error ?? "Unable to load your homeowner account.");
        setAccount(null);
        return;
      }
      setAccount(json.account);
    } catch {
      setError("Network error while loading your Homeowner Account.");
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
      if (custom.detail === "homeowner-account") return;
      void loadAccount();
    };
    window.addEventListener("hd-homeowner-auth-changed", onAuthChanged);
    return () => {
      window.removeEventListener("hd-homeowner-auth-changed", onAuthChanged);
    };
  }, [loadAccount]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/homeowner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "login",
          email: loginEmail.trim().toLowerCase(),
          password: loginPassword,
        }),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !json.authenticated) {
        setLoginError(json.error ?? "Invalid homeowner email or password.");
        return;
      }
      setLoginPassword("");
      window.dispatchEvent(
        new CustomEvent("hd-homeowner-auth-changed", {
          detail: "homeowner-account",
        })
      );
      await loadAccount();
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleSendCode() {
    setRegError("");
    setEmailNotice("");
    const cleanEmail = regEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setRegError("Enter your email address first to receive a 6-digit code.");
      return;
    }
    setSendingCode(true);
    try {
      const res = await fetch("/api/auth/homeowner/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          fullName: fullName.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setRegError(json.error ?? "Unable to send verification email.");
        return;
      }
      setCodeSent(true);
      setVerificationToken("");
      setEmailNotice(
        `Sent a 6-digit verification code from info@hero-direct.ca to ${cleanEmail}.`
      );
    } catch {
      setRegError("Network error while sending verification email.");
    } finally {
      setSendingCode(false);
    }
  }

  async function handleVerifyCode() {
    setRegError("");
    setEmailNotice("");
    const cleanEmail = regEmail.trim().toLowerCase();
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setRegError("Enter the 6-digit numeric code sent to your email.");
      return;
    }
    setVerifyingCode(true);
    try {
      const res = await fetch("/api/auth/homeowner/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          code: otpCode.trim(),
        }),
      });
      const json = (await res.json()) as {
        verified?: boolean;
        verificationToken?: string;
        error?: string;
      };
      if (!res.ok || !json.verified || !json.verificationToken) {
        setRegError(json.error ?? "Invalid or expired verification code.");
        return;
      }
      setVerificationToken(json.verificationToken);
      setEmailNotice(`Email verified (${cleanEmail}).`);
    } catch {
      setRegError("Network error while verifying code.");
    } finally {
      setVerifyingCode(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setRegError("");
    if (!fullName.trim()) {
      setRegError("Enter your full name.");
      return;
    }
    if ((phone.match(/\d/g)?.length ?? 0) < 7) {
      setRegError(
        "Enter a valid phone number so matched GTA Heroes can contact you."
      );
      return;
    }
    if (!verificationToken) {
      setRegError("Verify your email with the 6-digit code first.");
      return;
    }
    if (regPassword.length < 8) {
      setRegError("Create a password with at least 8 characters.");
      return;
    }
    if (regPassword !== regPasswordConfirm) {
      setRegError("Passwords do not match.");
      return;
    }

    setRegistering(true);
    try {
      const res = await fetch("/api/auth/homeowner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "register",
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: regEmail.trim().toLowerCase(),
          password: regPassword,
          emailVerificationToken: verificationToken,
        }),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !json.authenticated) {
        setRegError(json.error ?? "Unable to create homeowner account.");
        return;
      }
      setRegPassword("");
      setRegPasswordConfirm("");
      window.dispatchEvent(
        new CustomEvent("hd-homeowner-auth-changed", {
          detail: "homeowner-account",
        })
      );
      await loadAccount();
    } catch {
      setRegError("Network error while creating account.");
    } finally {
      setRegistering(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/homeowner", { method: "DELETE" });
    setAccount(null);
    window.dispatchEvent(
      new CustomEvent("hd-homeowner-auth-changed", {
        detail: "homeowner-account",
      })
    );
  }

  async function handleCloseRequest(leadId: string) {
    setClosingId(leadId);
    setActionBanner("");
    try {
      const res = await fetch(
        `/api/homeowner/leads/${encodeURIComponent(leadId)}`,
        { method: "PATCH" }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionBanner(json.error ?? "Unable to close quote request.");
        return;
      }
      setActionBanner(
        `Closed quote request ${leadId}. No additional GTA Heroes can claim this request.`
      );
      await loadAccount();
    } finally {
      setClosingId(null);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
        Loading your Hero.direct Homeowner Account…
      </div>
    );
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-700 uppercase">
            <UserCheck className="h-4 w-4" />
            Homeowner Account
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            {authTab === "login"
              ? "Sign in to view your GTA quotes"
              : "Create your Homeowner Account"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {authTab === "login"
              ? "Check matched GTA Heroes, track slot availability, or submit another project quote."
              : "Verify your email once and share a phone number for up to 3 matched GTA Heroes to contact you."}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="mt-5 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setLoginError("");
              }}
              className={`rounded-lg px-3.5 py-1.5 transition-colors ${
                authTab === "login"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setRegError("");
              }}
              className={`rounded-lg px-3.5 py-1.5 transition-colors ${
                authTab === "register"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Create Account
            </button>
          </div>

          {authTab === "login" ? (
            showForgotPassword ? (
              <ForgotPasswordPanel
                role="homeowner"
                initialEmail={loginEmail}
                onBackToLogin={() => setShowForgotPassword(false)}
                onResetSuccess={(updatedEmail) => {
                  setLoginEmail(updatedEmail);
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
                  htmlFor="hm-login-email"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="hm-login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.ca"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="hm-login-password"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Password
                  </label>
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
                </div>
                <PasswordInput
                  id="hm-login-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              {loginError && (
                <p className="text-xs font-semibold text-red-600">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {loggingIn ? "Signing In..." : "Sign In to My Quotes"}
              </button>
            </form>
            )
          ) : (
            <form onSubmit={handleRegister} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="hm-reg-name"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="hm-reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Jordan Patel"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="hm-reg-phone"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Phone Number{" "}
                  <span className="font-normal text-slate-500">
                    (For matched GTA Heroes to contact you)
                  </span>
                </label>
                <input
                  id="hm-reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(416) 555-0192"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="hm-reg-email"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Email Address{" "}
                  <span className="font-normal text-slate-500">
                    (6-digit OTP verification required)
                  </span>
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="hm-reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => {
                      setRegEmail(e.target.value);
                      setCodeSent(false);
                      setVerificationToken("");
                      setOtpCode("");
                      setEmailNotice("");
                    }}
                    placeholder="you@example.ca"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSendCode()}
                    disabled={sendingCode}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-60"
                  >
                    {sendingCode
                      ? "Sending..."
                      : codeSent
                      ? "Resend Code"
                      : "Send Code"}
                  </button>
                </div>

                {codeSent && !verificationToken && (
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="Enter 6-digit code"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => void handleVerifyCode()}
                      disabled={verifyingCode}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {verifyingCode ? "Verifying..." : "Verify Code"}
                    </button>
                  </div>
                )}

                {emailNotice && (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    {emailNotice}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="hm-reg-pass"
                    className="mb-1.5 block text-xs font-bold text-slate-700"
                  >
                    Password (min 8 chars)
                  </label>
                  <PasswordInput
                    id="hm-reg-pass"
                    required
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="hm-reg-confirm"
                    className="mb-1.5 block text-xs font-bold text-slate-700"
                  >
                    Confirm Password
                  </label>
                  <PasswordInput
                    id="hm-reg-confirm"
                    required
                    minLength={8}
                    value={regPasswordConfirm}
                    onChange={(e) => setRegPasswordConfirm(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {regError && (
                <p className="text-xs font-semibold text-red-600">{regError}</p>
              )}

              <button
                type="submit"
                disabled={registering}
                className="w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {registering
                  ? "Creating Account..."
                  : "Create Verified Homeowner Account"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Summary Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <BadgeCheck className="h-3.5 w-3.5" />
                Verified Homeowner Account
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
              {account.fullName}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Mail className="h-3.5 w-3.5 text-emerald-600" />
                {account.email}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Phone className="h-3.5 w-3.5 text-emerald-600" />
                {account.phone}
              </span>
              <span className="font-mono text-slate-400">
                ID: {account.homeownerId}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/quote"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Request New Quotes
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

      {actionBanner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {actionBanner}
        </div>
      )}

      {/* Homeowner Quote Requests */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <ClipboardList className="h-5 w-5 text-emerald-600" />
              Your Quote Requests ({account.leads.length})
            </h2>
            <p className="text-xs text-slate-500">
              Matched GTA Heroes contact you at {account.phone} or{" "}
              {account.email} (max 3 per request).
            </p>
          </div>
        </div>

        {account.leads.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-slate-500">
              You have not submitted any quote requests yet.
            </p>
            <Link
              href="/quote"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Start a GTA Quote Request →
            </Link>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {account.leads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-700">
                        {lead.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          lead.isLocked
                            ? "bg-slate-200 text-slate-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {lead.isLocked && <Lock className="h-3 w-3" />}
                        {lead.claimedCount}/{lead.maxCap} Heroes Matched
                        {lead.isLocked ? " · Closed" : " · Open"}
                      </span>
                      <span className="text-slate-400">{lead.createdAt}</span>
                    </div>

                    <h3 className="mt-2 text-base font-extrabold text-slate-900">
                      {lead.serviceName} · {lead.subTask}
                    </h3>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {lead.cityName} ({lead.postalCode})
                      </span>
                      <span>· {lead.urgency}</span>
                      <span>· {lead.budgetRange}</span>
                      <span>· Contact via {lead.contactMethod}</span>
                    </p>
                  </div>

                  {!lead.isLocked && (
                    <button
                      type="button"
                      disabled={closingId === lead.id}
                      onClick={() => void handleCloseRequest(lead.id)}
                      className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {closingId === lead.id
                        ? "Closing..."
                        : "Close Request Early"}
                    </button>
                  )}
                </div>

                {lead.claimedPros.length > 0 ? (
                  <div className="mt-4 border-t border-slate-200/80 pt-3">
                    <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                      Matched GTA Heroes
                    </p>
                    <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                      {lead.claimedPros.map((hero) => (
                        <div
                          key={hero.id}
                          className="rounded-xl border border-emerald-200 bg-white p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Matched
                            </span>
                            <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                              <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                              {hero.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="mt-1 font-extrabold text-slate-900">
                            {hero.businessName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {hero.credentialBadge}
                          </p>
                          <p className="mt-1 text-[11px] text-emerald-700">
                            Claimed {hero.claimedAt}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 border-t border-slate-200/80 pt-3 text-xs text-slate-500">
                    Waiting for vetted {lead.region} Heroes to claim a slot.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
