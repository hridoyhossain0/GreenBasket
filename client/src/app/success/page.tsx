"use client";

import { Suspense } from "react";
import { Loader2 } from "lucide-react";

import PaymentResultPage from "@/components/payments/payment-result";

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
          <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
            <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading payment
            result...
          </div>
        </main>
      }
    >
      <PaymentResultPage outcome="success" />
    </Suspense>
  );
}
