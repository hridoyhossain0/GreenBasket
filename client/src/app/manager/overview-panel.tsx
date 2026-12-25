"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock3,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  TriangleAlert,
} from "lucide-react";

import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import { formatMinor } from "@/lib/products";
import { fetchManagerStore } from "./manager-types";

export type ManagerTab = "overview" | "products" | "orders" | "profile";

interface ManagerOverview {
  storeId: string;
  totalProducts: number;
  availableProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalSalesMinor: number;
}

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "green",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: typeof Package;
  tone?: "green" | "amber" | "blue" | "rose";
}) {
  const toneStyles = {
    green: "bg-[#eaf5e5] text-[#2f6b32]",
    amber: "bg-[#fdf1d7] text-[#8a6a1f]",
    blue: "bg-[#e8f0fa] text-[#345a86]",
    rose: "bg-[#fae9e5] text-[#a14b3f]",
  } as const;

  return (
    <div className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[.12em] text-[#7d8f80]">{label}</p>
        <span className={`grid h-10 w-10 place-items-center rounded-2xl ${toneStyles[tone]}`}>
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-black tracking-tight text-[#1f3d28]">{value}</p>
      {hint && <p className="mt-1 text-xs text-[#8b9c8d]">{hint}</p>}
    </div>
  );
}

export default function ManagerOverviewPanel({
  onOpenTab,
}: {
  onOpenTab: (tab: ManagerTab) => void;
}) {
  const [overview, setOverview] = useState<ManagerOverview | null>(null);
  const [storeName, setStoreName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    apiFetch<ManagerOverview>("/manager/overview", { auth: true })
      .then(async ({ data }) => {
        if (cancelled) return;
        setOverview(data);
        setError(null);
        try {
          const store = await fetchManagerStore();
          if (!cancelled) setStoreName(store.name);
        } catch {
          if (!cancelled) setStoreName("");
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setOverview(null);
        setError(
          err instanceof ApiError
            ? err
            : new ApiError(500, "UNKNOWN", getErrorMessage(err, "Unable to load store overview.")),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse rounded-3xl border border-[#e6ede2] bg-white"
          />
        ))}
      </div>
    );
  }

  if (error?.code === "NO_STORE_ASSIGNED" || error?.code === "STORE_STATUS_INVALID") {
    const unassigned = error.code === "NO_STORE_ASSIGNED";
    return (
      <div className="rounded-3xl border border-[#f1e1c8] bg-[#fffaf1] p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#fbedd5] text-[#9a6a24]">
          {unassigned ? <TriangleAlert size={26} /> : <Store size={26} />}
        </span>
        <h2 className="mt-4 text-xl font-black text-[#5c461f]">
          {unassigned ? "No store assigned" : "Your store is currently inactive"}
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#8b7548]">
          {unassigned
            ? "Your Store Manager account is active, but no active store has been assigned to you yet. Product, inventory and order operations are unavailable until an administrator assigns your store. Your profile remains accessible."
            : "The store assigned to you is inactive. Store operations are unavailable until an administrator reactivates it. Your profile remains accessible."}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#e4d2b5] bg-white px-5 py-2.5 text-xs font-bold text-[#7a5a23]"
        >
          <RefreshCw size={14} /> Check again
        </button>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
        <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
        <h3 className="font-extrabold text-[#693c35]">Overview unavailable</h3>
        <p className="mt-2 text-sm text-[#92665e]">{error ? getErrorMessage(error) : "Please try again."}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
        >
          <RefreshCw size={15} /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight">
            {storeName ? `${storeName} overview` : "Store overview"}
          </h2>
          <p className="mt-1 text-sm text-[#829084]">
            Live inventory, order and delivered-sales metrics for your assigned store.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
          className="inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-4 py-2.5 text-xs font-bold text-[#2c6b3c] transition hover:bg-[#f2f8ef]"
        >
          <RefreshCw size={14} /> Refresh metrics
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total products"
          value={overview.totalProducts.toLocaleString()}
          hint="Active catalogue items"
          icon={Package}
        />
        <MetricCard
          label="Available products"
          value={overview.availableProducts.toLocaleString()}
          hint="Above low-stock threshold"
          icon={CheckCircle2}
        />
        <MetricCard
          label="Low stock"
          value={overview.lowStockProducts.toLocaleString()}
          hint="At or below threshold"
          icon={Boxes}
          tone="amber"
        />
        <MetricCard
          label="Out of stock"
          value={overview.outOfStockProducts.toLocaleString()}
          hint="Zero units remaining"
          icon={TriangleAlert}
          tone="rose"
        />
        <MetricCard
          label="Total orders"
          value={overview.totalOrders.toLocaleString()}
          icon={ShoppingBag}
          tone="blue"
        />
        <MetricCard
          label="Pending orders"
          value={overview.pendingOrders.toLocaleString()}
          icon={Clock3}
          tone="amber"
        />
        <MetricCard
          label="Completed orders"
          value={overview.completedOrders.toLocaleString()}
          hint="Delivered orders"
          icon={CheckCircle2}
        />
        <MetricCard
          label="Total sales"
          value={formatMinor(overview.totalSalesMinor)}
          hint="Delivered orders only"
          icon={ShieldCheck}
          tone="blue"
        />
      </div>

      <div className="grid gap-4 rounded-3xl border border-[#dfead9] bg-[#f5faf2] p-5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onOpenTab("products")}
          className="flex items-center justify-between gap-4 rounded-2xl border border-[#dcebd6] bg-white px-5 py-4 text-left transition hover:border-[#9cc396] hover:shadow-sm"
        >
          <span>
            <span className="block text-sm font-extrabold text-[#214b2b]">
              Manage products & inventory
            </span>
            <span className="mt-0.5 block text-xs text-[#7b8e7d]">
              Add, edit, archive, update stock and availability
            </span>
          </span>
          <ArrowRight size={18} className="shrink-0 text-[#3d774a]" />
        </button>
        <button
          type="button"
          onClick={() => onOpenTab("orders")}
          className="flex items-center justify-between gap-4 rounded-2xl border border-[#dcebd6] bg-white px-5 py-4 text-left transition hover:border-[#9cc396] hover:shadow-sm"
        >
          <span>
            <span className="block text-sm font-extrabold text-[#214b2b]">Manage store orders</span>
            <span className="mt-0.5 block text-xs text-[#7b8e7d]">
              Review customer details and update permitted order statuses
            </span>
          </span>
          <ArrowRight size={18} className="shrink-0 text-[#3d774a]" />
        </button>
      </div>
    </div>
  );
}
