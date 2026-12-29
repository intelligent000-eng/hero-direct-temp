import { Suspense } from "react";
import type { Metadata } from "next";
import { QuoteFunnel } from "@/components/QuoteFunnel";

export const metadata: Metadata = {
  title: "Request Free GTA Quotes | Hero.direct",
  description:
    "Complete a 60-second project brief to match with up to 3 vetted, WSIB-insured home service contractors in the Greater Toronto Area.",
};

export default function QuotePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto mb-8 max-w-3xl text-center">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          Direct GTA Quote Matching · Max 3 Heroes
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Get matched with vetted local heroes in your postal code
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Answer 4 quick steps. We verify your GTA municipality and route your project directly to
          up to 3 licensed local specialists.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading GTA quote builder…
          </div>
        }
      >
        <QuoteFunnel />
      </Suspense>
    </div>
  );
}
