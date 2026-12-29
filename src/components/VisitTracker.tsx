"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Records non-admin page views asynchronously without blocking initial page render.
 */
export function VisitTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<{ path: string; ts: number } | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const now = Date.now();
    const prev = lastTrackedRef.current;
    // Deduplicate strict-mode double mount within 2 seconds on the same route
    if (prev && prev.path === pathname && now - prev.ts < 2000) {
      return;
    }
    lastTrackedRef.current = { path: pathname, ts: now };

    void fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {
      // Non-blocking analytics call
    });
  }, [pathname]);

  return null;
}
