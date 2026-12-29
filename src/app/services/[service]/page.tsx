import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, CheckCircle2, Clock, MapPin } from "lucide-react";
import { GTA_CITIES } from "@/data/gta";
import { GTA_SERVICES, getServiceBySlug } from "@/data/services";
import { PostalQuickLookup } from "@/components/PostalQuickLookup";
import { ServiceIcon } from "@/components/ServiceIcon";

interface ServicePageProps {
  params: Promise<{ service: string }>;
}

export async function generateStaticParams() {
  return GTA_SERVICES.map((service) => ({ service: service.slug }));
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { service: slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) return { title: "Service Not Found | Hero.direct" };

  return {
    title: `${service.name} Across the GTA | Hero.direct`,
    description: `${service.description} Typical GTA range: ${service.priceRangeCad}.`,
  };
}

export default async function ServiceDetailPage({ params }: ServicePageProps) {
  const { service: slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) notFound();

  return (
    <div>
      {/* Header */}
      <section className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-5 flex items-center gap-2 text-xs text-slate-400">
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="text-emerald-400 font-semibold">{service.name}</span>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <ServiceIcon slug={service.slug} className="h-3.5 w-3.5" />
                {service.category} · Greater Toronto Area
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                {service.name} in the GTA
              </h1>

              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                {service.description}
              </p>

              <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-emerald-400" />
                  {service.licenseRequired}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-400" />
                  {service.responseSla}
                </span>
              </div>
            </div>

            <div className="text-slate-900 lg:col-span-6">
              <PostalQuickLookup defaultService={service.slug} compact />
            </div>
          </div>
        </div>
      </section>

      {/* Main Details */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-extrabold text-slate-900">
                Common {service.shortName} projects we match
              </h2>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {service.subTasks.map((task) => (
                  <Link
                    key={task}
                    href={`/quote?service=${service.slug}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-sm font-medium text-slate-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                  >
                    <span>{task}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-extrabold text-slate-900">
                Hero.direct Verification Checklist
              </h2>
              <ul className="mt-4 space-y-3">
                {service.checklist.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              {service.rebateNote && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
                  <strong>GTA Rebate & Subsidy Note:</strong> {service.rebateNote}
                </div>
              )}
            </div>

            {service.faqs.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-xl font-extrabold text-slate-900">
                  Frequently asked questions
                </h2>
                <div className="mt-4 space-y-4">
                  {service.faqs.map((faq) => (
                    <div key={faq.question} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                      <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* City Links Sidebar */}
          <aside className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-extrabold text-slate-900">
                {service.shortName} guides by GTA city
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Pick your municipality for local postal zones, municipal notes, and pricing.
              </p>

              <div className="mt-4 space-y-2">
                {GTA_CITIES.map((city) => (
                  <Link
                    key={city.slug}
                    href={`/gta/${city.slug}/${service.slug}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-900">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                      {service.shortName} in {city.name}
                    </span>
                    <span className="font-mono text-xs text-slate-500">{city.postalDisplay}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-6 text-white">
              <span className="text-xs font-bold text-emerald-400 uppercase">
                Typical GTA Benchmark
              </span>
              <div className="mt-1 font-mono text-2xl font-extrabold">{service.priceRangeCad}</div>
              <p className="mt-2 text-xs text-slate-300">
                Actual quotes vary by home age, access, permit requirements, and equipment efficiency.
              </p>
              <Link
                href={`/quote?service=${service.slug}`}
                className="mt-5 block rounded-xl bg-emerald-500 px-4 py-3 text-center text-sm font-bold text-slate-950 hover:bg-emerald-400"
              >
                Request Up to 3 Free Quotes
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
