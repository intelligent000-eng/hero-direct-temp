"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, MapPin, Search, ShieldCheck } from "lucide-react";
import { GTA_SERVICES } from "@/data/services";
import { formatPostal, lookupGtaPostal } from "@/lib/postal";

interface PostalQuickLookupProps {
  defaultService?: string;
  defaultPostal?: string;
  defaultCitySlug?: string;
  compact?: boolean;
}

const QUICK_SAMPLES = [
  { label: "Toronto", postal: "M5V 2T6" },
  { label: "Mississauga", postal: "L5B 1M2" },
  { label: "Markham", postal: "L3R 9W3" },
  { label: "Brampton", postal: "L6R 0X1" },
];

export function PostalQuickLookup({
  defaultService = "hvac",
  defaultPostal = "",
  defaultCitySlug,
  compact = false,
}: PostalQuickLookupProps) {
  const router = useRouter();
  const [serviceSlug, setServiceSlug] = useState(defaultService);
  const [postalInput, setPostalInput] = useState(defaultPostal);

  const lookup = lookupGtaPostal(postalInput);
  const resolvedCitySlug = lookup.city?.slug ?? defaultCitySlug ?? "";

  function handlePostalChange(value: string) {
    setPostalInput(formatPostal(value));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("service", serviceSlug);
    if (lookup.normalized) {
      params.set("postal", lookup.formatted);
    }
    if (resolvedCitySlug) {
      params.set("city", resolvedCitySlug);
    }
    router.push(`/quote?${params.toString()}`);
  }

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 ${
        compact ? "p-4 sm:p-5" : "p-5 sm:p-6"
      }`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-12">
          {/* Service select */}
          <div className="sm:col-span-5">
            <label
              htmlFor="hero-service"
              className="mb-1.5 block text-xs font-bold tracking-wide text-slate-600 uppercase"
            >
              What do you need done?
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                id="hero-service"
                value={serviceSlug}
                onChange={(e) => setServiceSlug(e.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-8 text-sm font-semibold text-slate-900 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                {GTA_SERVICES.map((service) => (
                  <option key={service.slug} value={service.slug}>
                    {service.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Postal input */}
          <div className="sm:col-span-4">
            <label
              htmlFor="hero-postal"
              className="mb-1.5 block text-xs font-bold tracking-wide text-slate-600 uppercase"
            >
              GTA Postal Code
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="hero-postal"
                type="text"
                value={postalInput}
                onChange={(e) => handlePostalChange(e.target.value)}
                placeholder="e.g. M5V 2T6"
                maxLength={7}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 font-mono text-sm font-semibold tracking-wider text-slate-900 uppercase transition-colors placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* CTA */}
          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-[0.99]"
            >
              Get Quotes
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Postal Detection Bar */}
        <div className="flex flex-col justify-between gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs">
            {lookup.isGtaMatch && lookup.city ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                {lookup.message}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-slate-400" />
                {lookup.message}
              </span>
            )}
          </div>

          {!compact && (
            <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
              <span className="text-[11px] font-medium text-slate-400">Try:</span>
              {QUICK_SAMPLES.map((sample) => (
                <button
                  key={sample.postal}
                  type="button"
                  onClick={() => setPostalInput(sample.postal)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  {sample.postal}
                </button>
              ))}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
