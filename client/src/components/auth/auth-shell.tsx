"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Leaf, ShieldCheck, Sprout } from "lucide-react";
import { motion } from "framer-motion";

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.2A7.2 7.2 0 0 1 4.8 12c0-.8.1-1.5.4-2.2V6.7H1.2A12 12 0 0 0 0 12c0 1.9.5 3.7 1.2 5.3l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.2 6.7l4 3.1C6.1 6.9 8.8 4.8 12 4.8Z"
      />
    </svg>
  );
}

export default function AuthShell({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <main className="min-h-screen bg-[#F8F9F4] p-3 sm:p-5 lg:p-7">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1500px] overflow-hidden rounded-[28px] bg-white shadow-[0_20px_80px_rgba(25,55,35,0.08)] lg:grid-cols-2">
        <section className="relative hidden min-h-[760px] overflow-hidden bg-[#173E2C] lg:block">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-45"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&q=85')",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#102D20]/75 via-[#173E2C]/45 to-[#102D20]/95" />
          <div className="relative z-10 flex min-h-[760px] flex-col justify-between p-12 xl:p-16">
            <Link href="/" className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C5E7A5] text-[#173E2C]">
                <Leaf size={26} strokeWidth={2.5} />
              </span>
              <span>
                <span className="block text-2xl font-bold tracking-tight text-white">
                  GreenBasket
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[3px] text-[#C5E7A5]">
                  Freshness delivered
                </span>
              </span>
            </Link>

            <div className="max-w-xl">
              <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-[#D6F2C5] backdrop-blur-md">
                <Sprout size={15} /> A fresher way to live
              </span>
              <h2 className="text-5xl font-semibold leading-[1.13] tracking-tight text-white xl:text-6xl">
                Good food.
                <br />
                Good mood.
                <br />
                <span className="font-serif italic text-[#C5E7A5]">Better living.</span>
              </h2>
              <p className="mt-7 max-w-md text-base leading-8 text-white/75">
                Discover fresh groceries from trusted local stores, handpicked for your everyday
                happiness.
              </p>
            </div>

            <div className="flex items-center gap-3 border-t border-white/20 pt-6 text-white/80">
              <ShieldCheck size={20} className="text-[#C5E7A5]" />
              <span className="text-sm">Secure shopping experience</span>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-12 sm:px-12 lg:px-14 xl:px-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="w-full max-w-[440px]"
          >
            <Link href="/" className="mb-9 flex items-center gap-3 lg:hidden">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173E2C] text-[#C5E7A5]">
                <Leaf size={24} />
              </span>
              <span className="text-xl font-bold text-[#173E2C]">GreenBasket</span>
            </Link>
            <h2 className="text-3xl font-bold tracking-tight text-[#183D2B] sm:text-4xl">
              {title}
            </h2>
            <p className="mt-3 text-sm leading-6 text-gray-500">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </motion.div>
        </section>
      </div>
    </main>
  );
}
