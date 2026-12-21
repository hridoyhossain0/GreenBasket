
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  X,
  Search,
  ShoppingBag,
  UserRound,
  Leaf,
} from "lucide-react";

import { GreenBasketLogo } from "@/components/shared/greenbasket-logo";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Categories", href: "/categories", dropdown: true },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const categories = [
  { label: "Fresh Fruits", href: "/categories/fruits", emoji: "🍎" },
  { label: "Fresh Vegetables", href: "/categories/vegetables", emoji: "🥬" },
  { label: "Dairy & Eggs", href: "/categories/dairy", emoji: "🥛" },
  { label: "Meat & Fish", href: "/categories/meat-fish", emoji: "🐟" },
  { label: "Organic Products", href: "/categories/organic", emoji: "🌿" },
];

export default function Navbar() {
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);

  const closeMenu = () => {
    setMobileOpen(false);
    setCategoryOpen(false);
  };

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 w-full">

      {/* Announcement bar */}

      <div className="bg-[#173E2C] px-4 py-2 text-center">
        <p className="text-[10px] font-medium tracking-wide text-white/90 sm:text-xs">
          <Leaf className="mr-1 inline-block text-[#C5E7A5]" size={13} />
          Fresh choices, healthier living.
          <span className="ml-1 font-bold text-[#C5E7A5]">
            Discover GreenBasket
          </span>
        </p>
      </div>

      {/* Main navbar */}

      <nav className="border-b border-[#E9EDE5] bg-[#FCFDF9]/95 shadow-[0_4px_20px_rgba(23,62,44,0.035)] backdrop-blur-xl">

        <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-10">

          {/* Logo */}

          <GreenBasketLogo />

          {/* Desktop navigation */}

          <div className="hidden items-center gap-8 lg:flex">

            {navigation.map((item) => (
              <div key={item.href} className="group relative">

                {item.dropdown ? (
                  <button
                    type="button"
                    onClick={() => setCategoryOpen(!categoryOpen)}
                    aria-expanded={categoryOpen}
                    className={`flex items-center gap-1.5 text-[13px] font-semibold transition-colors ${
                      isActive(item.href)
                        ? "text-[#3D774A]"
                        : "text-[#536356] hover:text-[#214F34]"
                    }`}
                  >
                    {item.label}
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${
                        categoryOpen ? "rotate-180" : ""
                      }`}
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

                {/* Categories dropdown */}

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
                            key={category.href}
                            href={category.href}
                            onClick={closeMenu}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#405345] transition-colors hover:bg-[#F1F6ED] hover:text-[#214F34]"
                          >
                            <span className="text-lg">
                              {category.emoji}
                            </span>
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
              href="/search"
              aria-label="Search products"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#536356] transition-colors hover:bg-[#EDF5E8] hover:text-[#214F34]"
            >
              <Search size={19} />
            </Link>

            <Link
              href="/sign-in"
              aria-label="My account"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#536356] transition-colors hover:bg-[#EDF5E8] hover:text-[#214F34]"
            >
              <UserRound size={19} />
            </Link>

            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#536356] transition-colors hover:bg-[#EDF5E8] hover:text-[#214F34]"
            >
              <ShoppingBag size={19} />
            </Link>

            <Link
              href="/shop"
              className="group ml-2 flex h-11 items-center gap-3 rounded-full bg-[#214F34] px-6 text-xs font-bold text-white shadow-lg shadow-[#214F34]/10 transition-all hover:-translate-y-0.5 hover:bg-[#173E2C] hover:shadow-xl"
            >
              Shop Now
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>

          {/* Mobile actions */}

          <div className="flex items-center gap-2 lg:hidden">

            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#214F34] hover:bg-[#EDF5E8]"
            >
              <ShoppingBag size={20} />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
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

                {navigation.map((item) => (
                  <div key={item.href}>

                    {item.dropdown ? (
                      <button
                        type="button"
                        onClick={() => setCategoryOpen(!categoryOpen)}
                        className="flex w-full items-center justify-between rounded-xl px-4 py-3.5 text-sm font-semibold text-[#405345] hover:bg-[#EDF5E8]"
                      >
                        {item.label}
                        <ChevronDown
                          size={17}
                          className={`transition-transform ${
                            categoryOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    ) : (
                      <Link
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
                    )}

                    {item.dropdown && (
                      <AnimatePresence>
                        {categoryOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden pl-5"
                          >
                            {categories.map((category) => (
                              <Link
                                key={category.href}
                                href={category.href}
                                onClick={closeMenu}
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#657468] hover:bg-[#EDF5E8]"
                              >
                                <span>{category.emoji}</span>
                                {category.label}
                              </Link>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-3 border-t border-[#E9EDE5] pt-4">
                  <Link
                    href="/search"
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-2 rounded-xl border border-[#DFE8DC] py-3 text-sm font-semibold text-[#214F34]"
                  >
                    <Search size={17} />
                    Search
                  </Link>

                  <Link
                    href="/sign-in"
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-2 rounded-xl border border-[#DFE8DC] py-3 text-sm font-semibold text-[#214F34]"
                  >
                    <UserRound size={17} />
                    Account
                  </Link>
                </div>

                <Link
                  href="/shop"
                  onClick={closeMenu}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#214F34] py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#173E2C]"
                >
                  Explore GreenBasket
                  <ArrowRight size={17} />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
