"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { GTA_CITIES } from "@/data/gta";
import { GTA_SERVICES } from "@/data/services";
import { ServiceIcon } from "@/components/ServiceIcon";

interface HeaderContractorSession {
  contractorId: string;
  businessName: string;
}

interface HeaderHomeownerSession {
  homeownerId: string;
  fullName: string;
  email: string;
}

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [contractor, setContractor] = useState<HeaderContractorSession | null>(
    null
  );
  const [homeowner, setHomeowner] = useState<HeaderHomeownerSession | null>(
    null
  );
  const [signingOut, setSigningOut] = useState(false);
  const [signingOutHomeowner, setSigningOutHomeowner] = useState(false);

  const refreshSessions = useCallback(async () => {
    try {
      const [proRes, hmRes] = await Promise.all([
        fetch("/api/auth/contractor", { cache: "no-store" }),
        fetch("/api/auth/homeowner", { cache: "no-store" }),
      ]);
      if (proRes.ok) {
        const proJson = (await proRes.json()) as {
          authenticated: boolean;
          contractor: HeaderContractorSession | null;
        };
        setContractor(proJson.authenticated ? proJson.contractor : null);
      }
      if (hmRes.ok) {
        const hmJson = (await hmRes.json()) as {
          authenticated: boolean;
          homeowner: HeaderHomeownerSession | null;
        };
        setHomeowner(hmJson.authenticated ? hmJson.homeowner : null);
      }
    } catch {
      // Non-blocking: header stays functional if session check fails offline
    }
  }, []);

  useEffect(() => {
    void refreshSessions();
  }, [pathname, refreshSessions]);

  useEffect(() => {
    const onAuthChanged = (event: Event) => {
      const custom = event as CustomEvent<string | undefined>;
      if (custom.detail === "header") return;
      void refreshSessions();
    };
    window.addEventListener("hd-pro-auth-changed", onAuthChanged);
    window.addEventListener("hd-homeowner-auth-changed", onAuthChanged);
    return () => {
      window.removeEventListener("hd-pro-auth-changed", onAuthChanged);
      window.removeEventListener("hd-homeowner-auth-changed", onAuthChanged);
    };
  }, [refreshSessions]);

  async function handleProSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/contractor", { method: "DELETE" });
      setContractor(null);
      window.dispatchEvent(
        new CustomEvent("hd-pro-auth-changed", { detail: "header" })
      );
      setMobileOpen(false);
    } finally {
      setSigningOut(false);
    }
  }

  async function handleHomeownerSignOut() {
    setSigningOutHomeowner(true);
    try {
      await fetch("/api/auth/homeowner", { method: "DELETE" });
      setHomeowner(null);
      window.dispatchEvent(
        new CustomEvent("hd-homeowner-auth-changed", { detail: "header" })
      );
      setMobileOpen(false);
    } finally {
      setSigningOutHomeowner(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-lg font-extrabold tracking-tight">
              Hero<span className="text-emerald-600">.direct</span>
            </span>
            <span className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
              Greater Toronto Area
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {/* Services Dropdown */}
          <div className="group relative">
            <button
              type="button"
              className="flex items-center gap-1 py-1 text-sm font-semibold text-slate-700 transition-colors hover:text-slate-950"
            >
              Services
              <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-hover:rotate-180" />
            </button>
            <div className="invisible absolute left-0 top-full w-[640px] pt-2 opacity-0 transition-all group-hover:visible group-hover:opacity-100">
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                {GTA_SERVICES.map((service) => (
                  <Link
                    key={service.slug}
                    href={`/services/${service.slug}`}
                    className="flex items-center gap-2.5 rounded-xl p-2.5 text-left transition-colors hover:bg-slate-50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <ServiceIcon slug={service.slug} className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        {service.shortName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {service.priceRangeCad}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* GTA Cities Dropdown */}
          <div className="group relative">
            <Link
              href="/gta"
              className={`flex items-center gap-1 py-1 text-sm font-semibold transition-colors ${
                pathname?.startsWith("/gta")
                  ? "text-emerald-700"
                  : "text-slate-700 hover:text-slate-950"
              }`}
            >
              GTA Areas
              <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-hover:rotate-180" />
            </Link>
            <div className="invisible absolute left-0 top-full w-80 pt-2 opacity-0 transition-all group-hover:visible group-hover:opacity-100">
              <div className="grid grid-cols-1 gap-1 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                {GTA_CITIES.map((city) => (
                  <Link
                    key={city.slug}
                    href={`/gta/${city.slug}`}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-900">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                      {city.name}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {city.postalDisplay}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <Link
            href="/heroes"
            className={`text-sm font-semibold transition-colors ${
              pathname === "/heroes" || pathname === "/pros"
                ? "text-emerald-700"
                : "text-slate-700 hover:text-slate-950"
            }`}
          >
            For Heroes & Routing
          </Link>

          <Link
            href="/admin"
            className={`text-sm font-semibold transition-colors ${
              pathname === "/admin"
                ? "text-emerald-700"
                : "text-slate-700 hover:text-slate-950"
            }`}
          >
            Admin
          </Link>

          <a
            href="mailto:info@hero-direct.ca"
            title="Contact Hero.direct Support (info@hero-direct.ca)"
            className="hidden items-center gap-1 text-sm font-semibold text-slate-700 transition-colors hover:text-emerald-700 xl:inline-flex"
          >
            <Mail className="h-3.5 w-3.5 text-emerald-600" />
            Contact Us
          </a>
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-2 md:flex">
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 2xl:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Max 3 Heroes · Zero Spam
          </span>
          {homeowner ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/homeowner-account"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100"
              >
                <span className="max-w-[110px] truncate">
                  My Quotes ({homeowner.fullName.split(" ")[0]})
                </span>
              </Link>
              <button
                type="button"
                onClick={() => void handleHomeownerSignOut()}
                disabled={signingOutHomeowner}
                title="Homeowner Sign Out"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/homeowner-account"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              Homeowner Sign In
            </Link>
          )}
          {contractor ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/hero-account"
                title={`Open Hero Account (${contractor.businessName})`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="hidden max-w-[110px] truncate lg:inline">
                  {contractor.businessName}
                </span>
                <span className="lg:hidden">Hero Account</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleProSignOut()}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5 text-slate-500" />
                {signingOut ? "Signing Out..." : "Hero Sign Out"}
              </button>
            </div>
          ) : (
            <Link
              href="/hero-account"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <LogIn className="h-3.5 w-3.5 text-emerald-600" />
              Hero Sign In
            </Link>
          )}
          <Link
            href="/quote"
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-emerald-700"
          >
            Get Free Quotes
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
                GTA Services
              </p>
              <div className="grid grid-cols-2 gap-2">
                {GTA_SERVICES.map((service) => (
                  <Link
                    key={service.slug}
                    href={`/services/${service.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {service.shortName}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
              <Link
                href="/gta"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                GTA Coverage & Cities
              </Link>
              <Link
                href="/heroes"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                For Heroes & Routing
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Admin Verification & Outbox
              </Link>
              <a
                href="mailto:info@hero-direct.ca"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                <Mail className="h-4 w-4" />
                Contact Us (info@hero-direct.ca)
              </a>
              {homeowner ? (
                <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Homeowner: {homeowner.fullName}
                  </div>
                  <Link
                    href="/homeowner-account"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    My Homeowner Quotes
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleHomeownerSignOut()}
                    disabled={signingOutHomeowner}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4 text-slate-500" />
                    {signingOutHomeowner ? "Signing Out..." : "Homeowner Sign Out"}
                  </button>
                </div>
              ) : (
                <Link
                  href="/homeowner-account"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Homeowner Sign In
                </Link>
              )}
              {contractor ? (
                <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="truncate">
                      Signed in: {contractor.businessName}
                    </span>
                  </div>
                  <Link
                    href="/hero-account"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    My Hero Account
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleProSignOut()}
                    disabled={signingOut}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4 text-slate-500" />
                    {signingOut ? "Signing Out..." : "Hero Sign Out"}
                  </button>
                </div>
              ) : (
                <Link
                  href="/hero-account"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  <LogIn className="h-4 w-4 text-emerald-600" />
                  Hero Sign In
                </Link>
              )}
              <Link
                href="/quote"
                onClick={() => setMobileOpen(false)}
                className="mt-1 rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white"
              >
                Get Free GTA Quotes
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
