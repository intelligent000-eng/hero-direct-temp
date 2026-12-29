import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { GTA_CITIES } from "@/data/gta";
import { GTA_SERVICES } from "@/data/services";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                Hero<span className="text-emerald-400">.direct</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              Direct home-service quote matching built exclusively for the Greater Toronto Area.
              Every request is verified by postal code and capped at 3 vetted, WSIB-insured local
              heroes.
            </p>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-400">
              <strong className="text-slate-200">Verified GTA Network:</strong> Participating
              trades are verified for Ontario licensing (TSSA, ESA, 306A), WSIB clearance, and
              active commercial liability insurance.
            </div>
          </div>

          {/* Services */}
          <div>
            <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-400 uppercase">
              GTA Trade Services
            </h3>
            <ul className="space-y-2 text-sm">
              {GTA_SERVICES.map((service) => (
                <li key={service.slug}>
                  <Link
                    href={`/services/${service.slug}`}
                    className="text-slate-300 transition-colors hover:text-emerald-400"
                  >
                    {service.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* GTA Municipalities */}
          <div>
            <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-400 uppercase">
              GTA Service Areas
            </h3>
            <ul className="space-y-2 text-sm">
              {GTA_CITIES.map((city) => (
                <li key={city.slug}>
                  <Link
                    href={`/gta/${city.slug}`}
                    className="text-slate-300 transition-colors hover:text-emerald-400"
                  >
                    {city.name}{" "}
                    <span className="font-mono text-xs text-slate-500">
                      ({city.postalDisplay})
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform */}
          <div>
            <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-400 uppercase">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/quote" className="text-white font-semibold hover:text-emerald-400">
                  Start a Quote Request →
                </Link>
              </li>
              <li>
                <Link href="/gta" className="text-slate-300 hover:text-emerald-400">
                  All GTA Postal Zones
                </Link>
              </li>
              <li>
                <Link href="/homeowner-account" className="text-slate-300 hover:text-emerald-400">
                  Homeowner Sign In & My Quotes
                </Link>
              </li>
              <li>
                <Link href="/heroes" className="text-slate-300 hover:text-emerald-400">
                  For Contractors & Live Lead Inbox
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-slate-300 hover:text-emerald-400">
                  Admin Verification & SMS/Email Outbox
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-slate-300 hover:text-emerald-400">
                  Privacy Policy (PIPEDA & CASL)
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-slate-300 hover:text-emerald-400">
                  Terms of Service
                </Link>
              </li>
              <li>
                <a
                  href="mailto:info@hero-direct.ca"
                  className="font-semibold text-emerald-400 hover:text-emerald-300 hover:underline"
                >
                  Contact Us · info@hero-direct.ca
                </a>
              </li>
            </ul>
            <div className="mt-6 space-y-1.5 text-xs text-slate-500">
              <p>Ontario Licensing Checks: ESA / TSSA / 306A</p>
              <p>Coverage: Toronto · Peel · York · Halton · Durham</p>
              <p>CASL-Compliant Consent & Direct Routing</p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Hero.direct — Greater Toronto Area Home Services.</p>
          <p>
            Questions?{" "}
            <a
              href="mailto:info@hero-direct.ca"
              className="font-semibold text-emerald-400 hover:underline"
            >
              info@hero-direct.ca
            </a>{" "}
            · Prices shown in CAD
          </p>
        </div>
      </div>
    </footer>
  );
}
