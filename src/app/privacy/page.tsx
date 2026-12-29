import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy & CASL Compliance | Hero.direct",
  description:
    "How Hero.direct collects, protects, and routes Greater Toronto Area homeowner quote requests under Canadian PIPEDA and CASL rules.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <span className="text-xs font-bold tracking-wider text-emerald-700 uppercase">
          Canada PIPEDA & CASL Notice
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">
              1. What Information We Collect
            </h2>
            <p>
              When you submit a home-service quote request on Hero.direct, we collect
              your name, GTA postal code, municipality, project description, property
              type, and preferred contact method (phone number and/or email address).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">
              2. Strict 3-Hero Lead Cap & Masked Previews
            </h2>
            <p>
              Your full phone number and email address are kept private and are{" "}
              <strong>never</strong> displayed publicly or sold to mass lead brokers. Only
              verified contractors who sign in and claim one of up to 3 slots for your
              request receive your contact details solely to provide a quote for that
              project.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">
              3. Canadian Anti-Spam Legislation (CASL)
            </h2>
            <p>
              We only send transactional quote confirmations, slot-match updates, and
              contractor dispatch alerts tied to requests you explicitly submit with CASL
              consent. You may request deletion of your quote record at any time.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">
              4. Data Storage & Security
            </h2>
            <p>
              Quote requests and contractor verification records are stored in encrypted
              PostgreSQL databases with signed HTTP-only session authentication for
              contractor and administrative portals.
            </p>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6 text-sm">
          <Link href="/quote" className="font-bold text-emerald-700 hover:underline">
            ← Return to Quote Builder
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
