"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { dashboardForRole, isKnownRole, signInHref } from "@/lib/auth-helpers";

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [fallbackTried, setFallbackTried] = useState(false);

  useEffect(() => {
    if (isPending) return;
    const user = session?.user as { role?: string } | undefined;

    if (!user) {
      router.replace(signInHref("/dashboard"));
      return;
    }

    if (isKnownRole(user.role)) {
      router.replace(dashboardForRole(user.role));
      return;
    }

    // Session exists but role is missing (e.g. stale/local auth source). Ask the API (source of truth).
    if (fallbackTried) {
      router.replace("/customer");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const { data } = await apiFetch<{ role?: string }>("/users/me", { auth: true });
        if (cancelled) return;
        router.replace(dashboardForRole(data?.role));
      } catch {
        if (cancelled) return;
        // If we can't resolve role, fall back safely to customer dashboard (it will self-guard).
        router.replace("/customer");
      } finally {
        if (!cancelled) setFallbackTried(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isPending, session, router, fallbackTried]);

  return (
    <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
      <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
        <Loader2 size={20} className="animate-spin text-[#28733a]" />
        Redirecting to your dashboard...
      </div>
    </main>
  );
}
