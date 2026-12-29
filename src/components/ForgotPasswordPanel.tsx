"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";

interface ForgotPasswordPanelProps {
  role: "homeowner" | "contractor";
  initialEmail?: string;
  onBackToLogin: () => void;
  onResetSuccess?: (email: string) => void;
}

/**
 * Shared 2-step email OTP password reset panel for Homeowner and Hero sign-in forms.
 */
export function ForgotPasswordPanel({
  role,
  initialEmail = "",
  onBackToLogin,
  onResetSuccess,
}: ForgotPasswordPanelProps) {
  const [email, setEmail] = useState(initialEmail);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const endpoint =
    role === "homeowner"
      ? "/api/auth/homeowner/reset-password"
      : "/api/auth/contractor/reset-password";

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Enter your account email address first.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_code", email: cleanEmail }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Unable to send reset code.");
        return;
      }
      setCodeSent(true);
      setNotice(
        `Sent a 6-digit password reset code from info@hero-direct.ca to ${cleanEmail}.`
      );
    } catch {
      setError("Network error while sending reset code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit numeric code from your email.");
      return;
    }
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm_reset",
          email: cleanEmail,
          code: code.trim(),
          newPassword,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(json.error ?? "Unable to reset password.");
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setCode("");
      onResetSuccess?.(cleanEmail);
      onBackToLogin();
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase">
          <KeyRound className="h-3.5 w-3.5" />
          Reset {role === "homeowner" ? "Homeowner" : "Hero"} Password
        </div>
        <button
          type="button"
          onClick={onBackToLogin}
          className="text-xs font-bold text-slate-600 hover:text-slate-900 hover:underline"
        >
          Back to Sign In
        </button>
      </div>

      {!codeSent ? (
        <form onSubmit={handleSendCode} className="mt-3 space-y-3">
          <p className="text-xs text-slate-600">
            Enter your {role === "homeowner" ? "account" : "dispatch"} email and
            we&apos;ll send a 6-digit password reset code.
          </p>
          <div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                role === "homeowner"
                  ? "you@example.ca"
                  : "dispatch@yourcompany.ca"
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? "Sending Code..." : "Send 6-Digit Reset Code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleConfirmReset} className="mt-3 space-y-3">
          {notice && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              {notice}
            </p>
          )}
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600 uppercase">
              6-Digit Reset Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter 6-digit code"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600 uppercase">
              New Password (min 8 chars)
            </label>
            <PasswordInput
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Create new password"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600 uppercase">
              Confirm New Password
            </label>
            <PasswordInput
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {busy ? "Updating..." : "Update Password"}
            </button>
            <button
              type="button"
              onClick={() => {
                setCodeSent(false);
                setError("");
                setNotice("");
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Resend
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
