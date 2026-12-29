import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getAdminOverviewFromDb } from "@/lib/db";
import { getNotificationProviderStatus } from "@/lib/notifications";
import { getPaymentProviderStatus } from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const overview = await getAdminOverviewFromDb();
    const providerStatus = getNotificationProviderStatus();
    const paymentProviderStatus = getPaymentProviderStatus();
    return NextResponse.json({ ...overview, providerStatus, paymentProviderStatus });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json(
      { error: "Failed to load admin overview." },
      { status: 500 }
    );
  }
}
