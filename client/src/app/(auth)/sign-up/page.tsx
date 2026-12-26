"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Store,
  UserRound,
  UsersRound,
} from "lucide-react";

import AuthShell, { GoogleIcon } from "@/components/auth/auth-shell";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole, safeReturnTo } from "@/lib/auth-helpers";
import { toast } from "@/lib/toast";

type SignupRole = "CUSTOMER" | "STORE_MANAGER";

const INPUT_CLASS =
  "h-14 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-4 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10";

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function validatePassword(value: string): string {
  if (value.length < 6) return "Password must be at least 6 characters long.";
  if (!/[A-Z]/.test(value)) return "Password must include at least one uppercase letter.";
  if (!/[a-z]/.test(value)) return "Password must include at least one lowercase letter.";
  return "";
}

function SignUpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnTo(
    searchParams.get("returnTo") || searchParams.get("callbackURL"),
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<SignupRole>("CUSTOMER");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const passwordError = useMemo(() => validatePassword(password), [password]);
  const confirmError =
    confirmPassword && confirmPassword !== password ? "Passwords do not match." : "";
  const emailError = email && !isEmail(email.trim()) ? "Enter a valid email address." : "";
  const photoError = photoUrl.trim() && !isHttpUrl(photoUrl.trim())
    ? "Photo URL must start with http:// or https://."
    : "";

  const passwordChecks = [
    { label: "At least 6 characters", ok: password.length >= 6 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(password) },
    { label: "One lowercase letter", ok: /[a-z]/.test(password) },
  ];

  const signInHref = returnTo
    ? `/sign-in?returnTo=${encodeURIComponent(returnTo)}`
    : "/sign-in";

  async function handleSignUp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhoto = photoUrl.trim();

    if (trimmedName.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!isEmail(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (trimmedPhoto && !isHttpUrl(trimmedPhoto)) {
      setError("Photo URL must start with http:// or https://.");
      return;
    }
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (role !== "CUSTOMER" && role !== "STORE_MANAGER") {
      setError("Please choose a valid account type.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: trimmedName,
        email: trimmedEmail,
        password,
        role,
        ...(trimmedPhoto ? { image: trimmedPhoto, photoUrl: trimmedPhoto } : {}),
      };

      const { error: authError } = await authClient.signUp.email(payload);

      if (authError) {
        const message = authError.message || "Unable to create your account. Please try again.";
        setError(message);
        toast(message, "error");
        return;
      }

      const { data: session } = await authClient.getSession();
      const createdRole = (session?.user as { role?: string } | undefined)?.role ?? role;
      const target = returnTo || dashboardForRole(createdRole);

      toast("Account created. Welcome to GreenBasket!", "success");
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

  async function handleGoogleSignUp() {
    setError("");
    setGoogleLoading(true);
    try {
      const { error: socialError } = await authClient.signIn.social({
        provider: "google",
        // Use the shared dashboard resolver; it routes by real role after the session is established.
        callbackURL: returnTo || "/dashboard",
      });
      if (socialError) {
        const message = socialError.message || "Google sign-up is unavailable right now.";
        setError(message);
        toast(message, "error");
        setGoogleLoading(false);
      }
    } catch {
      const message = "Google sign-up is unavailable right now.";
      setError(message);
      toast(message, "error");
      setGoogleLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join GreenBasket as a Customer or Store Manager and start shopping smarter."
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

      <form onSubmit={handleSignUp} className="space-y-4" noValidate>
        <div>
          <label htmlFor="name" className="mb-2 block text-sm font-semibold text-[#274635]">
            Full name
          </label>
          <div className="relative">
            <UserRound
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your full name"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#274635]">
            Email address
          </label>
          <div className="relative">
            <Mail
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              placeholder="you@example.com"
              className={INPUT_CLASS}
            />
          </div>
          {touched.email && emailError && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{emailError}</p>
          )}
        </div>

        <div>
          <label htmlFor="photoUrl" className="mb-2 block text-sm font-semibold text-[#274635]">
            Photo URL <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <div className="relative">
            <ImageIcon
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="photoUrl"
              name="photoUrl"
              type="url"
              value={photoUrl}
              onChange={(event) => setPhotoUrl(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, photoUrl: true }))}
              placeholder="https://example.com/avatar.jpg"
              className={INPUT_CLASS}
            />
          </div>
          {touched.photoUrl && photoError && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{photoError}</p>
          )}
        </div>

        <fieldset>
          <legend className="mb-2 block text-sm font-semibold text-[#274635]">
            Account type
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                role === "CUSTOMER"
                  ? "border-[#548B5D] bg-[#F2F8EE] ring-2 ring-[#548B5D]/15"
                  : "border-gray-200 bg-[#FAFBF8] hover:border-gray-300"
              }`}
            >
              <input
                type="radio"
                name="role"
                value="CUSTOMER"
                checked={role === "CUSTOMER"}
                onChange={() => setRole("CUSTOMER")}
                className="mt-1 accent-[#285D3C]"
              />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-bold text-[#274635]">
                  <UsersRound size={15} /> Customer
                </span>
                <span className="mt-0.5 block text-[11px] leading-4 text-gray-500">
                  Shop, build a cart and place orders
                </span>
              </span>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                role === "STORE_MANAGER"
                  ? "border-[#548B5D] bg-[#F2F8EE] ring-2 ring-[#548B5D]/15"
                  : "border-gray-200 bg-[#FAFBF8] hover:border-gray-300"
              }`}
            >
              <input
                type="radio"
                name="role"
                value="STORE_MANAGER"
                checked={role === "STORE_MANAGER"}
                onChange={() => setRole("STORE_MANAGER")}
                className="mt-1 accent-[#285D3C]"
              />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-bold text-[#274635]">
                  <Store size={15} /> Store Manager
                </span>
                <span className="mt-0.5 block text-[11px] leading-4 text-gray-500">
                  Manage products and orders for an assigned store
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-semibold text-[#274635]">
            Password
          </label>
          <div className="relative">
            <LockKeyhole
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              placeholder="At least 6 characters"
              aria-invalid={Boolean((touched.password || password) && passwordError)}
              className={`${INPUT_CLASS} pr-12`}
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
              {passwordChecks.map((check) => (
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
          {touched.password && passwordError && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{passwordError}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-2 block text-sm font-semibold text-[#274635]"
          >
            Confirm password
          </label>
          <div className="relative">
            <LockKeyhole
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
              placeholder="Re-enter your password"
              aria-invalid={Boolean(confirmError)}
              className={`${INPUT_CLASS} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((visible) => !visible)}
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#285D3C]"
            >
              {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {(touched.confirmPassword || confirmPassword) && confirmError && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{confirmError}</p>
          )}
        </div>

        <button
          disabled={loading || googleLoading}
          type="submit"
          className="mt-2 flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#214F34] text-sm font-semibold text-white shadow-lg shadow-[#214F34]/15 transition-all hover:bg-[#173E2C] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Creating your account...
            </>
          ) : (
            <>
              Create account <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        or continue with
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      <button
        type="button"
        onClick={() => void handleGoogleSignUp()}
        disabled={loading || googleLoading}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-semibold text-[#274635] transition hover:bg-[#F6F9F3] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {googleLoading ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-[#214F34]" />
        ) : (
          <GoogleIcon />
        )}
        Sign up with Google
      </button>
      <p className="mt-2 text-center text-[11px] text-gray-400">
        Google accounts are registered as Customers.
      </p>

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            href={signInHref}
            className="font-bold text-[#285D3C] transition-colors hover:text-[#173E2C]"
          >
            Sign in
          </Link>
        </p>
      </div>

      <div className="mt-6 border-t border-gray-100 pt-4">
        <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
          <ShieldCheck size={15} className="text-[#5D9965]" />
          Passwords must contain uppercase, lowercase and at least 6 characters.
        </div>
      </div>
    </AuthShell>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#F8F9F4]" />}>
      <SignUpContent />
    </Suspense>
  );
}
