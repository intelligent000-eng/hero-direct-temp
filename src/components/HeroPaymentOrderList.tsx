"use client";

import { useState } from "react";
import type { PaymentOrderDto } from "@/lib/db";

function formatPaymentMethod(method: string): string {
  switch (method) {
    case "credit_card":
      return "Credit Card";
    case "debit_card":
      return "Debit Card";
    case "interac":
      return "Interac e-Transfer";
    case "payoneer":
      return "Payoneer";
    default:
      return method;
  }
}

function statusPillClasses(status: PaymentOrderDto["status"]): string {
  switch (status) {
    case "paid":
      return "bg-emerald-100 text-emerald-800";
    case "partially_refunded":
      return "bg-amber-100 text-amber-900";
    case "refund_requested":
      return "bg-orange-100 text-orange-800";
    case "refunded":
      return "bg-slate-200 text-slate-700";
    case "rejected":
    case "disputed":
      return "bg-red-100 text-red-700";
    case "cancelled":
      return "bg-slate-200 text-slate-600";
    default:
      return "bg-amber-100 text-amber-800";
  }
}

interface HeroPaymentOrderListProps {
  orders: PaymentOrderDto[];
  onOrdersUpdated: () => Promise<void> | void;
  compact?: boolean;
}

/**
 * Shared Hero billing order list with Full & Partial Refund request controls.
 */
