
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Leaf,
  MapPin,
  ShieldCheck,
  Truck,
  Headphones,
  Heart,
} from "lucide-react";

import { GreenBasketLogo } from "@/components/shared/greenbasket-logo";

const footerLinks = {
  Explore: [
    { label: "Home", href: "/" },
    { label: "Shop All", href: "/shop" },
    { label: "Categories", href: "/categories" },
    { label: "About Us", href: "/about" },
  ],

  Categories: [
    { label: "Fresh Fruits", href: "/categories/fruits" },
    { label: "Fresh Vegetables", href: "/categories/vegetables" },
    { label: "Dairy & Eggs", href: "/categories/dairy" },
    { label: "Meat & Fish", href: "/categories/meat-fish" },
    { label: "Organic Products", href: "/categories/organic" },
  ],

  Support: [
    { label: "Contact Us", href: "/contact" },
    { label: "FAQs", href: "/faq" },
    { label: "Shipping Information", href: "/shipping" },
    { label: "Return Policy", href: "/returns" },
    { label: "My Account", href: "/sign-in" },
  ],
};

const benefits = [
  {
    icon: Truck,
    title: "Reliable Delivery",
    description: "Convenient delivery to your doorstep",
  },
  {
    icon: ShieldCheck,
    title: "Secure Shopping",
    description: "Your information stays protected",
  },
  {
    icon: Headphones,
    title: "Customer Support",
    description: "We're here to help you",
  },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#173E2C] text-white">

      {/* Decorative background */}

      <div className="pointer-events-none absolute -right-40 -top-40 h-[450px] w-[450px] rounded-full border border-white/[0.05]" />

      <div className="pointer-events-none absolute -right-24 -top-24 h-[300px] w-[300px] rounded-full border border-white/[0.05]" />

      {/* Main footer */}

      <div className="relative mx-auto max-w-[1400px] px-5 pb-10 pt-16 sm:px-8 lg:px-10 lg:pt-20">

        {/* Top section */}

        <div className="grid grid-cols-1 gap-12 border-b border-white/15 pb-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-10">

          {/* Brand */}

          <div className="max-w-sm">

            <GreenBasketLogo light />

            <p className="mt-7 max-w-xs text-sm leading-7 text-white/60">
              Bringing freshness closer to your home.
              Discover quality groceries and make
              healthier choices with GreenBasket.
            </p>

            {/* Brand tagline */}

            <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5">
              <Leaf size={16} className="text-[#C5E7A5]" />
              <span className="text-xs font-medium text-[#D5E8CD]">
                Fresh choices. Better living.
              </span>
            </div>

            <Link
              href="/about"
              className="group mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#C5E7A5] transition-colors hover:text-white"
            >
              Discover our story
              <ArrowUpRight
                size={17}
                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </Link>
          </div>

          {/* Navigation columns */}

          {Object.entries(footerLinks).map(([heading, links]) => (
            <div key={heading}>
              <h3 className="mb-6 text-sm font-bold tracking-wide text-white">
                {heading}
              </h3>

              <ul className="space-y-4">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center gap-1 text-[13px] text-white/55 transition-colors hover:text-[#C5E7A5]"
                    >
                      {link.label}
                      <ArrowUpRight
                        size={12}
                        className="opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Benefits strip */}

        <div className="grid grid-cols-1 gap-7 border-b border-white/15 py-10 sm:grid-cols-3 sm:gap-5">

          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <div
                key={benefit.title}
                className="flex items-center gap-4"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.07] text-[#C5E7A5]">
                  <Icon size={22} />
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-white">
                    {benefit.title}
                  </h4>

                  <p className="mt-1 text-xs text-white/50">
                    {benefit.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom section */}

        <div className="flex flex-col items-center justify-between gap-5 pt-8 text-center sm:flex-row sm:text-left">

          <p className="text-xs text-white/45">
            © {new Date().getFullYear()} GreenBasket. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-white/50">
            <Link
              href="/privacy"
              className="transition-colors hover:text-[#C5E7A5]"
            >
              Privacy Policy
            </Link>

            <Link
              href="/terms"
              className="transition-colors hover:text-[#C5E7A5]"
            >
              Terms & Conditions
            </Link>

            <Link
              href="/contact"
              className="transition-colors hover:text-[#C5E7A5]"
            >
              Contact
            </Link>
          </div>

          <p className="flex items-center gap-1.5 text-xs text-white/45">
            Made with
            <Heart size={13} className="fill-[#C5E7A5] text-[#C5E7A5]" />
            for a fresher life.
          </p>
        </div>
      </div>
    </footer>
  );
}
