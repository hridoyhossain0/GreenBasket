
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  Mail,
  LockKeyhole,
  UserRound,
  ShieldCheck,
  Sprout,
  CheckCircle2,
  AlertCircle,
  ShoppingBasket,
  Check,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";

export default function SignUpPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Password strength

  const passwordStrength = useMemo(() => {
    const checks = [
      password.length >= 8,
      /[A-Z]/.test(password),
      /[a-z]/.test(password),
      /[0-9]/.test(password),
      /[^A-Za-z0-9]/.test(password),
    ];

    return checks.filter(Boolean).length;
  }, [password]);

  const strengthLabels = [
    "Very weak",
    "Weak",
    "Fair",
    "Good",
    "Strong",
  ];

  const strengthColors = [
    "bg-red-400",
    "bg-orange-400",
    "bg-yellow-400",
    "bg-lime-500",
    "bg-green-600",
  ];

  const requirements = [
    { label: "At least 8 characters", valid: password.length >= 8 },
    { label: "One uppercase letter", valid: /[A-Z]/.test(password) },
    { label: "One number", valid: /[0-9]/.test(password) },
    {
      label: "One special character",
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please complete all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the Terms and Conditions.");
      return;
    }

    setLoading(true);

    try {
      const { error: authError } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        callbackURL: "/",
      });

      if (authError) {
        setError(authError.message || "Unable to create your account.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, ease: "easeOut" as const },
    },
  };

  return (
    <main className="min-h-screen bg-[#F8F9F4] p-3 sm:p-5 lg:p-7">

      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1500px] overflow-hidden rounded-[28px] bg-white shadow-[0_20px_80px_rgba(25,55,35,0.08)] lg:grid-cols-2">

        {/* LEFT SIDE - BRAND EXPERIENCE */}

        <section className="relative hidden min-h-[900px] overflow-hidden bg-[#173E2C] lg:block">

          <div
            className="absolute inset-0 bg-cover bg-center opacity-50"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&q=85')",
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-b from-[#102D20]/70 via-[#173E2C]/40 to-[#102D20]/95" />

          {/* Animated decorations */}

          <motion.div
            animate={{ y: [0, -20, 0], rotate: [0, 12, 0] }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute right-12 top-28 h-36 w-36 rounded-full border border-white/20"
          />

          <motion.div
            animate={{ y: [0, 18, 0] }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute bottom-32 left-12 h-56 w-56 rounded-full border border-white/10"
          />

          <div className="relative z-10 flex min-h-[900px] flex-col justify-between p-12 xl:p-16">

            {/* Logo */}

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7 }}
              className="flex items-center gap-3"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C5E7A5] text-[#173E2C]">
                <Leaf size={26} strokeWidth={2.5} />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  GreenBasket
                </h1>
                <p className="text-[10px] font-semibold uppercase tracking-[3px] text-[#C5E7A5]">
                  Freshness delivered
                </p>
              </div>
            </motion.div>

            {/* Hero */}

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="max-w-xl"
            >
              <motion.div variants={itemVariants}>
                <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-[#D6F2C5] backdrop-blur-md">
                  <Sprout size={15} />
                  Join the GreenBasket family
                </span>
              </motion.div>

              <motion.h2
                variants={itemVariants}
                className="text-5xl font-semibold leading-[1.13] tracking-tight text-white xl:text-6xl"
              >
                Start fresh.
                <br />
                Live healthy.
                <br />
                <span className="font-serif italic text-[#C5E7A5]">
                  Grow happier.
                </span>
              </motion.h2>

              <motion.p
                variants={itemVariants}
                className="mt-7 max-w-md text-base leading-8 text-white/75"
              >
                Your journey to better food choices starts
                here. Discover fresh groceries, thoughtful
                selections and a healthier everyday lifestyle.
              </motion.p>

              <motion.div
                variants={itemVariants}
                className="mt-10 grid max-w-md grid-cols-2 gap-3"
              >
                {[
                  "Fresh ingredients",
                  "Quality products",
                  "Easy shopping",
                  "Secure checkout",
                ].map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.07] p-3 text-sm text-white/85 backdrop-blur-sm"
                  >
                    <CheckCircle2
                      size={17}
                      className="shrink-0 text-[#C5E7A5]"
                    />
                    {feature}
                  </div>
                ))}
              </motion.div>
            </motion.div>

            {/* Footer */}

            <div className="flex items-center justify-between border-t border-white/20 pt-6">
              <div className="flex items-center gap-3 text-white/80">
                <ShieldCheck size={20} className="text-[#C5E7A5]" />
                <span className="text-sm">
                  Your privacy matters to us
                </span>
              </div>

              <span className="text-xs text-white/50">
                © 2026 GreenBasket
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT SIDE - REGISTRATION FORM */}

        <section className="flex items-center justify-center px-5 py-12 sm:px-12 lg:px-14 xl:px-20">

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="w-full max-w-[440px]"
          >

            {/* Mobile Logo */}

            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173E2C] text-[#C5E7A5]">
                <Leaf size={24} />
              </div>
              <span className="text-xl font-bold text-[#173E2C]">
                GreenBasket
              </span>
            </div>

            {/* Heading */}

            <div className="mb-7">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF5E8] text-[#285D3C]">
                <ShoppingBasket size={25} />
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-[#183D2B] sm:text-4xl">
                Create your account
              </h2>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                Become a part of GreenBasket and make every
                shopping experience a little fresher.
              </p>
            </div>

            {/* Error */}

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

            {/* FORM */}

            <form onSubmit={handleSignUp} className="space-y-4">

              {/* Full name */}

              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-semibold text-[#274635]"
                >
                  Full name
                </label>

                <div className="group relative">
                  <UserRound
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#285D3C]"
                  />

                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="h-13 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-4 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                  />
                </div>
              </div>

              {/* Email */}

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-[#274635]"
                >
                  Email address
                </label>

                <div className="group relative">
                  <Mail
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#285D3C]"
                  />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-13 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-4 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                  />
                </div>
              </div>

              {/* Password */}

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-[#274635]"
                >
                  Password
                </label>

                <div className="group relative">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#285D3C]"
                  />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="h-13 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-12 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#285D3C]"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                {/* Strength indicator */}

                <AnimatePresence>
                  {password.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 flex items-center gap-2">
                        <div className="flex flex-1 gap-1">
                          {[1, 2, 3, 4, 5].map((level) => (
                            <div
                              key={level}
                              className={`h-1 flex-1 rounded-full transition-colors ${
                                passwordStrength >= level
                                  ? strengthColors[passwordStrength - 1]
                                  : "bg-gray-200"
                              }`}
                            />
                          ))}
                        </div>

                        <span className="text-[11px] font-semibold text-gray-500">
                          {strengthLabels[passwordStrength - 1] || "Very weak"}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {requirements.map((item) => (
                          <div
                            key={item.label}
                            className={`flex items-center gap-1.5 text-[11px] ${
                              item.valid ? "text-[#3D774A]" : "text-gray-400"
                            }`}
                          >
                            <Check size={13} />
                            {item.label}
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Confirm Password */}

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold text-[#274635]"
                >
                  Confirm password
                </label>

                <div className="group relative">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#285D3C]"
                  />

                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="h-13 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-12 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#285D3C]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                {confirmPassword.length > 0 && (
                  <p
                    className={`mt-2 text-xs ${
                      password === confirmPassword
                        ? "text-green-700"
                        : "text-red-500"
                    }`}
                  >
                    {password === confirmPassword
                      ? "Passwords match"
                      : "Passwords do not match"}
                  </p>
                )}
              </div>

              {/* Terms */}

              <div className="flex items-start gap-3 pt-2">
                <input
                  id="terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#285D3C]"
                />

                <label
                  htmlFor="terms"
                  className="cursor-pointer text-xs leading-5 text-gray-500"
                >
                  I agree to GreenBasket's{" "}
                  <Link
                    href="/terms"
                    className="font-semibold text-[#285D3C] hover:underline"
                  >
                    Terms & Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="font-semibold text-[#285D3C] hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </label>
              </div>

              {/* Submit */}

              <motion.button
                whileHover={{ scale: loading ? 1 : 1.01 }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                disabled={loading}
                type="submit"
                className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#214F34] text-sm font-semibold text-white shadow-lg shadow-[#214F34]/15 transition-all hover:bg-[#173E2C] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Creating your account...
                  </>
                ) : (
                  <>
                    Create my account
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>
            </form>

            {/* Sign in link */}

            <div className="mt-7 text-center">
              <p className="text-sm text-gray-500">
                Already have an account?{" "}
                <Link
                  href="/sign-in"
                  className="font-bold text-[#285D3C] transition-colors hover:text-[#173E2C]"
                >
                  Sign in
                </Link>
              </p>
            </div>

            {/* Footer */}

            <div className="mt-10 border-t border-gray-100 pt-6">
              <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                <ShieldCheck size={15} className="text-[#5D9965]" />
                Secure registration powered by Better Auth
              </div>

              <p className="mt-4 text-center text-xs text-gray-400">
                © 2026 GreenBasket. All rights reserved.
              </p>
            </div>

          </motion.div>
        </section>
      </div>
    </main>
  );
}
