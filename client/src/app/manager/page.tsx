"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  LayoutDashboard,
  Leaf,
  Loader2,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  X,
} from "lucide-react";

import { apiFetch, getErrorMessage } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole, roleLabel, signInHref } from "@/lib/auth-helpers";
import { toast } from "@/lib/toast";
import ManagerOverviewPanel, { type ManagerTab } from "./overview-panel";
import ManagerProductsPanel from "./products-panel";
import ManagerOrdersPanel from "./orders-panel";
import ManagerProfilePanel from "./profile-panel";

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  status: string;
  assignedStoreId: string | null;
}

const TABS: Array<{ id: ManagerTab; label: string; icon: typeof LayoutDashboard; hint: string }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, hint: "Store metrics" },
  { id: "products", label: "My Store Products", icon: Package, hint: "Add & manage products" },
  { id: "orders", label: "Orders", icon: ShoppingBag, hint: "Fulfil customer orders" },
  { id: "profile", label: "Profile", icon: UserRound, hint: "Your account" },
];

function TabButton({
  tab,
  active,
  onClick,
}: {
  tab: (typeof TABS)[number];
  active: boolean;
  onClick: () => void;
}) {
  const Icon = tab.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
        active
          ? "bg-[#214F34] text-white shadow-[0_10px_24px_rgba(33,79,52,.22)]"
          : "text-[#3f5a46] hover:bg-[#edf5ea]"
      }`}
      aria-current={active ? "page" : undefined}
    >
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
          active ? "bg-white/15 text-white" : "bg-[#edf5ea] text-[#3f7048]"
        }`}
      >
        <Icon size={18} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-extrabold">{tab.label}</span>
        <span className={`block text-[11px] ${active ? "text-white/75" : "text-[#829084]"}`}>
          {tab.hint}
        </span>
      </span>
    </button>
  );
}

