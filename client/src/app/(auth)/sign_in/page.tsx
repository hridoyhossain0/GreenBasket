
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  LockKeyhole,
  Mail,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";

export default function SignInPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const { error: authError } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe,
        callbackURL: "/",
      });

      if (authError) {
        setError(
          authError.message || "Invalid email or password."
        );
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
      transition: {
        staggerChildren: 0.12,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" as const },
    },
  };

  return (
    <main className="min-h-screen bg-[#F8F9F4] p-3 sm:p-5 lg:p-7">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1500px] overflow-hidden rounded-[28px] bg-white shadow-[0_20px_80px_rgba(25,55,35,0.08)] lg:grid-cols-2">

        {/* LEFT: BRAND VISUAL */}

        <section className="relative hidden min-h-[850px] overflow-hidden bg-[#173E2C] lg:block">

          <div
            className="absolute inset-0 bg-cover bg-center opacity-50"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&q=85')",
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-b from-[#102D20]/70 via-[#173E2C]/30 to-[#102D20]/95" />

          {/* Decorative circles */}

          <motion.div
            animate={{ y: [0, -18, 0], rotate: [0, 8, 0] }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute right-16 top-32 h-32 w-32 rounded-full border border-white/20"
          />

          <motion.div
            animate={{ y: [0, 15, 0] }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute bottom-36 left-16 h-52 w-52 rounded-full border border-white/10"
          />

          <div className="relative z-10 flex h-full min-h-[850px] flex-col justify-between p-12 xl:p-16">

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

            {/* Hero content */}

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="max-w-xl"
            >
              <motion.div variants={itemVariants}>
                <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-[#D6F2C5] backdrop-blur-md">
                  <Sprout size={15} />
                  A fresher way to live
                </span>
              </motion.div>

              <motion.h2
                variants={itemVariants}
                className="text-5xl font-semibold leading-[1.13] tracking-tight text-white xl:text-6xl"
              >
                Good food.
                <br />
                Good mood.
                <br />
                <span className="font-serif italic text-[#C5E7A5]">
                  Better living.
                </span>
              </motion.h2>

              <motion.p
                variants={itemVariants}
                className="mt-7 max-w-md text-base leading-8 text-white/75"
              >
                Discover nature's finest selection of fresh
                groceries, handpicked for your everyday
                happiness. Eat fresh, live better.
              </motion.p>

              <motion.div
                variants={itemVariants}
                className="mt-10 flex items-center gap-4"
              >
                <div className="flex -space-x-3">
                  {[
                    "photo-1534528741775-53994a69daeb",
                    "photo-1500648767791-00dcc994a43e",
                    "photo-1531123897727-8f129e1688ce",
                  ].map((photo) => (
                    <img
                      key={photo}
                      src={`https://images.unsplash.com/${photo}?auto=format&fit=crop&w=100&h=100&q=80`}
                      alt="GreenBasket customer"
                      className="h-11 w-11 rounded-full border-[3px] border-[#173E2C] object-cover"
                    />
                  ))}
                </div>

                <div>
                  <div className="flex gap-1 text-[#D9EF9B]">
                    {"★★★★★".split("").map((star, i) => (
                      <span key={i}>{star}</span>
                    ))}
                  </div>
                  <p className="text-xs text-white/70">
                    Loved by fresh food enthusiasts
                  </p>
                </div>
              </motion.div>
            </motion.div>

            {/* Bottom feature */}

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="flex items-center justify-between border-t border-white/20 pt-6"
            >
              <div className="flex items-center gap-3 text-white/80">
                <ShieldCheck size={20} className="text-[#C5E7A5]" />
                <span className="text-sm">
                  Secure shopping experience
                </span>
              </div>

              <span className="text-xs text-white/50">
                © 2026 GreenBasket
              </span>
            </motion.div>
          </div>
        </section>

        {/* RIGHT: SIGN IN FORM */}

        <section className="flex items-center justify-center px-5 py-12 sm:px-12 lg:px-14 xl:px-20">

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="w-full max-w-[430px]"
          >

            {/* Mobile logo */}

            <div className="mb-12 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173E2C] text-[#C5E7A5]">
                <Leaf size={24} />
              </div>
              <span className="text-xl font-bold text-[#173E2C]">
                GreenBasket
              </span>
            </div>

            {/* Heading */}

            <div className="mb-9">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF5E8] text-[#285D3C]">
                <ShoppingBasket size={25} />
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-[#183D2B] sm:text-4xl">
                Welcome back
              </h2>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                Sign in to your account and continue your
                journey towards healthier living.
              </p>
            </div>

            {/* Error message */}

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

            {/* Form */}

            <form onSubmit={handleSignIn} className="space-y-5">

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
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-[#285D3C]"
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
                    className="h-14 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-4 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                  />
                </div>
              </div>

              {/* Password */}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-sm font-semibold text-[#274635]"
                  >
                    Password
                  </label>

                  <a
                    href="/forgot-password"
                    className="text-xs font-semibold text-[#3D774A] transition-colors hover:text-[#173E2C]"
                  >
                    Forgot password?
                  </a>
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
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-14 w-full rounded-xl border border-gray-200 bg-[#FAFBF8] pl-12 pr-12 text-sm text-[#183D2B] outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-[#285D3C]"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me */}

              <div className="flex items-center justify-between pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 cursor-pointer accent-[#285D3C]"
                  />
                  Remember me
                </label>

                <span className="flex items-center gap-1.5 text-xs text-gray-400">
                  <ShieldCheck size={14} />
                  Secure login
                </span>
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
                    Signing you in...
                  </>
                ) : (
                  <>
                    Sign in to GreenBasket
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>
            </form>

            {/* Register link */}

            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500">
                Don't have an account?{" "}
                <a
                  href="/sign-up"
                  className="font-bold text-[#285D3C] transition-colors hover:text-[#173E2C]"
                >
                  Create account
                </a>
              </p>
            </div>

            {/* Bottom trust information */}

            <div className="mt-12 border-t border-gray-100 pt-6">
              <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                <CheckCircle2 size={15} className="text-[#5D9965]" />
                Your data is protected with secure authentication.
              </div>

              <div className="mt-4 flex justify-center gap-5 text-xs text-gray-400">
                <a href="/privacy" className="hover:text-[#285D3C]">
                  Privacy Policy
                </a>
                <a href="/terms" className="hover:text-[#285D3C]">
                  Terms of Service
                </a>
              </div>
            </div>

          </motion.div>
        </section>
      </div>
    </main>
  );
}
