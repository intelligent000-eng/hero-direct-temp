import nodemailer from "nodemailer";
import type { MatchedProPreview } from "@/data/pros";
import {
  type AdminContractorDto,
  type ContractorApplicationDto,
  type LeadDto,
  type NotificationLogDto,
  type PaymentOrderDto,
  logNotificationInDb,
} from "@/lib/db";
import {
  getInteracDepositEmail,
  getPayoneerAccountEmail,
} from "@/lib/payments";

export interface NotificationProviderStatus {
  smtpConfigured: boolean;
  resendConfigured: boolean;
  emailConfigured: boolean;
  twilioConfigured: boolean;
}

export function getNotificationProviderStatus(): NotificationProviderStatus {
  const smtpConfigured = Boolean(
    process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
  );
  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  return {
    smtpConfigured,
    resendConfigured,
    emailConfigured: smtpConfigured || resendConfigured,
    twilioConfigured: Boolean(
      process.env.TWILIO_ACCOUNT_SID?.trim() &&
        process.env.TWILIO_AUTH_TOKEN?.trim() &&
        process.env.TWILIO_FROM_NUMBER?.trim()
    ),
  };
}

function normalizeOntarioPhoneE164(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return phone.startsWith("+") ? phone : `+${digits}`;
}

export async function dispatchNotification(input: {
  leadId?: string | null;
  recipientType: "homeowner" | "contractor";
  recipientName: string;
  recipientContact: string;
  channel: "SMS" | "Email";
  subject: string;
  body: string;
}): Promise<NotificationLogDto> {
  const status = getNotificationProviderStatus();

  if (input.channel === "Email" && status.smtpConfigured) {
    try {
      const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.zohocloud.ca";
      const parsedPort = Number(process.env.SMTP_PORT?.trim() || "465");
      const smtpPort = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465;
      const smtpUser = process.env.SMTP_USER!.trim();
      const smtpPass = process.env.SMTP_PASS!.trim();
      const fromEmail =
        process.env.SMTP_FROM_EMAIL?.trim() || `Hero.direct GTA <${smtpUser}>`;

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from: fromEmail,
        to: input.recipientContact,
        subject: input.subject,
        text: input.body,
      });

      return logNotificationInDb({
        ...input,
        provider: "smtp",
        status: "sent",
        externalId: info.messageId ?? null,
      });
    } catch (err) {
      console.error("SMTP email dispatch failed:", err);
      return logNotificationInDb({
        ...input,
        provider: "smtp",
        status: "failed",
        externalId: null,
      });
    }
  }

  if (input.channel === "Email" && status.resendConfigured) {
    try {
      const fromEmail =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        "Hero.direct GTA <info@hero-direct.ca>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [input.recipientContact],
          subject: input.subject,
          text: input.body,
        }),
      });
      const json = (await res.json()) as { id?: string };
      return logNotificationInDb({
        ...input,
        provider: "resend",
        status: res.ok ? "sent" : "failed",
        externalId: json.id ?? null,
      });
    } catch {
      return logNotificationInDb({
        ...input,
        provider: "resend",
        status: "failed",
        externalId: null,
      });
    }
  }

  if (input.channel === "SMS" && status.twilioConfigured) {
    try {
      const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
      const token = process.env.TWILIO_AUTH_TOKEN!.trim();
      const from = process.env.TWILIO_FROM_NUMBER!.trim();
      const to = normalizeOntarioPhoneE164(input.recipientContact);

      const form = new URLSearchParams({
        To: to,
        From: from,
        Body: input.body,
      });
      const authHeader = Buffer.from(`${sid}:${token}`).toString("base64");
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${authHeader}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        }
      );
      const json = (await res.json()) as { sid?: string };
      return logNotificationInDb({
        ...input,
        recipientContact: to,
        provider: "twilio",
        status: res.ok ? "sent" : "failed",
        externalId: json.sid ?? null,
      });
    } catch {
      return logNotificationInDb({
        ...input,
        provider: "twilio",
        status: "failed",
        externalId: null,
      });
    }
  }

  // Sandbox / Demo mode: persist complete payload to SQLite notifications_log
  return logNotificationInDb({
    ...input,
    provider: "sandbox-log",
    status: "simulated",
    externalId: null,
  });
}

