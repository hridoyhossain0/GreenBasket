"use client";

import type { ReactNode } from "react";
import { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Leaf,
  Loader2,
  ShoppingBag,
  UserRound,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { dashboardForRole, roleLabel, signInHref } from "@/lib/auth-helpers";
import { toast } from "@/lib/toast";

const TABS = [
  { href: "/customer", label: "Overview", icon: Activity },
  { href: "/customer/orders", label: "My Orders", icon: ShoppingBag },
  { href: "/customer/profile", label: "Profile", icon: UserRound },
] as const;

function tabIsActive(pathname: string, href: string): boolean {
  if (href === "/customer") return pathname === "/customer";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function CustomerLayoutContent({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "/customer";
  const { data: session, isPending } = authClient.useSession();
  const sessionUser = session?.user as
    | { id?: string; name?: string; role?: string }
    | undefined;
  const role = sessionUser?.role;
  const isCustomer = Boolean(sessionUser) && role === "CUSTOMER";
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (isPending || redirectedRef.current) return;
    if (!sessionUser) {
      redirectedRef.current = true;
      router.replace(signInHref(pathname));
      return;
    }
    if (role !== "CUSTOMER") {
      redirectedRef.current = true;
      toast(
        `${roleLabel(role)} accounts cannot access the Customer Dashboard. Redirected to your dashboard.`,
        "error",
      );
      router.replace(dashboardForRole(role));
    }
  }, [isPending, sessionUser, role, pathname, router]);

  if (isPending) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
          <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading your dashboard...
        </div>
      </main>
    );
  }

  if (!isCustomer) {
    return (
      <main className="grid min-h-[65vh] place-items-center bg-[#fbfcf8] px-5 text-center">
        <div className="max-w-md">
          <Leaf size={38} className="mx-auto mb-3 text-[#80a681]" />
          <h1 className="text-2xl font-black text-[#203b27]">Customer access only</h1>
          <p className="mt-2 text-sm leading-6 text-[#829084]">
            This dashboard is restricted to Customer accounts. Redirecting you to the right place.
          </p>
          <Link
            href={sessionUser ? dashboardForRole(role) : signInHref("/customer")}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
          >
            Continue <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fbfcf8] text-[#203b27]">
      <div className="border-b border-[#e8eee7] bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1300px] flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#173d25] text-[#c9efa9]">
              <Leaf size={23} />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#6d9a68]">
                GreenBasket Customer
              </p>
              <h1 className="text-2xl font-black tracking-tight">
                Welcome{sessionUser?.name ? `, ${sessionUser.name}` : ""}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#28733a] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1e5a2d]"
            >
              Shop groceries
            </Link>
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dce8d9] bg-white px-4 py-2 text-xs font-bold text-[#3d6b46] transition hover:bg-[#f2f8ef]"
            >
              My Cart
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dce8d9] bg-white px-4 py-2 text-xs font-bold text-[#3d6b46] transition hover:bg-[#f2f8ef]"
            >
              Home
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1300px] px-4 py-7 sm:px-6 lg:px-10">
        <nav
          aria-label="Customer dashboard sections"
          className="mb-7 flex gap-2 overflow-x-auto rounded-2xl border border-[#e6ede2] bg-white p-1.5 shadow-[0_8px_30px_rgba(25,55,31,.035)]"
        >
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tabIsActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                  active
                    ? "bg-[#214F34] text-white shadow-sm"
                    : "text-[#5f7462] hover:bg-[#f1f7ee] hover:text-[#214F34]"
                }`}
              >
                <Icon size={15} /> {item.label}
              </Link>
            );
          })}
        </nav>

        <section aria-label="Customer dashboard content">{children}</section>
      </div>
    </main>
  );
}

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
          <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
            <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading your
            dashboard...
          </div>
        </main>
      }
    >
      <CustomerLayoutContent>{children}</CustomerLayoutContent>
    </Suspense>
  );
}
