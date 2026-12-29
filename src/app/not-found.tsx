import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
        <MapPin className="h-3.5 w-3.5" />
        Hero.direct · GTA
      </span>
      <h1 className="mt-4 text-3xl font-extrabold text-slate-900 sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        The GTA service or city page you requested doesn&apos;t exist. Start a quote or browse our
        Greater Toronto Area service hubs below.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/quote"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
        >
          Request Free Quotes
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/gta"
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Browse GTA Areas
        </Link>
      </div>
    </div>
  );
}