export function HeroPaymentOrderList({
  orders,
  onOrdersUpdated,
  compact = false,
}: HeroPaymentOrderListProps) {
  const [targetId, setTargetId] = useState<string | null>(null);
  const [refundMode, setRefundMode] = useState<"full" | "partial">("partial");
  const [creditsInput, setCreditsInput] = useState("1");
  const [amountCadInput, setAmountCadInput] = useState("25.00");
  const [reasonInput, setReasonInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState("");
  const [error, setError] = useState("");

  function openRefundForm(order: PaymentOrderDto) {
    const remainingCents = Math.max(
      0,
      order.amountCadCents - order.refundedAmountCadCents
    );
    const remainingCredits = Math.max(0, order.credits - order.refundedCredits);
    const initialMode = remainingCredits > 1 ? "partial" : "full";
    const defaultCredits = initialMode === "partial" ? 1 : remainingCredits;
    const defaultCents =
      initialMode === "partial" && order.credits > 0
        ? Math.min(
            remainingCents,
            Math.max(100, Math.round(order.amountCadCents / order.credits))
          )
        : remainingCents;

    setTargetId(order.id);
    setRefundMode(initialMode);
    setCreditsInput(String(defaultCredits));
    setAmountCadInput((defaultCents / 100).toFixed(2));
    setReasonInput("");
    setError("");
    setBanner("");
  }

  function handleCreditsChange(order: PaymentOrderDto, nextVal: string) {
    setCreditsInput(nextVal);
    const remainingCents = Math.max(
      0,
      order.amountCadCents - order.refundedAmountCadCents
    );
    const remainingCredits = Math.max(0, order.credits - order.refundedCredits);
    const parsed = Number.parseInt(nextVal, 10);
    if (!Number.isFinite(parsed) || order.credits <= 0) return;
    const clamped = Math.min(remainingCredits, Math.max(0, parsed));
    const proportionalCents =
      clamped >= remainingCredits
        ? remainingCents
        : Math.min(
            remainingCents,
            Math.max(100, Math.round((clamped / order.credits) * order.amountCadCents))
          );
    setAmountCadInput((proportionalCents / 100).toFixed(2));
  }

  async function handleSubmit(order: PaymentOrderDto) {
    const remainingCents = Math.max(
      0,
      order.amountCadCents - order.refundedAmountCadCents
    );
    const remainingCredits = Math.max(0, order.credits - order.refundedCredits);

    let amountCadCents = remainingCents;
    let creditsToReturn = remainingCredits;

    if (refundMode === "partial") {
      const dollars = Number.parseFloat(amountCadInput);
      if (!Number.isFinite(dollars) || dollars < 1) {
        setError("Enter a partial refund amount of at least $1.00 CAD.");
        return;
      }
      amountCadCents = Math.round(dollars * 100);
      if (amountCadCents > remainingCents) {
        setError(
          `Refund cannot exceed the remaining $${(remainingCents / 100).toFixed(
            2
          )} CAD on this order.`
        );
        return;
      }
      const parsedCredits = Number.parseInt(creditsInput, 10);
      creditsToReturn = Number.isFinite(parsedCredits)
        ? Math.min(remainingCredits, Math.max(0, parsedCredits))
        : 0;
    }

    setSubmitting(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch(
        `/api/payments/${encodeURIComponent(order.id)}/refund`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amountCadCents,
            creditsToReturn,
            reason:
              reasonInput.trim() ||
              (refundMode === "partial"
                ? `Partial refund requested ($${(amountCadCents / 100).toFixed(
                    2
                  )} CAD · ${creditsToReturn} credit(s))`
                : "Full refund requested in Hero Portal"),
          }),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Unable to submit refund request.");
        return;
      }
      setTargetId(null);
      setBanner(
        `Submitted ${
          refundMode === "partial" ? "partial" : "full"
        } refund request for $${(amountCadCents / 100).toFixed(2)} CAD (${
          order.referenceCode
        }).`
      );
      await onOrdersUpdated();
    } catch {
      setError("Network error while submitting refund request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-2.5">
      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {banner}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {orders.map((order) => {
        const remainingCents = Math.max(
          0,
          order.amountCadCents - order.refundedAmountCadCents
        );
        const remainingCredits = Math.max(
          0,
          order.credits - order.refundedCredits
        );
        const canRequestRefund =
          (order.status === "paid" || order.status === "partially_refunded") &&
          remainingCents > 0;

        return (
          <div
            key={order.id}
            className={`rounded-2xl border border-slate-200 bg-slate-50/70 ${
              compact ? "px-3.5 py-2.5" : "px-4 py-3"
            } text-xs`}
          >
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <span className="font-mono font-bold text-slate-900">
                  {order.referenceCode}
                </span>
                <span className="ml-2 font-semibold text-slate-700">
                  {order.packName} ({order.credits} credits)
                </span>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {formatPaymentMethod(order.paymentMethod)} · Created{" "}
                  {order.createdAt}
                  {order.payerReference ? ` · Ref: ${order.payerReference}` : ""}
                  {order.stripeRefundId
                    ? ` · Stripe Refund: ${order.stripeRefundId}`
                    : ""}
                </div>
                {order.refundedAmountCadCents > 0 && (
                  <div className="mt-0.5 font-mono text-[11px] font-semibold text-amber-800">
                    Refunded: ${(order.refundedAmountCadCents / 100).toFixed(2)} of $
                    {(order.amountCadCents / 100).toFixed(2)} CAD ({order.refundedCredits}{" "}
                    credit(s) deducted)
                  </div>
                )}
                {(order.disputeId || order.disputeStatus) && (
                  <div className="mt-0.5 font-mono text-[11px] font-semibold text-red-700">
                    Dispute {order.disputeId ? `(${order.disputeId}) ` : ""}
                    status: {order.disputeStatus || "open"}
                    {order.disputeCreditsHeld
                      ? ` · ${order.disputeCreditsHeld} credit(s) held`
                      : ""}
                  </div>
                )}
                {order.status === "refund_requested" &&
                  order.requestedRefundCadCents > 0 && (
                    <div className="mt-0.5 font-mono text-[11px] font-semibold text-orange-800">
                      Requested: ${(order.requestedRefundCadCents / 100).toFixed(2)}{" "}
                      CAD ({order.requestedRefundCredits} credit(s))
                      {order.refundReason ? ` · ${order.refundReason}` : ""}
                    </div>
                  )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-sm font-extrabold text-slate-900">
                  ${(order.amountCadCents / 100).toFixed(2)} CAD
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${statusPillClasses(
                    order.status
                  )}`}
                >
                  {order.status.replace("_", " ")}
                </span>
                {canRequestRefund && targetId !== order.id && (
                  <button
                    type="button"
                    onClick={() => openRefundForm(order)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    Refund / Partial Refund
                  </button>
                )}
              </div>
            </div>

            {targetId === order.id && (
              <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setRefundMode("partial");
                        setError("");
                      }}
                      className={`rounded-md px-2.5 py-1 ${
                        refundMode === "partial"
                          ? "bg-slate-900 text-white"
                          : "text-slate-600"
                      }`}
                    >
                      Partial Refund
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRefundMode("full");
                        setCreditsInput(String(remainingCredits));
                        setAmountCadInput((remainingCents / 100).toFixed(2));
                        setError("");
                      }}
                      className={`rounded-md px-2.5 py-1 ${
                        refundMode === "full"
                          ? "bg-slate-900 text-white"
                          : "text-slate-600"
                      }`}
                    >
                      Full Remaining (${(remainingCents / 100).toFixed(2)})
                    </button>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    Remaining: ${(remainingCents / 100).toFixed(2)} CAD ·{" "}
                    {remainingCredits} credits
                  </span>
                </div>

                {refundMode === "partial" && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Credits to Return (0–{remainingCredits})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={remainingCredits}
                        step={1}
                        value={creditsInput}
                        onChange={(e) => handleCreditsChange(order, e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Refund Amount ($ CAD, max {(remainingCents / 100).toFixed(2)})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={remainingCents / 100}
                        step="0.01"
                        value={amountCadInput}
                        onChange={(e) => setAmountCadInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    placeholder="Reason for refund (optional)"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSubmit(order)}
                      className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {submitting
                        ? "Submitting..."
                        : refundMode === "partial"
                        ? `Request $${amountCadInput || "0.00"} Refund`
                        : `Request Full $${(remainingCents / 100).toFixed(2)} Refund`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetId(null)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
