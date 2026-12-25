"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Mail } from "lucide-react";

import AuthShell from "@/components/auth/auth-shell";
import { authClient } from "@/lib/auth-client";
import { safeReturnTo } from "@/lib/auth-helpers";
import { toast } from "@/lib/toast";

const INPUT_CLASS =
  "h-14 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-4 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const signInHref = returnTo
    ? `/sign-in?returnTo=${encodeURIComponent(returnTo)}`
    : "/sign-in";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      const message = "Please enter a valid email address.";
      setError(message);
      toast(message, "error");
      return;
    }

    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error: resetError } = await authClient.requestPasswordReset({
        email: trimmed,
        redirectTo,
      });
      if (resetError) {
        const message = resetError.message || "Unable to process your request. Please try again.";
        setError(message);
        toast(message, "error");
        return;
      }
      setSubmitted(true);
      toast("Password reset instructions have been sent.", "success");
    } catch {
      const message = "Something went wrong. Please try again.";
      setError(message);
      toast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter the email linked to your account and we will send you a secure reset link."
    >
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-5 flex items-start gap-3 overflow-hidden rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            role="alert"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {submitted ? (
        <div className="rounded-2xl border border-[#d8e8d2] bg-[#f3f9ef] p-5 text-sm text-[#2f5238]">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 size={18} className="text-[#3d774a]" /> Check your inbox
          </div>
          <p className="mt-2 leading-6 text-[#58715a]">
            If an account exists for <span className="font-semibold">{email.trim()}</span>, a
            password reset link is on its way. The link expires in 1 hour.
          </p>
          <p className="mt-2 text-xs leading-5 text-[#7b897d]">
            In local development, reset emails are delivered through Mailpit when SMTP is
            configured on the server.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#274635]">
              Email address
            </label>
            <div className="relative">
              <Mail size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#214F34] text-sm font-semibold text-white shadow-lg shadow-[#214F34]/15 transition-all hover:bg-[#173E2C] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Sending reset link...
              </>
            ) : (
              <>
                Send reset link <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      )}

      <div className="mt-7 text-center">
        <Link
          href={signInHref}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#285D3C] hover:text-[#173E2C]"
        >
          <ArrowLeft size={16} /> Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#F8F9F4]" />}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