export default function ManagerDashboardPage() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { data: session, isPending } = authClient.useSession();
  const sessionUser = session?.user as { id?: string; role?: string; name?: string } | undefined;
  const role = sessionUser?.role;

  const [activeTab, setActiveTab] = useState<ManagerTab>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [profileError, setProfileError] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    if (!sessionUser?.id) {
      router.replace(signInHref("/manager"));
      return;
    }
    if (role !== "STORE_MANAGER") {
      router.replace(dashboardForRole(role));
    }
  }, [isPending, sessionUser?.id, role, router]);

  const loadProfile = useCallback(async (userId: string) => {
    setProfileLoading(true);
    try {
      const { data } = await apiFetch<ProfileUser>("/users/me", { auth: true });
      setProfile(data);
      setProfileError("");
      loadedFor.current = userId;
    } catch (err) {
      setProfileError(getErrorMessage(err, "Unable to load your profile."));
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isPending || role !== "STORE_MANAGER" || !sessionUser?.id) return;
    if (loadedFor.current === sessionUser.id) return;
    void loadProfile(sessionUser.id);
  }, [isPending, role, sessionUser?.id, loadProfile]);

  const displayName = useMemo(
    () => profile?.name || sessionUser?.name || "Store Manager",
    [profile?.name, sessionUser?.name],
  );

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      toast("Signed out successfully.", "success");
      router.push("/");
      router.refresh();
    } catch {
      toast("Could not sign out. Please try again.", "error");
    } finally {
      setSigningOut(false);
    }
  }

  function openTab(tab: ManagerTab) {
    setActiveTab(tab);
    setMobileNavOpen(false);
  }

  if (isPending) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
          <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading dashboard...
        </div>
      </main>
    );
  }

  if (!sessionUser) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="text-center">
          <p className="text-sm font-bold text-[#58715a]">Redirecting to sign in...</p>
          <Link href={signInHref("/manager")} className="mt-3 inline-block text-sm font-bold text-[#28733a] underline">
            Continue
          </Link>
        </div>
      </main>
    );
  }

  if (role !== "STORE_MANAGER") {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#e6ede2] bg-white p-8 text-center shadow-sm">
          <AlertCircle size={34} className="mx-auto mb-3 text-[#b45b4c]" />
          <h1 className="font-[family:var(--font-display)] text-2xl font-bold text-[#1f3d28]">
            Store Manager access only
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#6b7d6d]">
            This dashboard is for Store Manager accounts. You are signed in as{" "}
            <span className="font-semibold">{roleLabel(role)}</span>.
          </p>
          <Link
            href={dashboardForRole(role)}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
          >
            Go to your dashboard <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const activeMeta = TABS.find((tab) => tab.id === activeTab) ?? TABS[0];

  return (
    <main className="min-h-screen bg-[#f7faf5] text-[#1f3d28]">
      <div className="border-b border-[#e3ebe0] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((value) => !value)}
              className="inline-grid h-10 w-10 place-items-center rounded-xl border border-[#dce8d9] bg-white text-[#2c6b3c] lg:hidden"
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#28733a] text-white">
                <Leaf size={20} />
              </span>
              <span className="font-[family:var(--font-display)] text-xl font-extrabold tracking-tight">
                Green<span className="text-[#6a9e3f]">Basket</span>
              </span>
            </Link>
            <span className="hidden rounded-full bg-[#eaf5e5] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[.18em] text-[#2f6b32] sm:inline-flex">
              Store Manager
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-bold text-[#5c7260] hover:text-[#28733a] sm:inline-flex"
            >
              <ArrowLeft size={14} /> Storefront
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-2 rounded-full border border-[#eadedd] bg-white px-4 py-2 text-xs font-bold text-[#8a4a44] transition hover:bg-[#fff7f6] disabled:opacity-60"
            >
              {signingOut ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
              Sign out
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1500px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:py-8">
        <aside className={`${mobileNavOpen ? "block" : "hidden"} h-fit lg:sticky lg:top-6 lg:block`}>
          <div className="rounded-3xl border border-[#e6ede2] bg-white p-4 shadow-[0_8px_30px_rgba(25,55,31,.04)]">
            <div className="mb-4 flex items-center gap-3 rounded-2xl bg-[#f6faf4] p-4">
              {profile?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.image} alt="" className="h-12 w-12 rounded-full object-cover ring-2 ring-[#dcebd6]" />
              ) : (
                <span className="grid h-12 w-12 place-items-center rounded-full bg-[#dfeede] text-[#2f6b32]">
                  <UserRound size={22} />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-[#203b27]">{displayName}</p>
                <p className="truncate text-[11px] text-[#7b8c7d]">{profile?.email || sessionUser.id}</p>
                <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#5f8a52]">
                  <ShieldCheck size={11} /> Store Manager access
                </p>
              </div>
            </div>

            {profileError && (
              <div className="mb-4 rounded-2xl border border-[#f0d8d2] bg-[#fff8f6] p-3 text-xs text-[#8c4e44]">
                <p>{profileError}</p>
                <button
                  type="button"
                  onClick={() => sessionUser.id && void loadProfile(sessionUser.id)}
                  className="mt-2 inline-flex items-center gap-1 font-bold underline"
                >
                  <RefreshCw size={12} /> Retry
                </button>
              </div>
            )}

            <nav className="space-y-2" aria-label="Manager dashboard sections">
              {TABS.map((tab) => (
                <TabButton key={tab.id} tab={tab} active={activeTab === tab.id} onClick={() => openTab(tab.id)} />
              ))}
            </nav>

            <div className="mt-4 rounded-2xl border border-[#e7eee4] bg-[#fbfdf9] p-4 text-[11px] leading-5 text-[#708272]">
              <p className="flex items-center gap-2 font-extrabold uppercase tracking-wide text-[#557058]">
                <Store size={13} /> Assigned store only
              </p>
              <p className="mt-1.5">
                You can manage products and orders for your assigned store only. Store assignment is controlled by an Admin.
              </p>
            </div>
          </div>
        </aside>

        <section className="min-w-0">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[.22em] text-[#6d8b5f]">Store Manager dashboard</p>
              <h1 className="mt-1 font-[family:var(--font-display)] text-3xl font-bold tracking-tight text-[#183221] sm:text-4xl">
                {activeMeta.label}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#708272]">
                {activeTab === "overview" && "Track your assigned store, inventory health, orders, and sales from live data."}
                {activeTab === "products" && "Add, edit, publish, and archive products for your assigned store."}
                {activeTab === "orders" && "Review incoming orders and move them through the allowed fulfillment lifecycle."}
                {activeTab === "profile" && "Manage your personal account details. Store assignment is read-only."}
              </p>
            </div>
            {profileLoading && (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#7b8c7d]">
                <Loader2 size={14} className="animate-spin" /> Syncing profile...
              </span>
            )}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {activeTab === "overview" && <ManagerOverviewPanel onOpenTab={openTab} />}
              {activeTab === "products" && <ManagerProductsPanel />}
              {activeTab === "orders" && <ManagerOrdersPanel />}
              {activeTab === "profile" && <ManagerProfilePanel onSaved={() => sessionUser.id && void loadProfile(sessionUser.id)} />}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </main>
  );
}
