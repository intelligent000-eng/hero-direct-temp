"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Star,
} from "lucide-react";
import { GTA_CITIES, getCityBySlug } from "@/data/gta";
import { GTA_SERVICES, getServiceBySlug } from "@/data/services";
import type { MatchedProPreview } from "@/data/pros";
import type { LeadDto } from "@/lib/db";
import { formatPostal, lookupGtaPostal } from "@/lib/postal";
import { ForgotPasswordPanel } from "@/components/ForgotPasswordPanel";
import { PasswordInput } from "@/components/PasswordInput";
import { ServiceIcon } from "@/components/ServiceIcon";

interface QuoteHomeownerSession {
  homeownerId: string;
  fullName: string;
  email: string;
  phone: string;
}

const PROPERTY_TYPES = ["Detached", "Semi-Detached", "Townhouse", "Condo / Loft"];
const URGENCY_OPTIONS = [
  { label: "Emergency Today", badge: "Priority < 30m" },
  { label: "Within 48 Hours", badge: "Fast Track" },
  { label: "This Week", badge: "Standard" },
  { label: "Planning (1–3 Months)", badge: "Quotes & Estimates" },
];
const BUDGET_RANGES = [
  "Under $1,000 CAD",
  "$1,000 – $3,500 CAD",
  "$3,500 – $10,000 CAD",
  "$10,000 – $30,000 CAD",
  "$30,000+ CAD",
  "Not sure — need hero assessment",
];

