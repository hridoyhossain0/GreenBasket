"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  ShoppingBag,
  ShoppingBasket,
  Truck,
  UserRound,
  XCircle,
} from "lucide-react";

import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  formatDate,
  normalizeOrder,
  type Order,
} from "@/lib/orders";
import { formatMinor } from "@/lib/products";

interface CustomerOverview {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  recentOrders: Order[];
}

function normalizeOverview(value: unknown): CustomerOverview {
  const row = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const recent = Array.isArray(row.recentOrders) ? row.recentOrders.map(normalizeOrder) : [];
  const readCount = (key: keyof CustomerOverview) => (typeof row[key] === "number" ? (row[key] as number) : 0);
  return {
    totalOrders: readCount("totalOrders"),
    pendingOrders: readCount("pendingOrders"),
    completedOrders: readCount("completedOrders"),
    cancelledOrders: readCount("cancelledOrders"),
    recentOrders: recent,
  };
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
        ORDER_STATUS_STYLES[status] ?? "bg-[#eef1ec] text-[#5e6b60]"
      }`}
    >
      {ORDER_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export default function CustomerDashboardPage() {
  const reducedMotion = useReducedMotion();
  const [overview, setOverview] = useState<CustomerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<unknown>("/customer/overview", { auth: true })
      .then(({ data }) => {
        if (cancelled) return;
        setOverview(normalizeOverview(data));
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setOverview(null);
        setError(
          err instanceof ApiError
            ? err
            : new ApiError(500, "UNKNOWN", getErrorMessage(err, "Unable to load dashboard.")),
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
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
        <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
        <h2 className="font-extrabold text-[#693c35]">Could not load your dashboard</h2>
        <p className="mt-2 text-sm text-[#92665e]">{getErrorMessage(error)}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadKey((k) => k + 1);
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
        >
          <RefreshCw size={15} /> Try again
        </button>
      </div>
    );
  }

  const metrics = [
    {
      label: "Total orders",
      value: overview.totalOrders.toLocaleString(),
      hint: "All your orders",
      icon: ShoppingBag,
      tone: "bg-[#eaf5e5] text-[#2f6b32]",
    },
    {
      label: "Pending",
      value: overview.pendingOrders.toLocaleString(),
      hint: "Awaiting confirmation",
      icon: Clock3,
      tone: "bg-[#fdf1d7] text-[#8a6a1f]",
    },
    {
      label: "Completed",
      value: overview.completedOrders.toLocaleString(),
      hint: "Delivered orders",
      icon: CheckCircle2,
      tone: "bg-[#e6f4df] text-[#2f6b32]",
    },
    {
      label: "Cancelled",
      value: overview.cancelledOrders.toLocaleString(),
      hint: "Cancelled or rejected",
      icon: XCircle,
      tone: "bg-[#fae9e5] text-[#a14b3f]",
    },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Welcome back</h2>
          <p className="mt-1 text-sm text-[#829084]">
            Your order activity at a glance. All numbers come from your real account data.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadKey((k) => k + 1);
          }}
          className="inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-4 py-2.5 text-xs font-bold text-[#2c6b3c] transition hover:bg-[#f2f8ef]"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <motion.div
              key={metric.label}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: reducedMotion ? 0 : index * 0.04 }}
              className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)]"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[.12em] text-[#7d8f80]">{metric.label}</p>
                <span className={`grid h-10 w-10 place-items-center rounded-2xl ${metric.tone}`}>
                  <Icon size={19} />
                </span>
              </div>
              <p className="mt-3 text-3xl font-black tracking-tight text-[#1f3d28]">{metric.value}</p>
              <p className="mt-1 text-xs text-[#8b9c8d]">{metric.hint}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Link
          href="/shop"
          className="group flex items-center justify-between gap-4 rounded-3xl border border-[#dcebd6] bg-[#f5faf2] px-5 py-5 transition hover:border-[#9cc396] hover:bg-white"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#eaf5e5] text-[#2f6b32]">
              <ShoppingBasket size={20} />
            </span>
            <div>
              <p className="text-sm font-extrabold text-[#214b2b]">Browse products</p>
              <p className="text-xs text-[#7b8e7d]">Find fresh groceries</p>
            </div>
          </div>
          <ArrowRight size={18} className="text-[#3d774a] transition group-hover:translate-x-0.5" />
        </Link>
        <Link
          href="/customer/orders"
          className="group flex items-center justify-between gap-4 rounded-3xl border border-[#dcebd6] bg-[#f5faf2] px-5 py-5 transition hover:border-[#9cc396] hover:bg-white"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8f0fa] text-[#345a86]">
              <Truck size={20} />
            </span>
            <div>
              <p className="text-sm font-extrabold text-[#214b2b]">My orders</p>
              <p className="text-xs text-[#7b8e7d]">Track and manage orders</p>
            </div>
          </div>
          <ArrowRight size={18} className="text-[#3d774a] transition group-hover:translate-x-0.5" />
        </Link>
        <Link
          href="/customer/profile"
          className="group flex items-center justify-between gap-4 rounded-3xl border border-[#dcebd6] bg-[#f5faf2] px-5 py-5 transition hover:border-[#9cc396] hover:bg-white"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#fdf1d7] text-[#8a6a1f]">
              <UserRound size={20} />
            </span>
            <div>
              <p className="text-sm font-extrabold text-[#214b2b]">My profile</p>
              <p className="text-xs text-[#7b8e7d]">Update your details</p>
            </div>
          </div>
          <ArrowRight size={18} className="text-[#3d774a] transition group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[#203b27]">Recent orders</h3>
            <p className="mt-0.5 text-xs text-[#829084]">Your latest orders and their live status.</p>
          </div>
          <Link
            href="/customer/orders"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#347540] hover:text-[#1e5a2d]"
          >
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {overview.recentOrders.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#d8e5d5] bg-[#fbfdf9] px-6 py-10 text-center">
            <ShoppingBag size={30} className="mx-auto mb-3 text-[#80a681]" />
            <p className="font-extrabold text-[#2a4330]">No orders yet</p>
            <p className="mt-1 text-sm text-[#829084]">Place your first order and it will appear here.</p>
            <Link
              href="/shop"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-2.5 text-xs font-bold text-white"
            >
              Start shopping <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#eef3eb]">
            {overview.recentOrders.map((order) => {
              const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
              return (
                <Link
                  key={order.id}
                  href={`/customer/orders/${encodeURIComponent(order.id)}`}
                  className="flex flex-col gap-3 py-4 transition hover:bg-[#fafcf8] sm:flex-row sm:items-center sm:justify-between sm:px-2 -mx-2 rounded-xl"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-black text-[#203b27]">{order.orderNumber || order.id}</p>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 text-xs text-[#7b8c7d]">
                      {formatDate(order.createdAt)}{order.storeName ? ` · ${order.storeName}` : ""} · {itemCount} item{itemCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <p className="text-sm font-black text-[#245d31]">{formatMinor(order.totalMinor)}</p>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#347540]">
                      Details <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
