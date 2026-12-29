import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { recordSiteVisitInDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BOT_UA_RE =
  /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|ahrefsbot|semrushbot|facebookexternalhit|twitterbot|linkedinbot|uptimerobot|pingdom/i;

export async function POST(request: NextRequest) {
  try {
    const purpose =
      request.headers.get("purpose") ||
      request.headers.get("sec-purpose") ||
      "";
    if (
      request.headers.get("next-router-prefetch") === "1" ||
      purpose.toLowerCase().includes("prefetch")
    ) {
      return NextResponse.json({ ok: true, skipped: "prefetch" });
    }

    const ua = request.headers.get("user-agent") ?? "";
    if (BOT_UA_RE.test(ua)) {
      return NextResponse.json({ ok: true, skipped: "bot" });
    }

    const body = (await request.json().catch(() => ({}))) as { path?: string };
    const rawPath = (body.path ?? "/").trim();
    const cleanPath = (rawPath.split("?")[0] || "/").slice(0, 160);

    if (
      !cleanPath.startsWith("/") ||
      cleanPath.startsWith("/admin") ||
      cleanPath.startsWith("/api")
    ) {
      return NextResponse.json({ ok: true, skipped: "internal" });
    }

    const forwarded = request.headers.get("x-forwarded-for") ?? "";
    const ip =
      forwarded.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      "unknown";
    const torontoDay = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Toronto",
    }).format(new Date());

    // Hash IP + User-Agent + Toronto day so unique visitors are counted without storing raw IPs
    const visitorHash = crypto
      .createHash("sha256")
      .update(`${ip}|${ua.slice(0, 120)}|${torontoDay}`)
      .digest("hex")
      .slice(0, 24);

    await recordSiteVisitInDb(cleanPath, visitorHash);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/visits error:", err);
    return NextResponse.json(
      { error: "Failed to record visit." },
      { status: 500 }
    );
  }
}
