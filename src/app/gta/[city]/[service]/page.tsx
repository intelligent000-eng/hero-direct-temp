import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, CheckCircle2, Clock, MapPin } from "lucide-react";
import { GTA_CITIES, getCityBySlug } from "@/data/gta";
import { GTA_SERVICES, getServiceBySlug } from "@/data/services";
import { matchProsForLead } from "@/data/pros";
import { PostalQuickLookup } from "@/components/PostalQuickLookup";

interface CityServicePageProps {
  params: Promise<{ city: string; service: string }>;
}

export async function generateStaticParams() {
  const combinations: { city: string; service: string }[] = [];
  for (const city of GTA_CITIES) {
    for (const service of GTA_SERVICES) {
      combinations.push({ city: city.slug, service: service.slug });
    }
  }
  return combinations;
}

export async function generateMetadata({ params }: CityServicePageProps): Promise<Metadata> {
  const { city: citySlug, service: serviceSlug } = await params;
  const city = getCityBySlug(citySlug);
  const service = getServiceBySlug(serviceSlug);
  if (!city || !service) return { title: "Not Found | Hero.direct" };

  return {
    title: `${service.name} in ${city.name} (${city.postalDisplay}) | Hero.direct`,
    description: `Compare up to 3 vetted ${service.shortName.toLowerCase()} contractors in ${city.name}, ${city.region}. Typical CAD range: ${service.priceRangeCad}.`,
  };
}

export default async function CityServicePage({ params }: CityServicePageProps) {
  const { city: citySlug, service: serviceSlug } = await params;
  const city = getCityBySlug(citySlug);
  const service = getServiceBySlug(serviceSlug);
  if (!city || !service) notFound();

  const localPros = matchProsForLead(service.slug, city.region);

  return (
    <div>
      <section className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <span>/</span>
            <Link href="/gta" className="hover:text-white">
              GTA
            </Link>
            <span>/</span>
            <Link href={`/gta/${city.slug}`} className="hover:text-white">
              {city.name}
            </Link>
            <span>/</span>
            <span className="font-semibold text-emerald-400">{service.shortName}</span>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <MapPin className="h-3.5 w-3.5" />
                {city.name}, {city.region} · {city.postalDisplay}
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                {service.name} in <span className="text-emerald-400">{city.name}</span>
              </h1>

              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                {service.description} Matched locally across {city.neighbourhoods.slice(0, 4).join(", ")}
                , and surrounding {city.name} postal codes.
              </p>

              <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-emerald-400" />
                  {service.licenseRequired}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-400" />
                  ~{city.avgResponseMinutes} min {city.name} response
                </span>
              </div>
            </div>

            <div className="text-slate-900 lg:col-span-6">
              <PostalQuickLookup
                defaultService={service.slug}
                defaultCitySlug={city.slug}
                defaultPostal={city.samplePostal}
                compact
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-extrabold text-slate-900">
                {city.name} {service.shortName} Scope & Cost Guide
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Typical {city.name} project range:{" "}
                <strong className="font-mono text-slate-900">{service.priceRangeCad}</strong>
              </p>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {service.subTasks.map((task) => (
                  <div
                    key={task}
                    className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{task}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-extrabold text-slate-900">{city.localInsightTitle}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{city.localInsightBody}</p>
              {service.rebateNote && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
                  <strong>Rebate / Permit Tip:</strong> {service.rebateNote}
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-extrabold text-slate-900">
                Featured vetted heroes serving {city.name}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Requests are matched with up to 3 local trades like these:
              </p>
              <div className="mt-4 space-y-3">
                {localPros.map((pro) => (
                  <div
                    key={pro.id}
                    className="rounded-xl border border-slate-100 bg-[#fafaf8] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">{pro.businessName}</span>
                      <span className="text-xs font-bold text-amber-600">★ {pro.rating}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {pro.city} · {pro.credentialBadge}
                    </p>
                  </div>
                ))}
              </div>

              <Link
                href={`/quote?city=${city.slug}&service=${service.slug}&postal=${encodeURIComponent(
                  city.samplePostal
                )}`}
                className="mt-5 block rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-bold text-white hover:bg-emerald-700"
              >
                Get 3 {city.name} {service.shortName} Quotes
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
