"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PasswordInput } from "@/components/PasswordInput";
import {
  BadgeCheck,
  Bell,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import type {
  AdminContractorDto,
  AdminLeadDto,
  ContractorApplicationDto,
  NotificationLogDto,
  PaymentOrderDto,
  SiteVisitStatsDto,
} from "@/lib/db";
import type { NotificationProviderStatus } from "@/lib/notifications";
import { GTA_SERVICES } from "@/data/services";

interface AdminOverviewResponse {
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
  providerStatus: NotificationProviderStatus;
  paymentProviderStatus?: {
    stripeConfigured: boolean;
    stripeWebhookConfigured: boolean;
    interacDepositEmail: string;
    payoneerAccountEmail: string;
  };
}

type AdminTab =
  | "applications"
  | "payments"
  | "leads"
  | "notifications"
  | "contractors"
  | "visits";

const REGIONS = [
  "Toronto",
  "Peel Region",
  "York Region",
  "Halton Region",
  "Durham Region",
];

export function AdminDashboardClient() {
  const [authState, setAuthState] = useState<"checking" | "locked" | "authenticated">(
    "checking"
  );
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("applications");
  const [channelFilter, setChannelFilter] = useState<"ALL" | "SMS" | "Email">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState("");

  // Inline Admin partial/full refund form state
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [refundDollars, setRefundDollars] = useState("");
  const [refundCredits, setRefundCredits] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundAllowShortfall, setRefundAllowShortfall] = useState(false);

  // Manual Real Contractor Onboarding State
  const [showAddPro, setShowAddPro] = useState(false);
  const [newProName, setNewProName] = useState("");
  const [newProTrade, setNewProTrade] = useState("hvac");
  const [newProRegion, setNewProRegion] = useState("Toronto");
  const [newProBadge, setNewProBadge] = useState("");
  const [newProEmail, setNewProEmail] = useState("");
  const [newProPhone, setNewProPhone] = useState("");
  const [customCredits, setCustomCredits] = useState<Record<string, string>>({});

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        setAuthState("locked");
        setData(null);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewResponse;
        setData(json);
        setAuthState("authenticated");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setSigningIn(true);
    try {
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const json = (await res.json()) as { authenticated?: boolean; error?: string };
      if (!res.ok || !json.authenticated) {
        setAuthError(json.error ?? "Invalid admin passcode.");
        return;
      }
      setPasscode("");
      await loadOverview();
    } catch {
      setAuthError("Unable to reach authentication server.");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleAdminLogout() {
    await fetch("/api/auth/admin", { method: "DELETE" });
    setData(null);
    setAuthState("locked");
  }

  async function handleReviewApp(appId: string, decision: "approve" | "reject") {
    setBusyId(appId);
    setBannerMsg("");
    try {
      const res = await fetch(`/api/admin/applications/${encodeURIComponent(appId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const json = (await res.json()) as {
        application?: ContractorApplicationDto;
        accessCode?: string;
        notificationsCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to review application.");
        return;
      }
      setBannerMsg(
        decision === "approve"
          ? `Approved ${json.application?.businessName} (Access Code: ${json.accessCode ?? "issued"}) and dispatched ${json.notificationsCount ?? 0} notification(s).`
          : `Marked ${json.application?.businessName} as rejected (${json.notificationsCount ?? 0} notification(s) dispatched).`
      );
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteApp(appId: string, businessName: string) {
    setBusyId(appId);
    setBannerMsg("");
    try {
      const res = await fetch(
        `/api/admin/applications/${encodeURIComponent(appId)}`,
        {
          method: "DELETE",
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to delete application.");
        return;
      }
      setBannerMsg(`Deleted application ${appId} (${businessName}) from database.`);
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleLeadAction(
    leadId: string,
    action: "lock" | "reopen" | "resend"
  ) {
    setBusyId(leadId);
    setBannerMsg("");
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json()) as { resentCount?: number; error?: string };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to update lead.");
        return;
      }
      if (action === "resend") {
        setBannerMsg(
          `Re-dispatched alert notifications to ${json.resentCount ?? 0} matched GTA heroes for ${leadId}.`
        );
      } else {
        setBannerMsg(
          action === "lock"
            ? `Locked ${leadId} against additional claims.`
            : `Reopened ${leadId} for contractor claims.`
        );
      }
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteLead(leadId: string) {
    setBusyId(leadId);
    setBannerMsg("");
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setBannerMsg(`Deleted lead ${leadId} from database.`);
        await loadOverview();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetDemo(mode: "demo_only" | "all_leads") {
    setBusyId("reset-demo");
    setBannerMsg("");
    try {
      const res = await fetch("/api/admin/reset-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const json = (await res.json()) as {
        deletedLeads?: number;
        deletedPros?: number;
        deletedNotifications?: number;
        error?: string;
      };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to clear demo data.");
        return;
      }
      setBannerMsg(
        `Cleaned database: removed ${json.deletedLeads ?? 0} lead(s), ${json.deletedPros ?? 0} demo hero(es), and ${json.deletedNotifications ?? 0} simulated notification(s).`
      );
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreatePro(e: React.FormEvent) {
    e.preventDefault();
    if (!newProName.trim() || !newProEmail.trim()) return;
    setBusyId("create-pro");
    setBannerMsg("");
    try {
      const res = await fetch("/api/admin/contractors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: newProName.trim(),
          city: newProRegion,
          credentialBadge:
            newProBadge.trim() || "Verified Ontario Trade · WSIB Clear",
          serviceSlugs: [newProTrade],
          regions: [newProRegion],
          dispatchEmail: newProEmail.trim(),
          dispatchPhone: newProPhone.trim(),
        }),
      });
      const json = (await res.json()) as {
        contractor?: AdminContractorDto;
        error?: string;
      };
      if (!res.ok || !json.contractor) {
        setBannerMsg(json.error ?? "Failed to add contractor.");
        return;
      }
      setBannerMsg(
        `Added verified hero ${json.contractor.businessName}. Dispatch Login: ${json.contractor.dispatchEmail} · Access Code: ${json.contractor.accessCode}`
      );
      setNewProName("");
      setNewProBadge("");
      setNewProEmail("");
      setNewProPhone("");
      setShowAddPro(false);
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleReviewPayment(
    orderId: string,
    decision: "approve" | "reject" | "refund" | "decline_refund",
    options?: {
      reason?: string;
      amountCadCents?: number;
      creditsToDeduct?: number;
      allowCreditShortfall?: boolean;
    }
  ) {
    setBusyId(orderId);
    setBannerMsg("");
    try {
      const res = await fetch(
        `/api/admin/payments/${encodeURIComponent(orderId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            reason: options?.reason,
            amountCadCents: options?.amountCadCents,
            creditsToDeduct: options?.creditsToDeduct,
            allowCreditShortfall: options?.allowCreditShortfall,
          }),
        }
      );
      const json = (await res.json()) as {
        order?: PaymentOrderDto;
        newCredits?: number;
        refundedDeltaCents?: number;
        deductedCredits?: number;
        alreadyRefunded?: boolean;
        error?: string;
      };
      if (!res.ok || !json.order) {
        setBannerMsg(json.error ?? "Failed to update payment order.");
        return;
      }
      if (decision === "approve") {
        setBannerMsg(
          `Confirmed ${json.order.referenceCode} (+${json.order.credits} credits added to ${json.order.contractorName}; new balance: ${json.newCredits ?? "updated"}).`
        );
      } else if (decision === "refund") {
        const appliedCents =
          json.refundedDeltaCents ?? json.order.refundedAmountCadCents;
        setRefundOrderId(null);
        setBannerMsg(
          `Refunded $${(appliedCents / 100).toFixed(2)} CAD on ${
            json.order.referenceCode
          }${
            json.order.stripeRefundId
              ? ` · Stripe ${json.order.stripeRefundId}`
              : ""
          }. Deducted ${json.deductedCredits ?? 0} credit(s); ${
            json.order.contractorName
          } balance: ${json.newCredits ?? "updated"} credits.`
        );
      } else if (decision === "decline_refund") {
        setRefundOrderId(null);
        setBannerMsg(
          `Declined refund request for ${json.order.referenceCode}; order restored to ${json.order.status.replace(
            "_",
            " "
          )}.`
        );
      } else {
        setBannerMsg(`Marked payment order ${json.order.referenceCode} as rejected.`);
      }
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdjustCredits(
    contractorId: string,
    delta: number,
    businessName?: string
  ) {
    const intDelta = Math.trunc(delta);
    if (!intDelta) return;
    setBusyId(`cred-${contractorId}`);
    setBannerMsg("");
    try {
      const res = await fetch("/api/admin/contractors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractorId, delta: intDelta }),
      });
      const json = (await res.json()) as {
        leadCredits?: number;
        error?: string;
      };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to adjust credits.");
        return;
      }
      setCustomCredits((prev) => ({ ...prev, [contractorId]: "" }));
      setBannerMsg(
        `${intDelta > 0 ? `Added +${intDelta}` : `Deducted ${Math.abs(intDelta)}`} credit(s) ${
          intDelta > 0 ? "to" : "from"
        } ${businessName ?? contractorId}. New balance: ${json.leadCredits ?? 0}.`
      );
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeletePro(contractorId: string, businessName: string) {
    setBusyId(`del-pro-${contractorId}`);
    setBannerMsg("");
    try {
      const res = await fetch(
        `/api/admin/contractors/${encodeURIComponent(contractorId)}`,
        {
          method: "DELETE",
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to delete verified contractor.");
        return;
      }
      setBannerMsg(`Removed verified hero ${businessName} (${contractorId}).`);
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetVisits() {
    setBusyId("reset-visits");
    setBannerMsg("");
    try {
      const res = await fetch("/api/admin/visits", { method: "DELETE" });
      const json = (await res.json()) as { deleted?: number; error?: string };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to reset visit counter.");
        return;
      }
      setBannerMsg(`Reset visit counter (${json.deleted ?? 0} record(s) cleared).`);
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteNotification(notifId: string) {
    setBusyId(`del-ntf-${notifId}`);
    setBannerMsg("");
    try {
      const res = await fetch(
        `/api/admin/notifications/${encodeURIComponent(notifId)}`,
        {
          method: "DELETE",
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to delete notification.");
        return;
      }
      setBannerMsg(`Deleted notification ${notifId} from outbox.`);
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleClearNotifications() {
    setBusyId("clear-outbox");
    setBannerMsg("");
    try {
      const qs =
        channelFilter === "SMS" || channelFilter === "Email"
          ? `?channel=${encodeURIComponent(channelFilter)}`
          : "";
      const res = await fetch(`/api/admin/notifications${qs}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { deletedCount?: number; error?: string };
      if (!res.ok) {
        setBannerMsg(json.error ?? "Failed to clear outbox.");
        return;
      }
      setBannerMsg(
        `Cleared ${json.deletedCount ?? 0} notification(s) from outbox.`
      );
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  if (authState === "checking") {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Verifying admin session…
      </div>
    );
  }

  if (authState === "locked") {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Admin Sign-In</h2>
            <p className="text-xs text-slate-500">
              Protected by signed HTTP-only session cookie
            </p>
          </div>
        </div>

        <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-passcode"
              className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
            >
              Admin Passcode (`ADMIN_PASSCODE`)
            </label>
            <PasswordInput
              id="admin-passcode"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter admin passcode"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          {authError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={signingIn}
            className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {signingIn ? "Signing In..." : "Unlock Operations Console"}
          </button>
        </form>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
        Failed to load admin data.
      </div>
    );
  }

  const filteredNotifications = data.notifications.filter(
    (n) => channelFilter === "ALL" || n.channel === channelFilter
  );

  return (
    <div className="space-y-8">
      {/* Notification Provider Status + Actions Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="font-bold tracking-wider text-slate-500 uppercase">
            Transport:
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
              data.providerStatus.twilioConfigured
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Twilio SMS:{" "}
            {data.providerStatus.twilioConfigured ? "Live API" : "Sandbox Audit Log"}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
              data.providerStatus.emailConfigured
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Email:{" "}
            {data.providerStatus.smtpConfigured
              ? "Zoho Mail SMTP"
              : data.providerStatus.resendConfigured
              ? "Resend Live API"
              : "Sandbox Audit Log"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyId === "reset-demo"}
            onClick={() => void handleResetDemo("demo_only")}
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            Clear Demo Seed Data ({data.stats.demoLeadsCount} leads ·{" "}
            {data.stats.demoProsCount} heroes)
          </button>

          <button
            type="button"
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => void handleAdminLogout()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Total GTA Leads
          </span>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {data.stats.totalLeads}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {data.stats.openLeads} open · {data.stats.lockedLeads} locked (3/3)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Pending Hero Reviews
          </span>
          <div className="mt-2 text-3xl font-extrabold text-amber-600">
            {data.stats.pendingApps}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {data.applications.length} total applications
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Verified GTA Heroes
          </span>
          <div className="mt-2 text-3xl font-extrabold text-emerald-700">
            {data.stats.verifiedPros}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {data.stats.verifiedPros - data.stats.demoProsCount} real ·{" "}
            {data.stats.demoProsCount} demo
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Revenue & Billing
          </span>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            ${(data.stats.paidRevenueCadCents / 100).toFixed(0)} CAD
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {data.stats.pendingPayments} pending verification · {data.stats.totalNotifications} alerts
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("visits")}
          className="col-span-2 rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 lg:col-span-1"
        >
          <span className="flex items-center justify-between text-xs font-bold tracking-wider text-slate-400 uppercase">
            <span>Site Visits</span>
            <Eye className="h-3.5 w-3.5 text-emerald-600" />
          </span>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {data.visits.totalViews}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {data.visits.todayViews} today · {data.visits.uniqueVisitorsAllTime} unique
          </p>
        </button>
      </div>

      {bannerMsg && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {bannerMsg}
          </span>
          <button
            type="button"
            onClick={() => setBannerMsg("")}
            className="text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            {
              id: "applications",
              label: `Hero Applications (${data.applications.length})`,
              icon: ShieldCheck,
            },
            {
              id: "payments",
              label: `Payments & Credits (${data.paymentOrders.length})`,
              icon: CreditCard,
            },
            {
              id: "leads",
              label: `Lead Management (${data.leads.length})`,
              icon: ClipboardList,
            },
            {
              id: "notifications",
              label: `SMS & Email Outbox (${data.notifications.length})`,
              icon: Bell,
            },
            {
              id: "contractors",
              label: `Verified Heroes (${data.contractors.length})`,
              icon: Users,
            },
            {
              id: "visits",
              label: `Site Visits (${data.visits.totalViews})`,
              icon: Eye,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                active
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Contractor Applications */}
      {activeTab === "applications" && (
        <div className="space-y-4">
          {data.applications.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No contractor applications yet. Submit one on{" "}
              <Link href="/heroes" className="font-semibold text-emerald-700 underline">
                /heroes
              </Link>{" "}
              to test the verification queue.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.applications.map((app) => {
                const isPending = app.status === "pending_review";
                const isBusy = busyId === app.id;
                return (
                  <div
                    key={app.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {app.id} · {app.createdAt}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {app.emailVerified && (
                            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-sky-800 uppercase">
                              Email Verified
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              app.status === "approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : app.status === "rejected"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>
                      </div>

                      <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                        {app.businessName}
                      </h3>
                      <p className="text-xs font-semibold text-emerald-700">
                        {app.tradeSlug} · {app.primaryRegion}
                      </p>

                      <dl className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">License / WSIB</dt>
                          <dd className="font-mono font-semibold text-slate-800">
                            {app.licenseNumber || "Not supplied"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Target FSAs</dt>
                          <dd className="font-mono font-semibold text-slate-800">
                            {app.fsaPrefixes || "Region-wide"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Contact</dt>
                          <dd className="font-medium text-slate-800">
                            {[app.contactEmail, app.contactPhone].filter(Boolean).join(" · ")}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                        <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                          Verification Documents ({app.documents?.length ?? 0}/2)
                        </p>
                        {app.documents && app.documents.length > 0 ? (
                          <ul className="mt-2 space-y-2">
                            {app.documents.map((doc) => {
                              const docUrl = `/api/admin/applications/${encodeURIComponent(
                                app.id
                              )}/documents/${encodeURIComponent(doc.id)}`;
                              return (
                                <li
                                  key={doc.id}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="font-bold text-slate-800">
                                      {doc.label}
                                    </div>
                                    <div className="truncate font-mono text-[11px] text-slate-500">
                                      {doc.fileName} ·{" "}
                                      {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <a
                                      href={docUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                      Preview
                                    </a>
                                    <a
                                      href={`${docUrl}?download=1`}
                                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                    >
                                      <Download className="h-3 w-3" />
                                      Download
                                    </a>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-700">
                            <FileText className="h-3.5 w-3.5" />
                            No documents attached on this legacy submission.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        disabled={!isPending || isBusy}
                        onClick={() => void handleReviewApp(app.id, "approve")}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Approve & Issue Code
                      </button>
                      <button
                        type="button"
                        disabled={!isPending || isBusy}
                        onClick={() => void handleReviewApp(app.id, "reject")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeleteApp(app.id, app.businessName)}
                        aria-label={`Delete application ${app.businessName}`}
                        title="Delete application"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Payments & Credits */}
      {activeTab === "payments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
                  data.paymentProviderStatus?.stripeConfigured
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                Stripe Credit & Debit:{" "}
                {data.paymentProviderStatus?.stripeConfigured
                  ? "Live Checkout"
                  : "Needs STRIPE_SECRET_KEY"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
                <Wallet className="h-3.5 w-3.5" />
                Interac & Payoneer:{" "}
                {data.paymentProviderStatus?.interacDepositEmail ?? "info@hero-direct.ca"}
              </span>
            </div>
            <span className="font-mono text-slate-500">
              {data.stats.pendingPayments} awaiting review
            </span>
          </div>

          {data.paymentOrders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No contractor payment orders yet. Heroes can purchase Lead Credits on{" "}
              <Link href="/heroes#billing" className="font-semibold text-emerald-700 underline">
                /heroes
              </Link>{" "}
              via Credit, Debit, Interac e-Transfer, or Payoneer.
            </div>
          ) : (
            <div className="space-y-3">
              {data.paymentOrders.map((order) => {
                const isBusy = busyId === order.id;
                const isManualMethod =
                  order.paymentMethod === "interac" ||
                  order.paymentMethod === "payoneer";
                const isManualPending =
                  order.status === "pending_verification" && isManualMethod;
                const isRejectablePending =
                  order.status === "pending_verification" ||
                  order.status === "pending_checkout";
                const methodLabel =
                  order.paymentMethod === "credit_card"
                    ? "Credit Card"
                    : order.paymentMethod === "debit_card"
                    ? "Debit Card"
                    : order.paymentMethod === "interac"
                    ? "Interac e-Transfer"
                    : "Payoneer";

                const remainingCents = Math.max(
                  0,
                  order.amountCadCents - order.refundedAmountCadCents
                );
                const remainingCredits = Math.max(
                  0,
                  order.credits - order.refundedCredits
                );
                const canAdminRefund =
                  (order.status === "paid" ||
                    order.status === "partially_refunded" ||
                    order.status === "refund_requested") &&
                  remainingCents > 0;

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {order.referenceCode}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {methodLabel}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            order.status === "paid"
                              ? "bg-emerald-100 text-emerald-800"
                              : order.status === "partially_refunded"
                              ? "bg-amber-100 text-amber-900"
                              : order.status === "refunded"
                              ? "bg-slate-200 text-slate-700"
                              : order.status === "refund_requested"
                              ? "bg-orange-100 text-orange-800"
                              : order.status === "rejected" || order.status === "disputed"
                              ? "bg-red-100 text-red-700"
                              : order.status === "cancelled"
                              ? "bg-slate-200 text-slate-600"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {order.status.replace("_", " ")}
                        </span>
                        <span className="text-xs text-slate-400">
                          {order.createdAt}
                        </span>
                      </div>

                      <p className="text-sm font-extrabold text-slate-900">
                        {order.contractorName} · {order.packName} (+{order.credits}{" "}
                        credits · ${(order.amountCadCents / 100).toFixed(2)} CAD)
                      </p>

                      {(order.payerReference || order.notes) && (
                        <p className="font-mono text-xs text-emerald-800">
                          Payer Confirmation: {order.payerReference || "—"}{" "}
                          {order.notes ? `· ${order.notes}` : ""}
                        </p>
                      )}
                      {order.refundedAmountCadCents > 0 && (
                        <p className="font-mono text-xs font-semibold text-amber-800">
                          Refunded so far: ${(order.refundedAmountCadCents / 100).toFixed(2)} of $
                          {(order.amountCadCents / 100).toFixed(2)} CAD ({order.refundedCredits}/
                          {order.credits} credits deducted)
                        </p>
                      )}
                      {order.status === "refund_requested" &&
                        order.requestedRefundCadCents > 0 && (
                          <p className="font-mono text-xs font-semibold text-orange-800">
                            Requested Refund: ${(order.requestedRefundCadCents / 100).toFixed(2)} CAD (
                            {order.requestedRefundCredits} credit(s))
                          </p>
                        )}
                      {(order.refundReason || order.stripeRefundId) && (
                        <p className="font-mono text-xs text-orange-800">
                          {order.stripeRefundId
                            ? `Stripe Refund: ${order.stripeRefundId}`
                            : "Refund Note"}
                          {order.refundReason ? ` · ${order.refundReason}` : ""}
                        </p>
                      )}
                      {(order.disputeId || order.disputeStatus) && (
                        <p className="font-mono text-xs font-semibold text-red-700">
                          Dispute {order.disputeId ?? ""}:{" "}
                          {order.disputeStatus || "open"}
                          {order.disputeCreditsHeld
                            ? ` (${order.disputeCreditsHeld} credits held)`
                            : ""}
                          {order.disputeReason ? ` · ${order.disputeReason}` : ""}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isManualPending && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleReviewPayment(order.id, "approve")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve & Credit +{order.credits}
                        </button>
                      )}
                      {isRejectablePending && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleReviewPayment(order.id, "reject")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {order.status === "pending_checkout" ? "Cancel Unpaid" : "Reject"}
                        </button>
                      )}

                      {canAdminRefund && refundOrderId !== order.id && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              const defaultCents =
                                order.status === "refund_requested" &&
                                order.requestedRefundCadCents > 0
                                  ? Math.min(remainingCents, order.requestedRefundCadCents)
                                  : remainingCents;
                              const defaultCreds =
                                order.status === "refund_requested" &&
                                order.requestedRefundCadCents > 0
                                  ? Math.min(remainingCredits, order.requestedRefundCredits)
                                  : remainingCredits;
                              setRefundOrderId(order.id);
                              setRefundDollars((defaultCents / 100).toFixed(2));
                              setRefundCredits(String(defaultCreds));
                              setRefundReason(order.refundReason || "Admin issued refund");
                              setRefundAllowShortfall(false);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {order.status === "refund_requested"
                              ? "Review / Refund CAD"
                              : order.paymentMethod === "credit_card" ||
                                order.paymentMethod === "debit_card"
                              ? "Full / Partial Stripe Refund"
                              : "Full / Partial Refund"}
                          </button>
                          {order.status === "refund_requested" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleReviewPayment(
                                  order.id,
                                  "decline_refund",
                                  { reason: "Refund request declined by admin" }
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Decline Request
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    </div>

                    {refundOrderId === order.id && (
                      <div className="mt-4 grid gap-3 rounded-2xl border border-rose-200 bg-rose-50/50 p-4 sm:grid-cols-12">
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[11px] font-bold text-slate-700">
                            Refund ($ CAD, max {(remainingCents / 100).toFixed(2)})
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={remainingCents / 100}
                            step="0.01"
                            value={refundDollars}
                            onChange={(e) => setRefundDollars(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[11px] font-bold text-slate-700">
                            Credits to Deduct (0–{remainingCredits})
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={remainingCredits}
                            step={1}
                            value={refundCredits}
                            onChange={(e) => setRefundCredits(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-6">
                          <label className="mb-1 block text-[11px] font-bold text-slate-700">
                            Refund Note / Reason
                          </label>
                          <div className="flex flex-wrap gap-2">
                            <input
                              type="text"
                              value={refundReason}
                              onChange={(e) => setRefundReason(e.target.value)}
                              placeholder="Reason for full or partial refund"
                              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                const parsedDollars = Number.parseFloat(refundDollars);
                                const amountCadCents = Number.isFinite(parsedDollars)
                                  ? Math.round(parsedDollars * 100)
                                  : remainingCents;
                                const parsedCreds = Number.parseInt(refundCredits, 10);
                                const creditsToDeduct = Number.isFinite(parsedCreds)
                                  ? parsedCreds
                                  : remainingCredits;
                                void handleReviewPayment(order.id, "refund", {
                                  amountCadCents,
                                  creditsToDeduct,
                                  reason: refundReason,
                                  allowCreditShortfall: refundAllowShortfall,
                                });
                              }}
                              className="rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-50"
                            >
                              Confirm Refund
                            </button>
                            <button
                              type="button"
                              onClick={() => setRefundOrderId(null)}
                              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
                          <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-rose-900">
                            <input
                              type="checkbox"
                              checked={refundAllowShortfall}
                              onChange={(e) => setRefundAllowShortfall(e.target.checked)}
                              className="rounded border-rose-300"
                            />
                            Allow credit shortfall override (refund CAD even if credits were already spent)
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Lead Management */}
      {activeTab === "leads" && (
        <div className="space-y-3">
          {data.leads.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No leads in the database right now.
            </div>
          ) : (
            data.leads.map((lead) => {
              const isBusy = busyId === lead.id;
              return (
                <div
                  key={lead.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {lead.id}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          lead.isLocked
                            ? "bg-slate-100 text-slate-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {lead.claimedCount}/{lead.maxCap}{" "}
                        {lead.isLocked ? "Locked" : "Open"}
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                        Score {lead.qualityScore}/100
                      </span>
                      {lead.isDemo && (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase">
                          Demo Seed
                        </span>
                      )}
                      <span className="text-xs text-slate-400">{lead.createdAt}</span>
                    </div>

                    <h3 className="text-base font-extrabold text-slate-900">
                      {lead.serviceName} — {lead.subTask}
                    </h3>

                    <p className="text-xs text-slate-600">
                      <strong>{lead.homeownerName}</strong> (
                      {lead.homeownerPhone || "no phone"} ·{" "}
                      {lead.homeownerEmail || "no email"}) · {lead.cityName}{" "}
                      <span className="font-mono">({lead.postalCode})</span> ·{" "}
                      {lead.urgency}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {lead.isLocked ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleLeadAction(lead.id, "reopen")}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Reopen
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleLeadAction(lead.id, "lock")}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Lock Early
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleLeadAction(lead.id, "resend")}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Resend Hero Alerts
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteLead(lead.id)}
                      aria-label={`Delete ${lead.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: Notifications Outbox */}
      {activeTab === "notifications" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Every homeowner confirmation, hero match dispatch, slot claim unlock, and
              application decision is logged here.
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "SMS", "Email"] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannelFilter(ch)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    channelFilter === ch
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {ch}
                </button>
              ))}
              {filteredNotifications.length > 0 && (
                <button
                  type="button"
                  disabled={busyId === "clear-outbox"}
                  onClick={() => void handleClearNotifications()}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear {channelFilter === "ALL" ? "All" : channelFilter}
                </button>
              )}
            </div>
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No notifications dispatched yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          item.channel === "SMS"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-sky-50 text-sky-700"
                        }`}
                      >
                        {item.channel === "SMS" ? (
                          <MessageSquare className="h-3 w-3" />
                        ) : (
                          <Mail className="h-3 w-3" />
                        )}
                        {item.channel}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {item.id}
                      </span>
                      {item.leadId && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                          {item.leadId}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-slate-800">
                        To: {item.recipientName} ({item.recipientContact})
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                        {item.provider}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.status === "sent"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "failed"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="text-xs text-slate-400">{item.createdAt}</span>
                      <button
                        type="button"
                        disabled={busyId === `del-ntf-${item.id}`}
                        onClick={() => void handleDeleteNotification(item.id)}
                        aria-label={`Delete notification ${item.id}`}
                        title="Delete notification"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-45"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-xs font-bold text-slate-900">{item.subject}</p>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Verified Contractors + Access Codes */}
      {activeTab === "contractors" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Verified contractors sign in on{" "}
              <Link href="/hero-account" className="font-semibold text-emerald-700 underline">
                /hero-account
              </Link>{" "}
              using their Dispatch Email and Password or Access Code.
            </p>
            <button
              type="button"
              onClick={() => setShowAddPro((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Verified GTA Hero
            </button>
          </div>

          {showAddPro && (
            <form
              onSubmit={handleCreatePro}
              className="grid gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 sm:grid-cols-3"
            >
              <input
                type="text"
                required
                value={newProName}
                onChange={(e) => setNewProName(e.target.value)}
                placeholder="Business Name"
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900"
              />
              <input
                type="email"
                required
                value={newProEmail}
                onChange={(e) => setNewProEmail(e.target.value)}
                placeholder="Real Dispatch Email"
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900"
              />
              <input
                type="tel"
                value={newProPhone}
                onChange={(e) => setNewProPhone(e.target.value)}
                placeholder="Dispatch Phone (Optional)"
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900"
              />
              <select
                value={newProTrade}
                onChange={(e) => setNewProTrade(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900"
              >
                {GTA_SERVICES.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={newProRegion}
                onChange={(e) => setNewProRegion(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900"
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newProBadge}
                  onChange={(e) => setNewProBadge(e.target.value)}
                  placeholder="License / WSIB #"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-mono text-slate-900"
                />
                <button
                  type="submit"
                  disabled={busyId === "create-pro"}
                  className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.contractors.map((pro) => (
              <div
                key={pro.id}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <BadgeCheck className="h-4 w-4" />
                    Verified
                  </span>
                  <div className="flex items-center gap-1.5">
                    {pro.isDemo && (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 uppercase">
                        Demo
                      </span>
                    )}
                    <span className="text-xs font-bold text-amber-600">
                      ★ {pro.rating} ({pro.reviewCount})
                    </span>
                  </div>
                </div>
                <h3 className="mt-2 text-base font-extrabold text-slate-900">
                  {pro.businessName}
                </h3>
                <p className="text-xs text-slate-500">{pro.city}</p>
                <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
                  {pro.credentialBadge}
                </p>

                <div className="mt-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-[11px]">
                  <div className="truncate text-slate-600">
                    <strong>Login:</strong> {pro.dispatchEmail || pro.id}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 font-mono font-bold text-slate-900">
                    <KeyRound className="h-3 w-3 text-emerald-600" />
                    {pro.accessCode}
                  </div>
                  <div className="mt-2 space-y-2 border-t border-slate-200 pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-800">
                        Credits: {pro.leadCredits}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          disabled={
                            busyId === `cred-${pro.id}` || pro.leadCredits === 0
                          }
                          onClick={() =>
                            void handleAdjustCredits(pro.id, -5, pro.businessName)
                          }
                          className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          disabled={
                            busyId === `cred-${pro.id}` || pro.leadCredits === 0
                          }
                          onClick={() =>
                            void handleAdjustCredits(pro.id, -1, pro.businessName)
                          }
                          className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `cred-${pro.id}`}
                          onClick={() =>
                            void handleAdjustCredits(pro.id, 1, pro.businessName)
                          }
                          className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-40"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `cred-${pro.id}`}
                          onClick={() =>
                            void handleAdjustCredits(pro.id, 5, pro.businessName)
                          }
                          className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-40"
                        >
                          +5
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        aria-label={`Custom credit amount for ${pro.businessName}`}
                        value={customCredits[pro.id] ?? ""}
                        onChange={(e) =>
                          setCustomCredits((prev) => ({
                            ...prev,
                            [pro.id]: e.target.value,
                          }))
                        }
                        placeholder="Custom qty"
                        className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={
                          busyId === `cred-${pro.id}` ||
                          !(Number.parseInt(customCredits[pro.id] ?? "", 10) > 0)
                        }
                        onClick={() => {
                          const qty = Number.parseInt(
                            customCredits[pro.id] ?? "",
                            10
                          );
                          if (qty > 0) {
                            void handleAdjustCredits(pro.id, qty, pro.businessName);
                          }
                        }}
                        className="flex-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[10px] font-bold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        + Add
                      </button>
                      <button
                        type="button"
                        disabled={
                          busyId === `cred-${pro.id}` ||
                          pro.leadCredits === 0 ||
                          !(Number.parseInt(customCredits[pro.id] ?? "", 10) > 0)
                        }
                        onClick={() => {
                          const qty = Number.parseInt(
                            customCredits[pro.id] ?? "",
                            10
                          );
                          if (qty > 0) {
                            void handleAdjustCredits(pro.id, -qty, pro.businessName);
                          }
                        }}
                        className="flex-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        - Deduct
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {pro.serviceSlugs.map((s) => (
                    <span
                      key={s}
                      className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                <div className="mt-3 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={busyId === `del-pro-${pro.id}`}
                    onClick={() => void handleDeletePro(pro.id, pro.businessName)}
                    aria-label={`Delete verified hero ${pro.businessName}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Hero
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: Site Visits & Page Traffic */}
      {activeTab === "visits" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Tracks non-admin page visits across Hero.direct (daily anonymized
              visitor hashes; search bots & prefetches excluded).
            </p>
            <button
              type="button"
              disabled={busyId === "reset-visits"}
              onClick={() => void handleResetVisits()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset Visit Counter
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                All-Time Views
              </span>
              <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
                {data.visits.totalViews}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Unique Visitors
              </span>
              <div className="mt-1.5 text-2xl font-extrabold text-emerald-700">
                {data.visits.uniqueVisitorsAllTime}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Today&apos;s Views (EST/EDT)
              </span>
              <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
                {data.visits.todayViews}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {data.visits.todayUniqueVisitors} unique today
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Last 7 Days
              </span>
              <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
                {data.visits.last7DaysViews}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-3.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Top Visited Pages ({data.visits.topPages.length})
            </div>
            {data.visits.topPages.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No page visits recorded yet. Visits to /, /quote, /heroes, and
                account pages appear here automatically.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.visits.topPages.map((page) => (
                  <div
                    key={page.path}
                    className="flex items-center justify-between px-5 py-3 text-xs"
                  >
                    <span className="font-mono font-bold text-slate-800">
                      {page.path}
                    </span>
                    <div className="flex items-center gap-4 font-mono">
                      <span className="text-slate-600">
                        {page.uniqueVisitors} unique
                      </span>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800">
                        {page.views} views
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
