"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";

import { GreenBasketLogo } from "@/components/shared/greenbasket-logo";
import { authClient } from "@/lib/auth-client";
import { CART_EVENT, emitCartUpdated, getCart } from "@/lib/cart";
import { dashboardForRole, roleLabel, signInHref } from "@/lib/auth-helpers";
import { toast } from "@/lib/toast";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Categories", href: "/categories", dropdown: true },
];

const categories = [
  { label: "Fresh Fruits", query: "fruits", emoji: "🍎" },
  { label: "Fresh Vegetables", query: "vegetables", emoji: "🥬" },
  { label: "Dairy & Eggs", query: "dairy", emoji: "🥛" },
  { label: "Bakery", query: "bakery", emoji: "🥖" },
  { label: "All categories", query: "", emoji: "🧺" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);

  const sessionUser = session?.user as
    | { id?: string; name?: string; email?: string; image?: string | null; role?: string }
    | undefined;
  const isAuthenticated = Boolean(sessionUser);
  const role = sessionUser?.role;
  const isCustomer = isAuthenticated && role === "CUSTOMER";
  const isKnownRole = role === "CUSTOMER" || role === "STORE_MANAGER" || role === "ADMIN";
  // Hide cart for privileged roles; if role is missing (stale session), hide cart to avoid misleading UI.
  const showCart = !isAuthenticated || isCustomer;
  const cartHref = isAuthenticated ? "/cart" : signInHref("/cart");
  const dashboardHref = dashboardForRole(role);
  const roleDisplay = roleLabel(role);

  const closeMenu = () => {
    setMobileOpen(false);
    setCategoryOpen(false);
    setProfileOpen(false);
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  // Keep the cart badge in sync with backend cart data for Customers only.
  useEffect(() => {
    if (isPending || !isCustomer) return;
    let cancelled = false;

    async function syncCart() {
      try {
        const cart = await getCart();
        if (!cancelled) setCartCount(cart.itemCount);
      } catch {
        if (!cancelled) setCartCount(0);
      }
    }

    void syncCart();

    function handleCartEvent(event: Event) {
      const detail = (event as CustomEvent<{ itemCount?: number }>).detail;
      if (typeof detail?.itemCount === "number") {
        if (!cancelled) setCartCount(detail.itemCount);
        return;
      }
      void syncCart();
    }

    window.addEventListener(CART_EVENT, handleCartEvent);
    return () => {
      cancelled = true;
      window.removeEventListener(CART_EVENT, handleCartEvent);
    };
  }, [isPending, isCustomer, sessionUser?.id]);

  useEffect(() => {
    if (!profileOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [profileOpen]);

  async function handleSignOut() {
    closeMenu();
    try {
      await authClient.signOut();
    } catch {
      // Clear local UI state even if the network request fails.
    }
    setCartCount(0);
    emitCartUpdated(0);
    router.push("/");
    router.refresh();
    toast("You have been signed out.", "success");
  }

  const badgeCount = isCustomer ? cartCount : 0;

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="bg-[#173E2C] px-4 py-2 text-center">
        <p className="text-[10px] font-medium tracking-wide text-white/90 sm:text-xs">
          <Leaf className="mr-1 inline-block text-[#C5E7A5]" size={13} />
          Fresh choices, healthier living.
          <span className="ml-1 font-bold text-[#C5E7A5]">Discover GreenBasket</span>
        </p>
      </div>

      <nav className="border-b border-[#E9EDE5] bg-[#FCFDF9]/95 shadow-[0_4px_20px_rgba(23,62,44,0.035)] backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-10">
          <GreenBasketLogo />

          {/* Desktop navigation */}
          <div className="hidden items-center gap-8 lg:flex">
            {navigation.map((item) => (
              <div key={item.href} className="group relative">
                {item.dropdown ? (
                  <button
                    type="button"
                    onClick={() => setCategoryOpen((open) => !open)}
                    aria-expanded={categoryOpen}
                    className={`flex items-center gap-1.5 text-[13px] font-semibold transition-colors ${
                      pathname.startsWith("/shop")
                        ? "text-[#3D774A]"
                        : "text-[#536356] hover:text-[#214F34]"
                    }`}
                  >
                    {item.label}
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${categoryOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    className={`relative text-[13px] font-semibold transition-colors ${
                      isActive(item.href)
                        ? "text-[#3D774A]"
                        : "text-[#536356] hover:text-[#214F34]"
                    }`}
                  >
                    {item.label}
                    {isActive(item.href) && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute -bottom-[29px] left-0 h-[3px] w-full rounded-full bg-[#5B9259]"
                      />
                    )}
                  </Link>
                )}

                {item.dropdown && (
                  <AnimatePresence>
                    {categoryOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: 0.2 }}
                        className="absolute left-1/2 top-10 w-64 -translate-x-1/2 rounded-2xl border border-[#E8EEE5] bg-white p-3 shadow-[0_20px_50px_rgba(23,62,44,0.12)]"
                      >
                        <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[2px] text-gray-400">
                          Explore categories
                        </p>
                        {categories.map((category) => (
                          <Link
                            key={category.label}
                            href={
                              category.query
                                ? `/shop?category=${encodeURIComponent(category.query)}`
                                : "/shop"
                            }
                            onClick={closeMenu}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#405345] transition-colors hover:bg-[#F1F6ED] hover:text-[#214F34]"
                          >
                            <span className="text-lg">{category.emoji}</span>
                            {category.label}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </div>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 lg:flex">
            <Link
              href="/shop"
              aria-label="Search products"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#536356] transition-colors hover:bg-[#EDF5E8] hover:text-[#214F34]"
            >
              <Search size={19} />
            </Link>

            {showCart && (
              <Link
                href={cartHref}
                aria-label={`Shopping cart, ${badgeCount} items`}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#536356] transition-colors hover:bg-[#EDF5E8] hover:text-[#214F34]"
              >
                <ShoppingBag size={19} />
                <span
                  className={`absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-extrabold text-white ${
                    badgeCount > 0 ? "bg-[#e05252]" : "bg-[#b7c5b6]"
                  }`}
                >
                  {badgeCount}
                </span>
              </Link>
            )}

            {isPending ? (
              <span className="h-10 w-24 animate-pulse rounded-full bg-[#EDF5E8]" />
            ) : isAuthenticated ? (
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((open) => !open)}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  className="flex h-11 items-center gap-2.5 rounded-full border border-[#DCE8D9] bg-white pl-1.5 pr-3.5 text-xs font-bold text-[#214F34] transition hover:bg-[#F3F8EF]"
                >
                  {sessionUser?.image ? (
                    <img
                      src={sessionUser.image}
                      alt=""
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[#E5F1DD] text-[#2c6b3c]">
                      <UserRound size={16} />
                    </span>
                  )}
                  <span className="max-w-28 truncate">{sessionUser?.name || "My account"}</span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform ${profileOpen ? "rotate-180" : ""}`}
                  />
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-14 w-64 rounded-2xl border border-[#E8EEE5] bg-white p-2 shadow-[0_20px_50px_rgba(23,62,44,0.14)]"
                    >
                      <div className="rounded-xl bg-[#F4F8F1] px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-[#214F34]">
                          {sessionUser?.name}
                        </p>
                        <p className="truncate text-[11px] text-[#738475]">{sessionUser?.email}</p>
                        <span className="mt-1.5 inline-flex rounded-full bg-[#DCEFD2] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#2f6b32]">
                          {roleLabel(role)}
                        </span>
                      </div>
                      <Link
                        href={dashboardHref}
                        onClick={closeMenu}
                        role="menuitem"
                        className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#405345] transition hover:bg-[#F1F6ED]"
                      >
                        <LayoutDashboard size={16} /> Dashboard
                      </Link>
                      {isCustomer && (
                        <Link
                          href="/cart"
                          onClick={closeMenu}
                          role="menuitem"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#405345] transition hover:bg-[#F1F6ED]"
                        >
                          <ShoppingBag size={16} /> My Cart
                        </Link>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleSignOut()}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#b04a3f] transition hover:bg-[#FDF1EF]"
                      >
                        <LogOut size={16} /> Logout
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="flex h-11 items-center rounded-full border border-[#D6E4D2] bg-white px-5 text-xs font-bold text-[#214F34] transition hover:bg-[#F3F8EF]"
                >
                  Login
                </Link>
                <Link
                  href="/sign-up"
                  className="group flex h-11 items-center gap-2 rounded-full bg-[#214F34] px-5 text-xs font-bold text-white shadow-lg shadow-[#214F34]/10 transition hover:bg-[#173E2C]"
                >
                  Register
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-2 lg:hidden">
            {showCart && (
              <Link
                href={cartHref}
                aria-label={`Shopping cart, ${badgeCount} items`}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#214F34] hover:bg-[#EDF5E8]"
              >
                <ShoppingBag size={20} />
                <span
                  className={`absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-extrabold text-white ${
                    badgeCount > 0 ? "bg-[#e05252]" : "bg-[#b7c5b6]"
                  }`}
                >
                  {badgeCount}
                </span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF5E8] text-[#214F34] transition-colors hover:bg-[#DCEBD5]"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden border-t border-[#E9EDE5] bg-[#FCFDF9] lg:hidden"
            >
              <div className="mx-auto max-w-[1400px] space-y-1 px-5 py-5 sm:px-8">
                {navigation.filter((item) => !item.dropdown).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    className={`block rounded-xl px-4 py-3.5 text-sm font-semibold transition-colors ${
                      isActive(item.href)
                        ? "bg-[#EDF5E8] text-[#285D3C]"
                        : "text-[#405345] hover:bg-[#EDF5E8]"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}

                <div className="pt-2">
                  <p className="px-4 pb-1 text-[10px] font-bold uppercase tracking-[2px] text-gray-400">
                    Categories
                  </p>
                  <div className="grid grid-cols-2 gap-2 px-2">
                    {categories.map((category) => (
                      <Link
                        key={category.label}
                        href={
                          category.query
                            ? `/shop?category=${encodeURIComponent(category.query)}`
                            : "/shop"
                        }
                        onClick={closeMenu}
                        className="flex items-center gap-2 rounded-xl border border-[#E6EEE3] px-3 py-2.5 text-xs font-semibold text-[#405345] hover:bg-[#EDF5E8]"
                      >
                        <span>{category.emoji}</span>
                        {category.label}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#E9EDE5] pt-4">
                  {isAuthenticated ? (
                    <div className="space-y-2">
                      <div className="rounded-xl bg-[#F4F8F1] px-4 py-3">
                        <p className="truncate text-sm font-bold text-[#214F34]">{sessionUser?.name || "My account"}</p>
                        <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#5f7a61]">{roleLabel(role)}</p>
                      </div>
                      <Link
                        href={dashboardHref}
                        onClick={closeMenu}
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#214F34] py-3.5 text-sm font-bold text-white"
                      >
                        <LayoutDashboard size={17} /> Go to dashboard
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#F0D2CC] py-3 text-sm font-semibold text-[#b04a3f]"
                      >
                        <LogOut size={16} /> Logout
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <Link
                        href="/sign-in"
                        onClick={closeMenu}
                        className="flex items-center justify-center gap-2 rounded-xl border border-[#DFE8DC] py-3 text-sm font-semibold text-[#214F34]"
                      >
                        Login
                      </Link>
                      <Link
                        href="/sign-up"
                        onClick={closeMenu}
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#214F34] py-3 text-sm font-bold text-white"
                      >
                        Register
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