export async function notifyLeadSubmitted(params: {
  lead: LeadDto;
  homeownerPhone: string;
  homeownerEmail: string;
  notifiedPros: MatchedProPreview[];
}): Promise<NotificationLogDto[]> {
  const { lead, homeownerPhone, homeownerEmail, notifiedPros } = params;
  const logs: NotificationLogDto[] = [];

  // 1. Homeowner Confirmation (prefer SMS if phone exists & SMS/Call chosen, plus Email if provided)
  if (homeownerPhone && (lead.contactMethod === "SMS" || lead.contactMethod === "Call")) {
    logs.push(
      await dispatchNotification({
        leadId: lead.id,
        recipientType: "homeowner",
        recipientName: lead.homeownerName,
        recipientContact: homeownerPhone,
        channel: "SMS",
        subject: `Hero.direct Request ${lead.id} Received`,
        body: `Hi ${lead.homeownerName}, your ${lead.serviceName} request (${lead.id}) for ${lead.postalCode} (${lead.cityName}) is live. Up to ${lead.maxCap} vetted GTA heroes can match—no broker spam.`,
      })
    );
  }

  if (homeownerEmail) {
    logs.push(
      await dispatchNotification({
        leadId: lead.id,
        recipientType: "homeowner",
        recipientName: lead.homeownerName,
        recipientContact: homeownerEmail,
        channel: "Email",
        subject: `[Hero.direct] Your ${lead.cityName} ${lead.serviceName} Quote Brief (${lead.id})`,
        body: `Hi ${lead.homeownerName},\n\nWe routed your ${lead.subTask} request (${lead.id}) in ${lead.cityName} (${lead.postalCode}) to ${notifiedPros.length} vetted GTA heroes:\n${notifiedPros
          .map((p) => `- ${p.businessName} (${p.credentialBadge})`)
          .join("\n")}\n\nYour brief is strictly capped at ${lead.maxCap} heroes.`,
      })
    );
  }

  // 2. Contractor Match Alerts
  for (const pro of notifiedPros) {
    logs.push(
      await dispatchNotification({
        leadId: lead.id,
        recipientType: "contractor",
        recipientName: pro.businessName,
        recipientContact: `dispatch@${pro.id.replace(/^pro-/, "")}.ca`,
        channel: "Email",
        subject: `New GTA Lead ${lead.id}: ${lead.serviceName} in ${lead.cityName} (${lead.postalCode})`,
        body: `New verified ${lead.urgency} lead (${lead.id}) in ${lead.cityName} (${lead.postalCode}). Scope: ${lead.subTask} · ${lead.propertyType} · Budget: ${lead.budgetRange}. Claim one of ${lead.maxCap} slots in your Hero.direct Hero Inbox.`,
      })
    );
  }

  return logs;
}

export async function notifySlotClaimed(params: {
  leadId: string;
  claimedProName: string;
  homeownerName: string;
  homeownerPhone: string;
  homeownerEmail: string;
  contactMethod: "Call" | "SMS" | "Email";
  cityName: string;
  postalCode: string;
  serviceName: string;
  claimedCount: number;
  maxCap: number;
}): Promise<NotificationLogDto[]> {
  const logs: NotificationLogDto[] = [];

  // Contractor unlock receipt
  logs.push(
    await dispatchNotification({
      leadId: params.leadId,
      recipientType: "contractor",
      recipientName: params.claimedProName,
      recipientContact: `dispatch@${params.claimedProName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}.ca`,
      channel: "Email",
      subject: `Slot Claimed (${params.claimedCount}/${params.maxCap}) — Contact Unlocked for ${params.leadId}`,
      body: `You claimed slot ${params.claimedCount}/${params.maxCap} on ${params.leadId} (${params.serviceName}, ${params.cityName} ${params.postalCode}). Homeowner: ${params.homeownerName} · Phone: ${params.homeownerPhone || "N/A"} · Email: ${params.homeownerEmail || "N/A"} · Preferred: ${params.contactMethod}.`,
    })
  );

  // Homeowner update
  const homeownerTarget =
    params.homeownerPhone && params.contactMethod !== "Email"
      ? { channel: "SMS" as const, contact: params.homeownerPhone }
      : params.homeownerEmail
      ? { channel: "Email" as const, contact: params.homeownerEmail }
      : null;

  if (homeownerTarget) {
    logs.push(
      await dispatchNotification({
        leadId: params.leadId,
        recipientType: "homeowner",
        recipientName: params.homeownerName,
        recipientContact: homeownerTarget.contact,
        channel: homeownerTarget.channel,
        subject: `${params.claimedProName} matched on your ${params.leadId} quote`,
        body: `Good news ${params.homeownerName}: vetted GTA hero ${params.claimedProName} claimed slot ${params.claimedCount}/${params.maxCap} on your ${params.serviceName} request (${params.leadId}) and will reach out via ${params.contactMethod}.`,
      })
    );
  }

  return logs;
}

