import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service | Hero.direct",
  description:
    "Terms governing homeowner quote matching and verified Ontario contractor participation on Hero.direct.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <span className="text-xs font-bold tracking-wider text-emerald-700 uppercase">
          Greater Toronto Area Marketplace
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">
              1. Role of Hero.direct
            </h2>
            <p>
              Hero.direct is a local matching platform connecting Greater Toronto Area
              homeowners with independent contractors. Hero.direct does not perform
              construction, mechanical, electrical, or pest-control work directly.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">
              2. Estimates & Ontario Licensing
            </h2>
            <p>
              Price ranges shown across service pages are typical CAD benchmarks for the
              GTA, not binding quotes. Homeowners should always confirm written scope,
              WSIB clearance, and applicable Ontario trade licenses (TSSA, ECRA/ESA, 306A,
              or MECP) directly with their chosen contractor before work begins.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">
              3. Contractor Standards
            </h2>
            <p>
              Participating contractors agree to maintain valid Ontario licensing,
              active Commercial General Liability insurance, and WSIB coverage, and must
              only use unlocked homeowner contact information to quote the specific
              claimed project.
            </p>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6 text-sm">
          <Link href="/" className="font-bold text-emerald-700 hover:underline">
            ← Back to Home
          </Link>
          <a
            href="mailto:info@hero-direct.ca"
            className="font-semibold text-slate-700 hover:text-emerald-700 hover:underline"
          >
            Contact Us: info@hero-direct.ca
          </a>
        </div>
      </div>
    </div>
  );
}
