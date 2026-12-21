
import Link from "next/link";
import { Leaf } from "lucide-react";

interface GreenBasketLogoProps {
  light?: boolean;
  compact?: boolean;
  className?: string;
}

export function GreenBasketLogo({
  light = false,
  compact = false,
  className = "",
}: GreenBasketLogoProps) {
  return (
    <Link
      href="/"
      aria-label="GreenBasket homepage"
      className={`group inline-flex w-fit items-center gap-3 ${className}`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#C5E7A5] text-[#173E2C] shadow-sm transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
        <Leaf size={25} strokeWidth={2.4} />
      </span>

      {!compact && (
        <span className="flex flex-col">
          <span
            className={`text-[21px] font-extrabold leading-none tracking-[-1px] ${
              light ? "text-white" : "text-[#173E2C]"
            }`}
          >
            GreenBasket
            <span className="text-[#70A65B]">.</span>
          </span>

          <span
            className={`mt-1.5 text-[9px] font-bold uppercase tracking-[2.5px] ${
              light ? "text-white/60" : "text-[#819080]"
            }`}
          >
            Freshness delivered
          </span>
        </span>
      )}
    </Link>
  );
}
