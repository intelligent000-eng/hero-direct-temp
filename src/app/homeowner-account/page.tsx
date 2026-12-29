import type { Metadata } from "next";
import { HomeownerAccountClient } from "@/components/HomeownerAccountClient";

export const metadata: Metadata = {
  title: "Homeowner Account & My Quotes | Hero.direct",
  description:
    "Sign in or create your Hero.direct Homeowner Account to track quote requests and see matched GTA Heroes.",
};

export default function HomeownerAccountPage() {
  return (
    <div className="min-h-[calc(100vh-140px)] bg-slate-50/70">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <HomeownerAccountClient />
      </div>
    </div>
  );
}
