import type { Metadata } from "next";
import { ProAccountClient } from "@/components/ProAccountClient";

export const metadata: Metadata = {
  title: "Hero Account | Hero.direct",
  description:
    "View your verified Hero.direct contractor profile, dispatch contact details, Lead Credits balance, claimed leads, and billing history.",
};

export default function HeroAccountPage() {
  return (
    <div className="min-h-[calc(100vh-140px)] bg-slate-50/70">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <ProAccountClient />
      </div>
    </div>
  );
}