export async function notifyApplicationReviewed(params: {
  application: ContractorApplicationDto;
  decision: "approve" | "reject";
  accessCode?: string;
}): Promise<NotificationLogDto[]> {
  const { application, decision, accessCode } = params;
  const logs: NotificationLogDto[] = [];
  const targetEmail = application.contactEmail || "";
  const targetPhone = application.contactPhone || "";

  const subject =
    decision === "approve"
      ? `[Hero.direct] Approved: ${application.businessName} is now live in ${application.primaryRegion}`
      : `[Hero.direct] Update on your contractor application (${application.id})`;

  const body =
    decision === "approve"
      ? `Welcome to Hero.direct, ${application.businessName}! Your ${application.tradeSlug} contractor profile (${application.id}) is now verified for ${application.primaryRegion}${application.fsaPrefixes ? ` (${application.fsaPrefixes})` : ""}.\n\nSign in at https://www.hero-direct.ca/hero-account (or in the Hero.direct mobile app Hero Portal) using your Dispatch Email (${targetEmail || application.businessName}) and your registered password — or backup Access Code: ${accessCode ?? "(issued in Admin)"}`
      : `Hi ${application.businessName}, thank you for applying (${application.id}). We could not verify your licensing/WSIB details at this time. Reply with updated documentation to re-apply.`;

  if (targetEmail) {
    logs.push(
      await dispatchNotification({
        leadId: null,
        recipientType: "contractor",
        recipientName: application.businessName,
        recipientContact: targetEmail,
        channel: "Email",
        subject,
        body,
      })
    );
  }
  if (targetPhone && decision === "approve") {
    logs.push(
      await dispatchNotification({
        leadId: null,
        recipientType: "contractor",
        recipientName: application.businessName,
        recipientContact: targetPhone,
        channel: "SMS",
        subject,
        body: `Hero.direct: ${application.businessName} is APPROVED for ${application.primaryRegion} leads. Sign in at https://www.hero-direct.ca/hero-account with Access Code ${accessCode ?? ""} to claim open slots.`,
      })
    );
  }

  return logs;
}

export async function notifyApplicationReceived(
  application: ContractorApplicationDto
): Promise<NotificationLogDto[]> {
  const logs: NotificationLogDto[] = [];
  const targetEmail = application.contactEmail?.trim();
  const targetPhone = application.contactPhone?.trim();

  if (targetEmail) {
    logs.push(
      await dispatchNotification({
        leadId: null,
        recipientType: "contractor",
        recipientName: application.businessName,
        recipientContact: targetEmail,
        channel: "Email",
        subject: `[Hero.direct] Application Received (${application.id}) — Verification Pending`,
        body: `Hi ${application.businessName},\n\nWe received your Hero.direct GTA contractor application (${application.id}) for ${application.tradeSlug} in ${application.primaryRegion}.\n\nOur verification team reviews licensing & WSIB details shortly. Once approved, we'll send your verified Access Code so you can sign in at https://www.hero-direct.ca/hero-account and claim GTA homeowner leads.`,
      })
    );
  }

  if (targetPhone) {
    logs.push(
      await dispatchNotification({
        leadId: null,
        recipientType: "contractor",
        recipientName: application.businessName,
        recipientContact: targetPhone,
        channel: "SMS",
        subject: `[Hero.direct] Application ${application.id} Received`,
        body: `Hero.direct: Application ${application.id} for ${application.businessName} is under review. Your verified Access Code will follow once approved.`,
      })
    );
  }

  return logs;
}

export async function notifyContractorOnboarded(
  contractor: AdminContractorDto
): Promise<NotificationLogDto[]> {
  const logs: NotificationLogDto[] = [];
  const targetEmail = contractor.dispatchEmail?.trim();
  const targetPhone = contractor.dispatchPhone?.trim();

  if (targetEmail) {
    logs.push(
      await dispatchNotification({
        leadId: null,
        recipientType: "contractor",
        recipientName: contractor.businessName,
        recipientContact: targetEmail,
        channel: "Email",
        subject: `[Hero.direct] Verified Hero Account Active — ${contractor.businessName}`,
        body: `Welcome to Hero.direct, ${contractor.businessName}!\n\nYour verified contractor account (${contractor.id}) is now active for ${contractor.regions.join(", ")}.\n\nSign in at https://www.hero-direct.ca/hero-account (or in the Hero.direct mobile app Hero Portal) using:\n- Dispatch Email: ${targetEmail}\n- Access Code: ${contractor.accessCode}`,
      })
    );
  }

  if (targetPhone) {
    logs.push(
      await dispatchNotification({
        leadId: null,
        recipientType: "contractor",
        recipientName: contractor.businessName,
        recipientContact: targetPhone,
        channel: "SMS",
        subject: `[Hero.direct] Verified Hero Account Active`,
        body: `Hero.direct: ${contractor.businessName} is verified and active. Sign in at https://www.hero-direct.ca/hero-account with email ${targetEmail || contractor.businessName} and Access Code ${contractor.accessCode}.`,
      })
    );
  }

  return logs;
}

