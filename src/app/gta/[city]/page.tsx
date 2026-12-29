import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Users,
} from "lucide-react";
import { GTA_CITIES, getCityBySlug } from "@/data/gta";
import { GTA_SERVICES } from "@/data/services";
import { PostalQuickLookup } from "@/components/PostalQuickLookup";
import { ServiceIcon } from "@/components/ServiceIcon";

interface CityPageProps {
  params: Promise<{ city: string }>;
}

export async function generateStaticParams() {
  return GTA_CITIES.map((city) => ({ city: city.slug }));
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const { city: slug } = await params;
  const city = getCityBySlug(slug);
  if (!city) return { title: "GTA City Not Found | Hero.direct" };

  return {
    title: `${city.name} Home Service Quotes & Vetted Contractors | Hero.direct`,
    description: `Get matched with up to 3 licensed, WSIB-insured HVAC, plumbing, electrical, roofing, and renovation heroes in ${city.name} (${city.postalDisplay}).`,
  };
}

export default async function GtaCityPage({ params }: CityPageProps) {
  const { city: slug } = await params;
  const city = getCityBySlug(slug);
  if (!city) notFound();

  return (
    <div>
      {/* City Hero */}
      <section className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-5 flex items-center gap-2 text-xs text-slate-400">
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <span>/</span>
            <Link href="/gta" className="hover:text-white">
              GTA Areas
            </Link>
            <span>/</span>
            <span className="text-emerald-400 font-semibold">{city.name}</span>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <MapPin className="h-3.5 w-3.5" />
                {city.region} · Postal Zone {city.postalDisplay}
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                Verified home service heroes in{" "}
                <span className="text-emerald-400">{city.name}</span>
              </h1>

              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                {city.description}
              </p>

              <div className="flex flex-wrap gap-5 pt-2 text-xs font-semibold text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-emerald-400" />
                  {city.activeProsCount} active {city.name} heroes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-400" />
                  ~{city.avgResponseMinutes} min avg callback
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Capped at 3 quotes
                </span>
              </div>
            </div>

            <div className="text-slate-900 lg:col-span-6">
              <PostalQuickLookup
                defaultCitySlug={city.slug}
                defaultPostal={city.samplePostal}
                compact
              />
            </div>
          </div>
        </div>
      </section>

      {/* Local Context + Neighbourhoods */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-700 uppercase">
              <Info className="h-4 w-4" />
              Local {city.name} Homeowner Insight
            </div>
            <h2 className="mt-2 text-xl font-extrabold text-slate-900">
              {city.localInsightTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{city.localInsightBody}</p>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              <Building2 className="h-4 w-4 shrink-0 text-slate-500" />
              <span>
                <strong>Common housing stock:</strong> {city.topHousingTypes}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 className="text-base font-extrabold text-slate-900">
              {city.name} Neighbourhoods & FSAs Served
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {city.neighbourhoods.map((hood) => (
                <span
                  key={hood}
                  className="rounded-lg border border-slate-200 bg-[#fafaf8] px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  {hood}
                </span>
              ))}
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Supported Postal Prefixes
              </span>
              <p className="mt-1 font-mono text-xs font-semibold text-slate-700">
                {city.fsaPrefixes.join(" · ")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* City + Service Combination Pages */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-extrabold text-slate-900">
          Popular trade services in {city.name}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Explore local {city.name} trade guides or launch a pre-filled quote request.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GTA_SERVICES.map((service) => (
            <div
              key={service.slug}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:border-emerald-300 hover:shadow-md"
            >
              <div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <ServiceIcon slug={service.slug} className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  {service.shortName} in {city.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{service.tagline}</p>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                <div className="font-mono text-[11px] font-semibold text-slate-700">
                  {service.priceRangeCad}
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/quote?city=${city.slug}&service=${service.slug}&postal=${encodeURIComponent(
                      city.samplePostal
                    )}`}
                    className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Get Quotes
                  </Link>
                  <Link
                    href={`/gta/${city.slug}/${service.slug}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Local Guide
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
