import { NextRequest, NextResponse } from "next/server";
import { GTA_CITIES, getCityBySlug } from "@/data/gta";
import { getServiceBySlug } from "@/data/services";
import {
  createHomeownerCookieConfig,
  getContractorSession,
  getHomeownerSession,
  hashPassword,
  verifyEmailVerificationToken,
} from "@/lib/auth";
import {
  countRecentLeadsByContact,
  createHomeownerInDb,
  createLeadInDb,
  DuplicateHomeownerEmailError,
  findHomeownerByEmailInDb,
  getActiveVerifiedContractorInDb,
  listLeadsFromDb,
} from "@/lib/db";
import { notifyLeadSubmitted } from "@/lib/notifications";
import { lookupGtaPostal } from "@/lib/postal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const region = searchParams.get("region") ?? undefined;
    const service = searchParams.get("service") ?? undefined;
    const proSession = await getContractorSession(request);
    const activePro = proSession
      ? await getActiveVerifiedContractorInDb(proSession.contractorId)
      : null;
    const leads = await listLeadsFromDb({
      region,
      service,
      unlockedForContractorId: activePro?.id,
    });
    return NextResponse.json({ leads });
  } catch (err) {
    console.error("GET /api/leads error:", err);
    return NextResponse.json(
      { error: "Failed to load leads from database." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      serviceSlug?: string;
      subTask?: string;
      citySlug?: string;
      postalCode?: string;
      propertyType?: string;
      urgency?: string;
      budgetRange?: string;
      notes?: string;
      homeownerName?: string;
      homeownerPhone?: string;
      homeownerEmail?: string;
      password?: string;
      emailVerificationToken?: string;
      contactMethod?: "Call" | "SMS" | "Email";
      caslConsent?: boolean;
      companyTrap?: string;
    };

    if ((body.companyTrap ?? "").trim().length > 0) {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const service = getServiceBySlug(body.serviceSlug ?? "");
    if (!service) {
      return NextResponse.json({ error: "Invalid service trade selected." }, { status: 400 });
    }

    if (!body.caslConsent) {
      return NextResponse.json(
        { error: "CASL consent is required before routing quotes." },
        { status: 400 }
      );
    }

    const existingSession = await getHomeownerSession(request);
    let homeownerRecord = existingSession
      ? await findHomeownerByEmailInDb(existingSession.email)
      : null;

    let homeownerName = (body.homeownerName ?? "").trim();
    let homeownerPhone = (body.homeownerPhone ?? "").trim();
    let homeownerEmail = (body.homeownerEmail ?? "").trim().toLowerCase();
    let newlyCreatedHomeowner: {
      homeownerId: string;
      fullName: string;
      email: string;
      phone: string;
    } | null = null;

    if (homeownerRecord) {
      homeownerName = homeownerName || homeownerRecord.fullName;
      homeownerEmail = homeownerRecord.email;
      homeownerPhone = homeownerPhone || homeownerRecord.phone;
      if ((homeownerPhone.match(/\d/g)?.length ?? 0) < 7) {
        return NextResponse.json(
          {
            error:
              "Enter a valid phone number so matched Heroes can contact you.",
          },
          { status: 400 }
        );
      }
    } else {
      const password = body.password ?? "";
      const emailVerificationToken = (body.emailVerificationToken ?? "").trim();

      if (!homeownerName) {
        return NextResponse.json(
          { error: "Full name is required." },
          { status: 400 }
        );
      }
      if ((homeownerPhone.match(/\d/g)?.length ?? 0) < 7) {
        return NextResponse.json(
          {
            error:
              "Phone number is required so matched Heroes can contact you.",
          },
          { status: 400 }
        );
      }
      if (!homeownerEmail) {
        return NextResponse.json(
          { error: "Email address is required to create your homeowner account." },
          { status: 400 }
        );
      }
      if (
        !verifyEmailVerificationToken(
          emailVerificationToken,
          homeownerEmail,
          "homeowner_email_verified"
        )
      ) {
        return NextResponse.json(
          {
            error:
              "Verify your email with the 6-digit code sent to your inbox before submitting (or sign in to your homeowner account).",
          },
          { status: 400 }
        );
      }
      if (password.length < 8) {
        return NextResponse.json(
          { error: "Create an account password with at least 8 characters." },
          { status: 400 }
        );
      }

      const preRateCount = await countRecentLeadsByContact(
        homeownerEmail,
        homeownerPhone
      );
      if (preRateCount >= 3) {
        return NextResponse.json(
          {
            error:
              "Too many recent quote requests for this phone/email. Please wait a few minutes before submitting again.",
          },
          { status: 429 }
        );
      }

      newlyCreatedHomeowner = await createHomeownerInDb({
        fullName: homeownerName,
        email: homeownerEmail,
        phone: homeownerPhone,
        passwordHash: hashPassword(password),
        emailVerified: true,
      });
      homeownerRecord = {
        id: newlyCreatedHomeowner.homeownerId,
        fullName: newlyCreatedHomeowner.fullName,
        email: newlyCreatedHomeowner.email,
        phone: newlyCreatedHomeowner.phone,
        emailVerified: true,
      };
    }

    if (!newlyCreatedHomeowner) {
      const recentCount = await countRecentLeadsByContact(
        homeownerEmail,
        homeownerPhone
      );
      if (recentCount >= 3) {
        return NextResponse.json(
          {
            error:
              "Too many recent quote requests for this phone/email. Please wait a few minutes before submitting again.",
          },
          { status: 429 }
        );
      }
    }

    const postalLookup = lookupGtaPostal(body.postalCode ?? "");
    const city = postalLookup.city ?? getCityBySlug(body.citySlug ?? "") ?? GTA_CITIES[0];
    const subTask = (body.subTask ?? "").trim() || service.subTasks[0] || service.name;
    const propertyType = (body.propertyType ?? "").trim() || "Detached";
    const notes =
      (body.notes ?? "").trim() ||
      `${subTask} inquiry for a ${propertyType.toLowerCase()} home in ${city.name}.`;

    const qualityScore = Math.min(
      99,
      86 + (notes.length > 25 ? 6 : 2) + (postalLookup.isGtaMatch ? 5 : 2)
    );

    const contactMethod: "Call" | "SMS" | "Email" =
      body.contactMethod === "Call" || body.contactMethod === "Email"
        ? body.contactMethod
        : "SMS";

    const result = await createLeadInDb({
      serviceSlug: service.slug,
      serviceName: service.name,
      subTask,
      citySlug: city.slug,
      cityName: city.name,
      region: city.region,
      postalCode: postalLookup.formatted || city.samplePostal,
      propertyType,
      urgency: (body.urgency ?? "").trim() || "This Week",
      budgetRange: (body.budgetRange ?? "").trim() || "Not sure — need hero assessment",
      notes,
      homeownerName,
      homeownerPhone,
      homeownerEmail,
      contactMethod,
      qualityScore,
      homeownerId: homeownerRecord.id,
    });

    const notifications = await notifyLeadSubmitted({
      lead: result.lead,
      homeownerPhone,
      homeownerEmail,
      notifiedPros: result.notifiedPros,
    });

    const response = NextResponse.json(
      {
        ...result,
        notificationsCount: notifications.length,
        homeownerAccountCreated: Boolean(newlyCreatedHomeowner),
      },
      { status: 201 }
    );
    if (newlyCreatedHomeowner) {
      response.cookies.set(createHomeownerCookieConfig(newlyCreatedHomeowner));
    }
    return response;
  } catch (err) {
    if (err instanceof DuplicateHomeownerEmailError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("POST /api/leads error:", err);
    return NextResponse.json(
      { error: "Failed to create lead in database." },
      { status: 500 }
    );
  }
}
