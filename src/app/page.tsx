import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { GTA_CITIES } from "@/data/gta";
import { GTA_SERVICES } from "@/data/services";
import { PostalQuickLookup } from "@/components/PostalQuickLookup";
import { ServiceIcon } from "@/components/ServiceIcon";

const ROUTING_STEPS = [
  {
    step: "01",
    title: "Verify your GTA postal code & scope",
    description:
      "Tell us the trade, urgency, and property type in under 60 seconds. We validate your M- or L-series GTA postal code automatically.",
  },
  {
    step: "02",
    title: "Matched by license & local service zone",
    description:
      "Hero.direct checks trade credentials (TSSA, ESA, 306A, WSIB) and selects only contractors actively serving your municipality.",
  },
  {
    step: "03",
    title: "Capped at 3 heroes — never 15 brokers",
    description:
      "Your details are never resold on mass directories. Up to 3 vetted local heroes receive your brief and respond by your preferred method.",
  },
];

const GTA_TRUST_METRICS = [
  { label: "Vetted GTA Trade Heroes", value: "730+" },
  { label: "Max Heroes Per Lead", value: "3 Cap" },
  { label: "Avg Urgent Callback", value: "16 mins" },
  { label: "Municipalities Covered", value: "9 Hubs" },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-900 text-white">
        {/* Subtle architectural grid background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.35) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                <MapPin className="h-3.5 w-3.5" />
                Built for Greater Toronto Area Homeowners · Toronto, Peel, York, Halton & Durham
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
                Direct home-service quotes across the{" "}
                <span className="text-emerald-400">GTA</span>—without the lead-broker spam.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Enter your postal code and project once. Hero.direct matches you with up to{" "}
                <strong className="text-white">3 licensed, WSIB-insured GTA heroes</strong> who
                actually work in your neighbourhood—and locks your lead from further resale.
              </p>

              {/* Quick Lookup Widget */}
              <div className="pt-2 text-slate-900">
                <PostalQuickLookup />
              </div>

              {/* Trust Strip */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-medium text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-emerald-400" />
                  TSSA, ESA & 306A License Checks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-emerald-400" />
                  Strict 3-Hero Lead Cap
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-400" />
                  100% Free for Homeowners
                </span>
              </div>
            </div>

            {/* Right Visual Routing Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-700/80 bg-slate-800/70 p-6 shadow-2xl backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-slate-700 pb-4">
                  <div>
                    <span className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                      Live Matching Standard
                    </span>
                    <h2 className="text-lg font-bold text-white">
                      How your GTA request is routed
                    </h2>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-300">
                    3/3 Max
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl border border-slate-700 bg-slate-900/90 p-4">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono">POSTAL ZONE: M4K 2R8</span>
                      <span className="text-emerald-400 font-semibold">Toronto · Riverdale</span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-white">
                      HVAC · Cold-Climate Heat Pump Quote
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Semi-Detached · Preferred contact: SMS · CAD Quote
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      {
                        name: "NorthYork Climate & Heat",
                        badge: "TSSA #00048219",
                        eta: "Responds in ~12m",
                        rating: "4.9 (218)",
                      },
                      {
                        name: "Lakeshore Mechanical Group",
                        badge: "HRAI · WSIB Clear",
                        eta: "Responds in ~18m",
                        rating: "4.8 (164)",
                      },
                      {
                        name: "EastEnd Comfort Systems",
                        badge: "TSSA · $5M CGL",
                        eta: "Responds in ~22m",
                        rating: "4.9 (131)",
                      },
                    ].map((pro) => (
                      <div
                        key={pro.name}
                        className="flex items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/60 px-3.5 py-2.5"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            {pro.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {pro.badge} · {pro.eta}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300" />
                          {pro.rating}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-emerald-950/70 px-3.5 py-2.5 text-xs text-emerald-200 border border-emerald-800/60">
                    <span>Lead locked after 3 verified matches</span>
                    <Link
                      href="/heroes#routing-demo"
                      className="font-bold text-emerald-300 underline-offset-2 hover:underline"
                    >
                      View Hero Inbox →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Metrics Bar */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-slate-800 pt-8 sm:grid-cols-4">
            {GTA_TRUST_METRICS.map((item) => (
              <div key={item.label}>
                <div className="text-2xl font-extrabold text-white sm:text-3xl">{item.value}</div>
                <div className="mt-0.5 text-xs font-medium text-slate-400">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* GTA Services Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold tracking-wider text-emerald-700 uppercase">
              {GTA_SERVICES.length} Verified GTA Home & Property Trades
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
              Browse verified trade services
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Every service page includes transparent CAD pricing ranges, Ontario licensing
              requirements, and direct pre-filled quote matching.
            </p>
          </div>
          <Link
            href="/quote"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800"
          >
            Start any quote request
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GTA_SERVICES.map((service) => (
            <div
              key={service.slug}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                    <ServiceIcon slug={service.slug} className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    {service.category.split(" & ")[0]}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold text-slate-900">{service.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{service.tagline}</p>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Typical GTA range</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {service.priceRangeCad}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/quote?service=${service.slug}`}
                    className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    Get Quotes
                  </Link>
                  <Link
                    href={`/services/${service.slug}`}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How Routing Works */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Anti-Spam Lead Routing
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
              Built to fix how GTA homeowners find contractors
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Traditional lead directories sell your phone number to a dozen bidders. Hero.direct
              matches your postal code with up to 3 qualified local trades—then stops.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {ROUTING_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-[#fafaf8] p-6"
              >
                <span className="font-mono text-sm font-bold text-emerald-700">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* GTA City SEO Landing Hub */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold tracking-wider text-emerald-700 uppercase">
              Hyper-Local GTA Coverage
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
              Explore local landing pages by GTA municipality
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Each GTA city page features local neighbourhoods, postal FSA coverage, municipal
              subsidy & permit notes, and pre-matched local contractors.
            </p>
          </div>
          <Link
            href="/gta"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800"
          >
            View all 9 GTA hubs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GTA_CITIES.map((city) => (
            <Link
              key={city.slug}
              href={`/gta/${city.slug}`}
              className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
                    {city.region}
                  </span>
                  <h3 className="mt-0.5 text-xl font-bold text-slate-900 group-hover:text-emerald-700">
                    {city.name}
                  </h3>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                  {city.postalDisplay}
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-600">{city.tagline}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {city.neighbourhoods.slice(0, 3).map((hood) => (
                  <span
                    key={hood}
                    className="rounded-md bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 border border-slate-100"
                  >
                    {hood}
                  </span>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                  {city.activeProsCount} active heroes · ~{city.avgResponseMinutes}m response
                </span>
                <span className="font-bold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                  Explore →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom Hero CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-slate-900 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-400 uppercase">
              <ShieldCheck className="h-4 w-4" />
              For Licensed GTA Contractors
            </div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Want verified GTA homeowner leads capped at 3 heroes?
            </h2>
            <p className="text-sm text-slate-300">
              Pick your exact postal FSAs (e.g., M4K, L5B, L3R), verify your Ontario license and
              WSIB certificate, and preview live incoming GTA homeowner leads.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/heroes"
              className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              Open Hero Portal & Lead Inbox
            </Link>
            <Link
              href="/quote"
              className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Start Free Quote Request
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
