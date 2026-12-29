import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Verification & Lead Operations | Hero.direct",
  description:
    "Verify GTA contractor applications, manage lead caps, and audit Twilio SMS and Resend email notifications.",
};

export default function AdminPage() {
  return (
    <div>
      <section className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Operations Console
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Admin Verification & Lead Management
              </h1>
              <p className="max-w-2xl text-sm text-slate-300">
                Approve Ontario contractor applications into the live matching pool, manage 3-hero
                lead caps, and inspect every SMS & Email dispatch.
              </p>
            </div>
            <div className="flex gap-2.5">
              <Link
                href="/quote"
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Open /quote
              </Link>
              <Link
                href="/heroes"
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Open /heroes Inbox
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <AdminDashboardClient />
      </div>
    </div>
  );
}