export async function notifyPaymentSubmitted(
  order: PaymentOrderDto
): Promise<NotificationLogDto[]> {
  const logs: NotificationLogDto[] = [];
  const amountCad = `$${(order.amountCadCents / 100).toFixed(2)} CAD`;
  const targetEmail = order.contractorEmail?.trim();
  const isInterac = order.paymentMethod === "interac";
  const depositEmail = isInterac
    ? getInteracDepositEmail()
    : getPayoneerAccountEmail();

  if (targetEmail && (isInterac || order.paymentMethod === "payoneer")) {
    const methodLabel = isInterac ? "Interac e-Transfer" : "Payoneer";
    logs.push(
      await dispatchNotification({
        leadId: null,
        recipientType: "contractor",
        recipientName: order.contractorName,
        recipientContact: targetEmail,
        channel: "Email",
        subject: `[Hero.direct] ${methodLabel} Payment Instructions (${order.referenceCode})`,
        body: `Hi ${order.contractorName},\n\nYour ${order.packName} order (${order.credits} Lead Credits for ${amountCad}) is registered under reference ${order.referenceCode}.\n\nTo complete payment via ${methodLabel}:\n- Send ${amountCad} to: ${depositEmail}\n- Include Reference Code in memo/note: ${order.referenceCode}\n\nOnce confirmed, your Lead Credits are added immediately and you'll receive an email confirmation.`,
      })
    );
  }

  return logs;
}

export async function notifyPaymentReviewed(params: {
  order: PaymentOrderDto;
  decision: "approve" | "reject";
  newCredits?: number;
}): Promise<NotificationLogDto[]> {
  const { order, decision, newCredits } = params;
  const logs: NotificationLogDto[] = [];
  const amountCad = `$${(order.amountCadCents / 100).toFixed(2)} CAD`;
  const targetEmail = order.contractorEmail?.trim();
  if (!targetEmail) return logs;

  const subject =
    decision === "approve"
      ? `[Hero.direct] Payment Confirmed — +${order.credits} Lead Credits Added (${order.referenceCode})`
      : `[Hero.direct] Payment Verification Needed (${order.referenceCode})`;

  const body =
    decision === "approve"
      ? `Hi ${order.contractorName},\n\nWe confirmed your ${amountCad} payment (${order.referenceCode}) for ${order.packName}.\n\n+${order.credits} Lead Credits have been added to your account.${typeof newCredits === "number" ? ` Current balance: ${newCredits} credits.` : ""}\n\nClaim open GTA leads anytime at https://www.hero-direct.ca/heroes or in the Hero.direct mobile app.`
      : `Hi ${order.contractorName},\n\nWe could not match your ${amountCad} transfer (${order.referenceCode}) yet. Please reply to info@hero-direct.ca with your confirmation number or retry checkout in /heroes.`;

  logs.push(
    await dispatchNotification({
      leadId: null,
      recipientType: "contractor",
      recipientName: order.contractorName,
      recipientContact: targetEmail,
      channel: "Email",
      subject,
      body,
    })
  );

  return logs;
}

