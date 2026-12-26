"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

function RegisterRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo =
    searchParams.get("returnTo") ||
    searchParams.get("callbackURL") ||
    searchParams.get("redirect");

  useEffect(() => {
    const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
    router.replace(`/sign-up${query}`);
  }, [router, returnTo]);

  return (
    <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
      <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
        <Loader2 size={20} className="animate-spin text-[#28733a]" />
        Redirecting to registration...
      </div>
    </main>
  );
}

export default function RegisterRedirectPage() {
  return (
    <Suspense fallback={null}>
      <RegisterRedirect />
    </Suspense>
  );
}
