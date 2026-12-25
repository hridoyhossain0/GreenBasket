"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
} from "lucide-react";

import AuthShell from "@/components/auth/auth-shell";
import { authClient } from "@/lib/auth-client";
import { toast } from "@/lib/toast";

const INPUT_CLASS =
  "h-14 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-12 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10";

function validatePassword(value: string): string {
  if (value.length < 6) return "Password must be at least 6 characters long.";
  if (!/[A-Z]/.test(value)) return "Password must include at least one uppercase letter.";
  if (!/[a-z]/.test(value)) return "Password must include at least one lowercase letter.";
  return "";
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const passwordError = useMemo(() => validatePassword(password), [password]);
  const checks = [
    { label: "At least 6 characters", ok: password.length >= 6 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(password) },
    { label: "One lowercase letter", ok: /[a-z]/.test(password) },
  ];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!token) {
      const message = "This reset link is missing its token. Please request a new one.";
      setError(message);
      toast(message, "error");
      return;
    }
    if (passwordError) {
      setError(passwordError);
      toast(passwordError, "error");
      return;
    }
    if (password !== confirmPassword) {
      const message = "Passwords do not match.";
      setError(message);
      toast(message, "error");
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (resetError) {
        const message =
          resetError.message || "This reset link is invalid or has expired. Please request a new one.";
        setError(message);
        toast(message, "error");
        return;
      }
      setDone(true);
      toast("Password updated. You can now sign in.", "success");
      router.replace("/sign-in");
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
      title="Choose a new password"
      subtitle="Create a strong password to regain access to your GreenBasket account."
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

      {!token && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          This reset link does not include a token.{" "}
          <Link href="/forgot-password" className="font-bold underline">
            Request a new reset link
          </Link>
          .
        </div>
      )}

      {done ? (
        <div className="rounded-2xl border border-[#d8e8d2] bg-[#f3f9ef] p-5 text-sm text-[#2f5238]">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 size={18} className="text-[#3d774a]" /> Password updated
          </div>
          <p className="mt-2 text-[#58715a]">You can now sign in with your new password.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label
              htmlFor="new-password"
              className="mb-2 block text-sm font-semibold text-[#274635]"
            >
              New password
            </label>
            <div className="relative">
              <LockKeyhole
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                id="new-password"
                name="newPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#285D3C]"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {password && (
              <ul className="mt-2 grid gap-1">
                {checks.map((check) => (
                  <li
                    key={check.label}
                    className={`flex items-center gap-1.5 text-[11px] font-medium ${
                      check.ok ? "text-[#3D774A]" : "text-[#a06a4a]"
                    }`}
                  >
                    {check.ok ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                    {check.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className="mb-2 block text-sm font-semibold text-[#274635]"
            >
              Confirm new password
            </label>
            <div className="relative">
              <LockKeyhole
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                id="confirm-new-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your new password"
                className={INPUT_CLASS}
              />
            </div>
            {confirmPassword && confirmPassword !== password && (
              <p className="mt-1.5 text-xs font-medium text-red-600">Passwords do not match.</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !token}
            className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#214F34] text-sm font-semibold text-white shadow-lg shadow-[#214F34]/15 transition-all hover:bg-[#173E2C] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Updating password...
              </>
            ) : (
              <>
                Reset password <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      )}

      <div className="mt-7 text-center">
        <Link
          href="/sign-in"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#285D3C] hover:text-[#173E2C]"
        >
          <ArrowLeft size={16} /> Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#F8F9F4]" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
