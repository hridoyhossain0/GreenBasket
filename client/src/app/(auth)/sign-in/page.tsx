"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import AuthShell, { GoogleIcon } from "@/components/auth/auth-shell";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole, safeReturnTo } from "@/lib/auth-helpers";
import { toast } from "@/lib/toast";

const INPUT_CLASS =
  "h-14 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-12 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnTo(
    searchParams.get("returnTo") || searchParams.get("callbackURL"),
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const signUpHref = returnTo
    ? `/sign-up?returnTo=${encodeURIComponent(returnTo)}`
    : "/sign-up";
  const forgotHref = returnTo
    ? `/forgot-password?returnTo=${encodeURIComponent(returnTo)}`
    : "/forgot-password";

  async function handleSignIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      const message = "Please enter your email and password.";
      setError(message);
      toast(message, "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      const message = "Please enter a valid email address.";
      setError(message);
      toast(message, "error");
      return;
    }

    setLoading(true);
    try {
      const { error: authError } = await authClient.signIn.email({
        email: trimmedEmail,
        password,
        rememberMe,
      });

      if (authError) {
        const message = authError.message || "Invalid email or password.";
        setError(message);
        toast(message, "error");
        return;
      }

      const { data: session } = await authClient.getSession();
      const role = (session?.user as { role?: string } | undefined)?.role;
      const target = returnTo || dashboardForRole(role);

      toast("Welcome back to GreenBasket!", "success");
      router.replace(target);
      router.refresh();
    } catch {
      const message = "Something went wrong. Please try again.";
      setError(message);
      toast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError("");
    setGoogleLoading(true);
    try {
      // Use the shared dashboard resolver; it routes by real role after the session is established.
      const callbackURL = returnTo || "/dashboard";
      const { error: socialError } = await authClient.signIn.social({
        provider: "google",
        callbackURL,
      });
      if (socialError) {
        const message = socialError.message || "Google sign-in is unavailable right now.";
        setError(message);
        toast(message, "error");
        setGoogleLoading(false);
      }
    } catch {
      const message = "Google sign-in is unavailable right now.";
      setError(message);
      toast(message, "error");
      setGoogleLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your account and continue your journey towards healthier living."
    >
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-5 flex items-start gap-3 overflow-hidden rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            role="alert"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSignIn} className="space-y-5" noValidate>
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#274635]">
            Email address
          </label>
          <div className="group relative">
            <Mail
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-[#285D3C]"
            />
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

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-semibold text-[#274635]">
              Password
            </label>
            <Link
              href={forgotHref}
              className="text-xs font-semibold text-[#3D774A] transition-colors hover:text-[#173E2C]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="group relative">
            <LockKeyhole
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-[#285D3C]"
            />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className={INPUT_CLASS}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-[#285D3C]"
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="h-4 w-4 cursor-pointer accent-[#285D3C]"
            />
            Remember me
          </label>
          <span className="flex items-center gap-1.5 text-xs text-gray-400">
            <ShieldCheck size={14} /> Secure login
          </span>
        </div>

        <button
          disabled={loading || googleLoading}
          type="submit"
          className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#214F34] text-sm font-semibold text-white shadow-lg shadow-[#214F34]/15 transition-all hover:bg-[#173E2C] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Signing you in...
            </>
          ) : (
            <>
              Sign in to GreenBasket <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        or continue with
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      <div className="mb-4 rounded-xl border border-[#DCE8D8] bg-[#F7FAF4] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#55705E]">Demo credentials</p>
        <div className="mt-3 space-y-2 text-sm text-[#294436]">
          <button
            type="button"
            onClick={() => {
              setEmail("hridoyhossain00r@gmail.com");
              setPassword("AAss1234");
              setError("");
            }}
            className="w-full rounded-lg border border-[#E3EADF] bg-white px-3 py-2 text-left transition hover:bg-[#F3F8F1]"
          >
            <span className="font-semibold">Admin:</span> hridoyhossain00r@gmail.com / AAss1234
          </button>
          <button
            type="button"
            onClick={() => {
              setEmail("hridoyhossain000r@gmail.com");
              setPassword("AAss1234");
              setError("");
            }}
            className="w-full rounded-lg border border-[#E3EADF] bg-white px-3 py-2 text-left transition hover:bg-[#F3F8F1]"
          >
            <span className="font-semibold">Store Manager:</span> hridoyhossain000r@gmail.com / AAss1234
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleGoogleSignIn()}
        disabled={loading || googleLoading}
        className="flex h-13 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-semibold text-[#274635] transition hover:bg-[#F6F9F3] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {googleLoading ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-[#214F34]" />
        ) : (
          <GoogleIcon />
        )}
        Sign in with Google
      </button>

      <div className="mt-8 text-center">
        <p className="text-sm text-gray-500">
          Don&apos;t have an account?{" "}
          <Link
            href={signUpHref}
            className="font-bold text-[#285D3C] transition-colors hover:text-[#173E2C]"
          >
            Create account
          </Link>
        </p>
      </div>

      <div className="mt-8 border-t border-gray-100 pt-5">
        <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
          <CheckCircle2 size={15} className="text-[#5D9965]" />
          Your data is protected with secure authentication.
        </div>
      </div>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#F8F9F4]" />}>
      <SignInContent />
    </Suspense>
  );
}