export function QuoteFunnel() {
  const searchParams = useSearchParams();

  const initialServiceSlug =
    getServiceBySlug(searchParams.get("service") ?? "")?.slug ?? "hvac";
  const initialCityParam = getCityBySlug(searchParams.get("city") ?? "")?.slug ?? "";
  const initialPostalParam = formatPostal(searchParams.get("postal") ?? "");

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [serviceSlug, setServiceSlug] = useState(initialServiceSlug);
  const [subTask, setSubTask] = useState(
    () => getServiceBySlug(initialServiceSlug)?.subTasks[0] ?? ""
  );
  const [propertyType, setPropertyType] = useState("Detached");

  const [postalCode, setPostalCode] = useState(initialPostalParam);
  const [citySlug, setCitySlug] = useState(initialCityParam || "toronto");
  const [urgency, setUrgency] = useState("This Week");

  const [budgetRange, setBudgetRange] = useState("Not sure — need hero assessment");
  const [notes, setNotes] = useState("");
  const [contactMethod, setContactMethod] = useState<"Call" | "SMS" | "Email">("SMS");

  const [homeownerName, setHomeownerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [caslConsent, setCaslConsent] = useState(true);
  const [companyTrap, setCompanyTrap] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Homeowner Auth + Required Email Verification at Step 4
  const [homeownerSession, setHomeownerSession] =
    useState<QuoteHomeownerSession | null>(null);
  const [step4AuthMode, setStep4AuthMode] = useState<"register" | "login">(
    "register"
  );
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [emailVerificationToken, setEmailVerificationToken] = useState("");
  const [otpNotice, setOtpNotice] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetNotice, setResetNotice] = useState("");

  const [submittedLead, setSubmittedLead] = useState<LeadDto | null>(null);
  const [matchedPros, setMatchedPros] = useState<MatchedProPreview[]>([]);
  const [notificationsCount, setNotificationsCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedService = getServiceBySlug(serviceSlug) ?? GTA_SERVICES[0];
  const postalLookup = lookupGtaPostal(postalCode);
  const resolvedCity = postalLookup.city ?? getCityBySlug(citySlug) ?? GTA_CITIES[0];

  // Keep subTask aligned when user changes trade service
  useEffect(() => {
    const svc = getServiceBySlug(serviceSlug);
    if (svc && !svc.subTasks.includes(subTask)) {
      setSubTask(svc.subTasks[0] ?? "");
    }
  }, [serviceSlug, subTask]);

  // Sync city dropdown when postal lookup detects a city
  useEffect(() => {
    if (postalLookup.city) {
      setCitySlug(postalLookup.city.slug);
    }
  }, [postalLookup.city]);

  // Load signed-in homeowner session so returning homeowners skip sign-up/OTP
  useEffect(() => {
    async function syncHomeownerSession() {
      try {
        const res = await fetch("/api/auth/homeowner", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          authenticated: boolean;
          homeowner: QuoteHomeownerSession | null;
        };
        if (json.authenticated && json.homeowner) {
          setHomeownerSession(json.homeowner);
          setHomeownerName((prev) => prev || json.homeowner!.fullName);
          setEmail(json.homeowner.email);
          setPhone((prev) => prev || json.homeowner!.phone);
        } else {
          setHomeownerSession(null);
        }
      } catch {
        // Non-blocking
      }
    }
    void syncHomeownerSession();
    const onAuthChanged = () => void syncHomeownerSession();
    window.addEventListener("hd-homeowner-auth-changed", onAuthChanged);
    return () => {
      window.removeEventListener("hd-homeowner-auth-changed", onAuthChanged);
    };
  }, []);

  async function handleSendOtp() {
    setErrorMsg("");
    setOtpNotice("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg("Enter your email address first to receive a verification code.");
      return;
    }
    setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/homeowner/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          fullName: homeownerName.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(json.error ?? "Unable to send verification code.");
        return;
      }
      setOtpSent(true);
      setEmailVerificationToken("");
      setOtpNotice(
        `Sent a 6-digit code from info@hero-direct.ca to ${cleanEmail}.`
      );
    } catch {
      setErrorMsg("Network error while sending verification email.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    setErrorMsg("");
    setOtpNotice("");
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg("Enter the 6-digit numeric code sent to your email.");
      return;
    }
    setVerifyingOtp(true);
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
        setErrorMsg(json.error ?? "Invalid or expired verification code.");
        return;
      }
      setEmailVerificationToken(json.verificationToken);
      setOtpNotice(`Email verified (${cleanEmail}).`);
    } catch {
      setErrorMsg("Network error while verifying email code.");
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleInlineHomeownerLogin() {
    setErrorMsg("");
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setErrorMsg("Enter your homeowner email and password to sign in.");
      return;
    }
    setSigningIn(true);
    try {
      const res = await fetch("/api/auth/homeowner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "login",
          email: cleanEmail,
          password: loginPassword,
        }),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        homeowner?: QuoteHomeownerSession;
        error?: string;
      };
      if (!res.ok || !json.authenticated || !json.homeowner) {
        setErrorMsg(json.error ?? "Invalid homeowner email or password.");
        return;
      }
      setHomeownerSession(json.homeowner);
      setHomeownerName(json.homeowner.fullName);
      setEmail(json.homeowner.email);
      setPhone(json.homeowner.phone);
      setLoginPassword("");
      window.dispatchEvent(
        new CustomEvent("hd-homeowner-auth-changed", { detail: "quote" })
      );
    } catch {
      setErrorMsg("Network error while signing in.");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleHomeownerSignOutInline() {
    await fetch("/api/auth/homeowner", { method: "DELETE" });
    setHomeownerSession(null);
    window.dispatchEvent(
      new CustomEvent("hd-homeowner-auth-changed", { detail: "quote" })
    );
  }

  function handleNext() {
    setErrorMsg("");
    if (step === 2 && !postalLookup.isCompleteFormat && !postalCode.trim()) {
      setErrorMsg("Please enter your GTA postal code (e.g., M5V 2T6) so we can match nearby heroes.");
      return;
    }
    if (step === 2 && postalCode.trim() && !postalLookup.isCompleteFormat) {
      setErrorMsg("Please complete a 6-character Canadian postal code (e.g., L5B 1M2).");
      return;
    }
    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step !== 4 || isSubmitting) return;
    setErrorMsg("");

    if (!homeownerSession && step4AuthMode === "login") {
      setErrorMsg("Click Sign In first or switch to Create Homeowner Account.");
      return;
    }
    if (!homeownerName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if ((phone.match(/\d/g)?.length ?? 0) < 7) {
      setErrorMsg(
        "Please enter a valid phone number so matched GTA Heroes can contact you."
      );
      return;
    }
    if (!homeownerSession) {
      if (!email.trim()) {
        setErrorMsg("Please enter your email address.");
        return;
      }
      if (!emailVerificationToken) {
        setErrorMsg(
          "Please verify your email with the 6-digit code sent to your inbox before submitting."
        );
        return;
      }
      if (signupPassword.length < 8) {
        setErrorMsg("Create an account password with at least 8 characters.");
        return;
      }
      if (signupPassword !== signupPasswordConfirm) {
        setErrorMsg("Account passwords do not match.");
        return;
      }
    }
    if (!caslConsent) {
      setErrorMsg("Please confirm consent so matched heroes can send your quotes.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceSlug: selectedService.slug,
          subTask,
          citySlug: resolvedCity.slug,
          postalCode: postalLookup.formatted || resolvedCity.samplePostal,
          propertyType,
          urgency,
          budgetRange,
          notes,
          homeownerName: homeownerName.trim(),
          homeownerPhone: phone.trim(),
          homeownerEmail: email.trim().toLowerCase(),
          password: homeownerSession ? undefined : signupPassword,
          emailVerificationToken: homeownerSession
            ? undefined
            : emailVerificationToken,
          contactMethod,
          caslConsent,
          companyTrap,
        }),
      });

      const payload = (await response.json()) as {
        lead?: LeadDto;
        notifiedPros?: MatchedProPreview[];
        notificationsCount?: number;
        homeownerAccountCreated?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.lead) {
        setErrorMsg(payload.error ?? "Unable to submit your request. Please try again.");
        return;
      }

      if (payload.homeownerAccountCreated) {
        window.dispatchEvent(
          new CustomEvent("hd-homeowner-auth-changed", { detail: "quote" })
        );
      }

      setMatchedPros(payload.notifiedPros ?? []);
      setNotificationsCount(payload.notificationsCount ?? 0);
      setSubmittedLead(payload.lead);
    } catch {
      setErrorMsg("Network error while saving your quote request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submittedLead) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-xl sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-700">
                    {submittedLead.id}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Lead Quality Score: {submittedLead.qualityScore}/100
                  </span>
                </div>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                  Saved & routed to {matchedPros.length} vetted {submittedLead.cityName} heroes
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Your brief is saved in our GTA database for{" "}
                  <span className="font-mono font-semibold">{submittedLead.postalCode}</span> and
                  capped at <strong>{submittedLead.maxCap} heroes max</strong> ({submittedLead.claimedCount}/
                  {submittedLead.maxCap} claimed so far).
                </p>
              </div>
            </div>
          </div>

          {/* Summary Grid */}
          <div className="mt-6 grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-4">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase">Service</span>
              <p className="text-sm font-bold text-slate-900">{submittedLead.serviceName}</p>
              <p className="text-xs text-slate-600">{submittedLead.subTask}</p>
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase">Location</span>
              <p className="text-sm font-bold text-slate-900">{submittedLead.cityName}</p>
              <p className="font-mono text-xs text-slate-600">{submittedLead.postalCode}</p>
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase">Urgency</span>
              <p className="text-sm font-bold text-slate-900">{submittedLead.urgency}</p>
              <p className="text-xs text-slate-600">{submittedLead.propertyType}</p>
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase">Contact Via</span>
              <p className="text-sm font-bold text-slate-900">{submittedLead.contactMethod}</p>
              <p className="text-xs text-slate-600">{submittedLead.homeownerName}</p>
            </div>
          </div>

          {/* Matched Heroes */}
          <div className="mt-6">
            <h3 className="text-sm font-bold tracking-wider text-slate-500 uppercase">
              Heroes Notified in {submittedLead.region}
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {matchedPros.map((pro) => (
                <div
                  key={pro.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <BadgeCheck className="h-4 w-4" />
                        Verified
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        {pro.rating} ({pro.reviewCount})
                      </span>
                    </div>
                    <h4 className="mt-2 text-base font-bold text-slate-900">
                      {pro.businessName}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {pro.city} · {pro.yearsInGta} yrs in GTA
                    </p>
                    <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
                      {pro.credentialBadge}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs font-semibold text-emerald-700">
                    <Clock className="h-3.5 w-3.5" />
                    {pro.etaText}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Next Action Links */}
          <div className="mt-7 flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                setSubmittedLead(null);
                setStep(1);
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Submit Another Request
            </button>
            <div className="flex flex-wrap gap-3">
              {notificationsCount > 0 && (
                <Link
                  href="/admin"
                  className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  {notificationsCount} SMS/Email Alerts Logged →
                </Link>
              )}
              <Link
                href="/homeowner-account"
                className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
              >
                My Homeowner Account →
              </Link>
              <Link
                href="/heroes#routing-demo"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                See Your Lead in Hero Routing Inbox
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12">
      {/* Main Form Card */}
      <div className="lg:col-span-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          {/* Step Progress Bar */}
          <div className="mb-7">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>STEP {step} OF 4</span>
              <span className="text-emerald-700">
                {step === 1 && "Project & Trade"}
                {step === 2 && "GTA Postal & Urgency"}
                {step === 3 && "Scope & Preferences"}
                {step === 4 && "Contact & Lead Lock"}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((num) => (
                <div
                  key={num}
                  className={`h-2 rounded-full transition-colors ${
                    num <= step ? "bg-emerald-600" : "bg-slate-100"
                  }`}
                />
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* STEP 1 */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Which GTA home trade do you need?
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Select your service category, specific job type, and property type.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                  {GTA_SERVICES.map((svc) => {
                    const active = svc.slug === serviceSlug;
                    return (
                      <button
                        key={svc.slug}
                        type="button"
                        onClick={() => setServiceSlug(svc.slug)}
                        className={`flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition-all ${
                          active
                            ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/20"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                            active
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <ServiceIcon slug={svc.slug} className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-bold text-slate-900">{svc.shortName}</span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold tracking-wider text-slate-600 uppercase">
                    Specific {selectedService.shortName} Work
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {selectedService.subTasks.map((task) => {
                      const selected = subTask === task;
                      return (
                        <button
                          key={task}
                          type="button"
                          onClick={() => setSubTask(task)}
                          className={`rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-all ${
                            selected
                              ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold"
                              : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {task}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold tracking-wider text-slate-600 uppercase">
                    Property Type
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PROPERTY_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setPropertyType(type)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                          propertyType === type
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Where in the GTA is the property?
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Your postal code ensures we match contractors who actively serve your
                    municipality—without out-of-area travel markups.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="quote-postal"
                      className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                    >
                      GTA Postal Code
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="quote-postal"
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(formatPostal(e.target.value))}
                        placeholder="e.g. M5V 2T6"
                        maxLength={7}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 font-mono text-base font-bold tracking-wider text-slate-900 uppercase focus:border-emerald-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="quote-city"
                      className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                    >
                      Municipality
                    </label>
                    <select
                      id="quote-city"
                      value={citySlug}
                      onChange={(e) => {
                        setCitySlug(e.target.value);
                        const chosen = getCityBySlug(e.target.value);
                        if (chosen && !postalCode) {
                          setPostalCode(chosen.samplePostal);
                        }
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    >
                      {GTA_CITIES.map((city) => (
                        <option key={city.slug} value={city.slug}>
                          {city.name} ({city.region})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                    postalLookup.isGtaMatch
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                >
                  {postalLookup.message}
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold tracking-wider text-slate-600 uppercase">
                    How soon do you need help?
                  </label>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {URGENCY_OPTIONS.map((opt) => {
                      const active = urgency === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setUrgency(opt.label)}
                          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                            active
                              ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          }`}
                        >
                          <span className="text-sm font-bold text-slate-900">{opt.label}</span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            {opt.badge}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Share scope & contact preferences
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Better details yield more accurate CAD estimates and fewer back-and-forth calls.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="quote-budget"
                    className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                  >
                    Estimated Budget Comfort (CAD)
                  </label>
                  <select
                    id="quote-budget"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  >
                    {BUDGET_RANGES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quote-notes"
                    className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                  >
                    Project Notes (Optional)
                  </label>
                  <textarea
                    id="quote-notes"
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={`e.g. Basement access via side door, looking for ${selectedService.shortName.toLowerCase()} quotes in ${resolvedCity.name}...`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold tracking-wider text-slate-600 uppercase">
                    Preferred Contact Method
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(["SMS", "Call", "Email"] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setContactMethod(method)}
                        className={`rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                          contactMethod === method
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4 */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {homeownerSession
                      ? "Confirm your contact details"
                      : "Create your Homeowner Account to receive 3 quotes"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Only up to 3 matched {resolvedCity.name} heroes can view your request.
                  </p>
                </div>

                {homeownerSession ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs">
                      <span className="font-semibold text-emerald-900">
                        Signed in as <strong>{homeownerSession.fullName}</strong> (
                        {homeownerSession.email})
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleHomeownerSignOutInline()}
                        className="font-bold text-emerald-800 underline hover:text-emerald-950"
                      >
                        Switch Account
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="quote-name"
                          className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                        >
                          Full Name
                        </label>
                        <input
                          id="quote-name"
                          type="text"
                          value={homeownerName}
                          onChange={(e) => setHomeownerName(e.target.value)}
                          placeholder="e.g. Jordan Patel"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="quote-phone"
                          className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                        >
                          Phone Number (For Heroes to Contact)
                        </label>
                        <input
                          id="quote-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="(416) 555-0192"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          setStep4AuthMode("register");
                          setErrorMsg("");
                        }}
                        className={`rounded-lg px-3.5 py-1.5 transition-colors ${
                          step4AuthMode === "register"
                            ? "bg-slate-900 text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        New Homeowner Sign-Up
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStep4AuthMode("login");
                          setErrorMsg("");
                        }}
                        className={`rounded-lg px-3.5 py-1.5 transition-colors ${
                          step4AuthMode === "login"
                            ? "bg-slate-900 text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Already Have Account? Sign In
                      </button>
                    </div>

                    {step4AuthMode === "login" ? (
                      showForgotPassword ? (
                        <ForgotPasswordPanel
                          role="homeowner"
                          initialEmail={loginEmail}
                          onBackToLogin={() => setShowForgotPassword(false)}
                          onResetSuccess={(updatedEmail) => {
                            setLoginEmail(updatedEmail);
                            setLoginPassword("");
                            setErrorMsg("");
                            setResetNotice(
                              "Password updated! Sign in with your new password."
                            );
                          }}
                        />
                      ) : (
                      <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                        {resetNotice && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
                            {resetNotice}
                          </div>
                        )}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="quote-login-email"
                              className="mb-1.5 block text-xs font-bold text-slate-700"
                            >
                              Account Email
                            </label>
                            <input
                              id="quote-login-email"
                              type="email"
                              value={loginEmail}
                              onChange={(e) => setLoginEmail(e.target.value)}
                              placeholder="you@example.ca"
                              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                            />
                          </div>
                          <div>
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <label
                                htmlFor="quote-login-password"
                                className="block text-xs font-bold text-slate-700"
                              >
                                Password
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowForgotPassword(true);
                                  setErrorMsg("");
                                  setResetNotice("");
                                }}
                                className="text-xs font-bold text-emerald-700 hover:underline"
                              >
                                Forgot password?
                              </button>
                            </div>
                            <PasswordInput
                              id="quote-login-password"
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              placeholder="Your password"
                              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleInlineHomeownerLogin()}
                          disabled={signingIn}
                          className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {signingIn ? "Signing In..." : "Sign In & Continue"}
                        </button>
                      </div>
                      )
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="quote-name"
                            className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                          >
                            Full Name
                          </label>
                          <input
                            id="quote-name"
                            type="text"
                            value={homeownerName}
                            onChange={(e) => setHomeownerName(e.target.value)}
                            placeholder="e.g. Jordan Patel"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="quote-phone"
                            className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                          >
                            Phone Number (For Heroes to Contact)
                          </label>
                          <input
                            id="quote-phone"
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="(416) 555-0192"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="quote-email"
                            className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                          >
                            Email Address (Verified by 6-Digit Code)
                          </label>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              id="quote-email"
                              type="email"
                              value={email}
                              onChange={(e) => {
                                setEmail(e.target.value);
                                setOtpSent(false);
                                setEmailVerificationToken("");
                                setOtpCode("");
                                setOtpNotice("");
                              }}
                              placeholder="you@example.ca"
                              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void handleSendOtp()}
                              disabled={sendingOtp}
                              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-60"
                            >
                              {sendingOtp
                                ? "Sending..."
                                : otpSent
                                ? "Resend Code"
                                : "Send 6-Digit Code"}
                            </button>
                          </div>

                          {otpSent && !emailVerificationToken && (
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
                                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-sm text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() => void handleVerifyOtp()}
                                disabled={verifyingOtp}
                                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {verifyingOtp ? "Verifying..." : "Verify Code"}
                              </button>
                            </div>
                          )}

                          {otpNotice && (
                            <p className="mt-2 text-xs font-semibold text-emerald-700">
                              {otpNotice}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="quote-password"
                            className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                          >
                            Account Password (min 8 chars)
                          </label>
                          <PasswordInput
                            id="quote-password"
                            minLength={8}
                            value={signupPassword}
                            onChange={(e) => setSignupPassword(e.target.value)}
                            placeholder="Create password"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="quote-password-confirm"
                            className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
                          >
                            Confirm Password
                          </label>
                          <PasswordInput
                            id="quote-password-confirm"
                            minLength={8}
                            value={signupPasswordConfirm}
                            onChange={(e) =>
                              setSignupPasswordConfirm(e.target.value)
                            }
                            placeholder="Repeat password"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="hidden" aria-hidden="true">
                  <label htmlFor="quote-company-trap">Company Website</label>
                  <input
                    id="quote-company-trap"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={companyTrap}
                    onChange={(e) => setCompanyTrap(e.target.value)}
                  />
                </div>

                <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caslConsent}
                    onChange={(e) => setCaslConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>
                    I consent (per Canada&apos;s CASL rules and our{" "}
                    <Link href="/privacy" className="underline hover:text-slate-900">
                      Privacy Policy
                    </Link>
                    ) to Hero.direct sharing this request with up to{" "}
                    <strong>3 verified {resolvedCity.name} trade heroes</strong> solely to
                    provide quotes for this project, under our{" "}
                    <Link href="/terms" className="underline hover:text-slate-900">
                      Terms
                    </Link>
                    .
                  </span>
                </label>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                {errorMsg}
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-5">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              ) : (
                <span className="text-xs text-slate-500">Free · No obligation</span>
              )}

              {step < 4 ? (
                <button
                  key="btn-next"
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  key="btn-submit"
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Saving & Matching Heroes..." : "Match My 3 GTA Heroes"}
                  <CheckCircle2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Right Summary Sidebar */}
      <aside className="space-y-5 lg:col-span-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-700 uppercase">
            <ShieldCheck className="h-4 w-4" />
            Live Request Summary
          </div>

          <dl className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Trade</dt>
              <dd className="font-bold text-slate-900 text-right">{selectedService.name}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Scope</dt>
              <dd className="font-medium text-slate-800 text-right">{subTask}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">GTA Zone</dt>
              <dd className="font-bold text-slate-900 text-right">
                {resolvedCity.name}
                {postalLookup.formatted ? ` (${postalLookup.formatted})` : ""}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Typical Cost</dt>
              <dd className="font-mono text-xs font-semibold text-slate-900 text-right">
                {selectedService.priceRangeCad}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">License Check</dt>
              <dd className="text-xs font-semibold text-emerald-700 text-right">
                {selectedService.licenseRequired}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white">
          <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider">
            Hero.direct Guarantee
          </h3>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
            <li className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">3-Hero Hard Cap:</strong> Once 3 matched heroes claim
                your brief, the lead locks automatically.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">Ontario Credentials:</strong> Every trade verifies
                WSIB clearance and applicable TSSA/ESA/306A licenses.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">Your Contact Rules:</strong> Heroes contact you via{" "}
                {contactMethod}—no surprise robocalls.
              </span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