export async function notifyPaymentRefunded(params: {
  order: PaymentOrderDto;
  decision: "refunded" | "refund_requested" | "refund_declined";
  newCredits?: number;
  refundAmountCadCents?: number;
  deductedCredits?: number;
  reason?: string;
}): Promise<NotificationLogDto[]> {
  const { order, decision, newCredits, reason } = params;
  const logs: NotificationLogDto[] = [];
  const effectiveCents =
    typeof params.refundAmountCadCents === "number"
      ? params.refundAmountCadCents
      : decision === "refund_requested" && order.requestedRefundCadCents > 0
      ? order.requestedRefundCadCents
      : order.amountCadCents;
  const effectiveCredits =
    typeof params.deductedCredits === "number"
      ? params.deductedCredits
      : decision === "refund_requested" && order.requestedRefundCredits > 0
      ? order.requestedRefundCredits
      : order.credits;
  const amountCad = `$${(effectiveCents / 100).toFixed(2)} CAD`;
  const isPartial = effectiveCents < order.amountCadCents;
  const targetEmail = order.contractorEmail?.trim();
  if (!targetEmail) return logs;

  const subject =
    decision === "refunded"
      ? `[Hero.direct] ${isPartial ? "Partial " : ""}Refund Issued — ${amountCad} (${order.referenceCode})`
      : decision === "refund_requested"
      ? `[Hero.direct] ${isPartial ? "Partial " : ""}Refund Request Received — ${amountCad} (${order.referenceCode})`
      : `[Hero.direct] Refund Request Update (${order.referenceCode})`;

  const body =
    decision === "refunded"
      ? `Hi ${order.contractorName},\n\nWe processed a ${isPartial ? "partial " : ""}refund of ${amountCad} for order ${order.referenceCode} (${order.packName}).${order.stripeRefundId ? `\nStripe Refund ID: ${order.stripeRefundId}` : ""}${reason ? `\nNote: ${reason}` : ""}\n\n-${effectiveCredits} Lead Credits were adjusted on your account.${typeof newCredits === "number" ? ` Current balance: ${newCredits} credits.` : ""}`
      : decision === "refund_requested"
      ? `Hi ${order.contractorName},\n\nWe received your ${isPartial ? "partial " : ""}refund request for ${order.referenceCode} (${amountCad} · ${effectiveCredits} credit(s) on ${order.packName}).${reason ? `\nReason: ${reason}` : ""}\n\nOur billing team is reviewing it now and will update you by email.`
      : `Hi ${order.contractorName},\n\nYour refund request for ${order.referenceCode} (${amountCad}) was declined.${reason ? `\nDetails: ${reason}` : ""} Your Lead Credits remain available in your Hero Account.`;

  logs.push(
    await dispatchNotification({
      leadId: null,
      recipientType: "contractor",
      recipientName: order.contractorName,
      recipientContact: targetEmail,
      channel: "Email",
      subject,
      body,
    })
  );

  return logs;
}

export async function notifyProEmailVerificationCode(params: {
  email: string;
  code: string;
  businessName?: string;
}): Promise<NotificationLogDto> {
  const greeting = params.businessName?.trim()
    ? `Hi ${params.businessName.trim()},`
    : "Hi there,";

  return dispatchNotification({
    leadId: null,
    recipientType: "contractor",
    recipientName: params.businessName?.trim() || params.email,
    recipientContact: params.email,
    channel: "Email",
    subject: `[Hero.direct] Your 6-digit Hero verification code: ${params.code}`,
    body: `${greeting}\n\nUse this 6-digit verification code to finish signing up for the Hero.direct GTA Hero Network:\n\nVerification Code: ${params.code}\n\nThis code expires in 15 minutes. If you did not request this code, you can ignore this email.`,
  });
}

export async function notifyHomeownerEmailVerificationCode(params: {
  email: string;
  code: string;
  fullName?: string;
}): Promise<NotificationLogDto> {
  const greeting = params.fullName?.trim()
    ? `Hi ${params.fullName.trim()},`
    : "Hi there,";

  return dispatchNotification({
    leadId: null,
    recipientType: "homeowner",
    recipientName: params.fullName?.trim() || params.email,
    recipientContact: params.email,
    channel: "Email",
    subject: `[Hero.direct] Your 6-digit homeowner verification code: ${params.code}`,
    body: `${greeting}\n\nUse this 6-digit verification code to verify your email on Hero.direct and connect with up to 3 vetted GTA Heroes:\n\nVerification Code: ${params.code}\n\nThis code expires in 15 minutes. If you did not request this code, you can ignore this email.`,
  });
}

export async function notifyPasswordResetCode(params: {
  email: string;
  code: string;
  role: "homeowner" | "contractor";
  displayName?: string;
}): Promise<NotificationLogDto> {
  const label = params.role === "homeowner" ? "Homeowner" : "Hero";
  const greeting = params.displayName?.trim()
    ? `Hi ${params.displayName.trim()},`
    : "Hi there,";

  return dispatchNotification({
    leadId: null,
    recipientType: params.role,
    recipientName: params.displayName?.trim() || params.email,
    recipientContact: params.email,
    channel: "Email",
    subject: `[Hero.direct] ${label} Password Reset Code: ${params.code}`,
    body: `${greeting}\n\nUse this 6-digit verification code to reset your Hero.direct ${label} account password:\n\nReset Code: ${params.code}\n\nThis code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.`,
  });
}
