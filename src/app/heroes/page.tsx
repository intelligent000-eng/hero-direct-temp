import type { Metadata } from "next";
import Link from "next/link";
import { Lock, MapPin, ShieldCheck } from "lucide-react";
import { ProPortalClient } from "@/components/ProPortalClient";

export const metadata: Metadata = {
  title: "For GTA Heroes & Live Lead Routing | Hero.direct",
  description:
    "See how Hero.direct validates, scores, and caps Greater Toronto Area homeowner leads at 3 vetted heroes per request.",
};

export default function HeroesPage() {
  return (
    <div>
      <section className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              GTA Trade Hero Network
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              High-intent GTA homeowner leads,{" "}
              <span className="text-emerald-400">never oversold</span>
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Pick the exact M- and L-series postal zones you serve across Toronto, Peel, York,
              Halton, and Durham. Every homeowner brief is postal-verified and capped at 3 heroes.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-emerald-400" />
                3-Hero Hard Cap
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-emerald-400" />
                FSA-Level Territory Filtering
              </span>
              <Link
                href="/quote"
                className="text-emerald-300 underline underline-offset-4 hover:text-emerald-200"
              >
                Request free homeowner quotes →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ProPortalClient />
      </div>
    </div>
  );
}
