import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { resetDemoDataInDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      mode?: "demo_only" | "all_leads";
    };
    const mode = body.mode === "all_leads" ? "all_leads" : "demo_only";
    const result = await resetDemoDataInDb(mode);
    return NextResponse.json({ ok: true, mode, ...result });
  } catch (err) {
    console.error("POST /api/admin/reset-demo error:", err);
    return NextResponse.json(
      { error: "Failed to reset demo data." },
      { status: 500 }
    );
  }
}
