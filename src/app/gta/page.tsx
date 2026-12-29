import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin, Users } from "lucide-react";
import { GTA_CITIES } from "@/data/gta";
import { PostalQuickLookup } from "@/components/PostalQuickLookup";

export const metadata: Metadata = {
  title: "GTA Service Areas & Postal Zones | Hero.direct",
  description:
    "Explore verified home service coverage across Toronto, Mississauga, Brampton, Markham, Vaughan, Oakville, Richmond Hill, Burlington, and Pickering/Ajax.",
};

export default function GtaDirectoryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid items-center gap-8 border-b border-slate-200 pb-10 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <MapPin className="h-3.5 w-3.5" />
            Greater Toronto Area Coverage
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Local GTA quote matching by municipality & postal code
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Hero.direct covers all 5 GTA regions—Toronto, Peel, York, Halton, and Durham West—with
            dedicated local contractor pools so you never wait on out-of-region dispatch.
          </p>
        </div>
        <div className="lg:col-span-6">
          <PostalQuickLookup compact />
        </div>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {GTA_CITIES.map((city) => (
          <div
            key={city.slug}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
                    {city.region}
                  </span>
                  <h2 className="mt-0.5 text-2xl font-extrabold text-slate-900">{city.name}</h2>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                  {city.postalDisplay}
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{city.description}</p>

              <div className="mt-4">
                <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Key Neighbourhoods
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {city.neighbourhoods.slice(0, 4).map((hood) => (
                    <span
                      key={hood}
                      className="rounded-md border border-slate-100 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700"
                    >
                      {hood}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Users className="h-3.5 w-3.5 text-emerald-600" />
                {city.activeProsCount} heroes · ~{city.avgResponseMinutes}m avg
              </span>
              <Link
                href={`/gta/${city.slug}`}
                className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-800"
              >
                {city.name} Hub
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
