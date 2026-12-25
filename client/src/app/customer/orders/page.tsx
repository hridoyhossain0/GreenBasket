"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";

import { ApiError, apiFetch, getErrorMessage, type PaginationMeta } from "@/lib/api";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_STYLES,
  formatDate,
  normalizeOrder,
  paymentMethodLabel,
  type Order,
} from "@/lib/orders";
import { formatMinor } from "@/lib/products";

const PAGE_SIZE = 8;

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

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_SIZE,
    totalItems: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (statusFilter) params.set("status", statusFilter);

    apiFetch<unknown[]>(`/orders/me?${params.toString()}`, { auth: true })
      .then(({ data, meta: responseMeta }) => {
        if (cancelled) return;
        const items = (Array.isArray(data) ? data : []).map(normalizeOrder);
        const nextMeta = responseMeta ?? {
          page,
          limit: PAGE_SIZE,
          totalItems: items.length,
          totalPages: Math.max(1, Math.ceil(items.length / PAGE_SIZE)),
        };
        if (nextMeta.totalPages > 0 && page > nextMeta.totalPages) {
          setPage(nextMeta.totalPages);
          return;
        }
        setOrders(items);
        setMeta(nextMeta);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setOrders([]);
        setError(
          err instanceof ApiError
            ? err
            : new ApiError(500, "UNKNOWN", getErrorMessage(err, "Unable to load orders.")),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, statusFilter, reloadKey]);

  const totalPages = Math.max(1, meta.totalPages);
  const hasFilter = Boolean(statusFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight">My orders</h2>
          <p className="mt-1 text-sm text-[#829084]">
            Browse your order history, filter by status and open an order to track its live
            progress.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="customer-order-status-filter">
            Filter orders by status
          </label>
          <select
            id="customer-order-status-filter"
            value={statusFilter}
            onChange={(event) => {
              setLoading(true);
              setPage(1);
              setStatusFilter(event.target.value);
            }}
            className="h-10 rounded-full border border-[#d6e4d2] bg-white px-4 text-xs font-bold text-[#2c6b3c] outline-none focus:border-[#548B5D]"
          >
            <option value="">All statuses</option>
            {ORDER_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {ORDER_STATUS_LABELS[status] ?? status}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setReloadKey((key) => key + 1);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-4 py-2.5 text-xs font-bold text-[#2c6b3c] transition hover:bg-[#f2f8ef]"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-3xl border border-[#e6ede2] bg-white"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
          <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
          <h3 className="font-extrabold text-[#693c35]">Could not load your orders</h3>
          <p className="mt-2 text-sm text-[#92665e]">{getErrorMessage(error)}</p>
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
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-14 text-center">
          <ShoppingBag size={32} className="mx-auto mb-3 text-[#80a681]" />
          <h3 className="font-extrabold">
            {hasFilter ? "No orders match this status" : "No orders yet"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#829084]">
            {hasFilter
              ? "Choose another status filter to see more of your order history."
              : "Add fresh groceries to your cart and place your first order to see it here."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasFilter && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage(1);
                  setStatusFilter("");
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-5 py-2.5 text-xs font-bold text-[#2c6b3c]"
              >
                Clear filter
              </button>
            )}
            {!hasFilter && (
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-2.5 text-xs font-bold text-white"
              >
                Browse products <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-3">
          {orders.map((order) => {
            const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
            const previewNames = order.items
              .slice(0, 2)
              .map((item) => item.productName)
              .join(", ");
            return (
              <Link
                key={order.id}
                href={`/customer/orders/${encodeURIComponent(order.id)}`}
                className="group rounded-3xl border border-[#e6ede2] bg-white p-4 shadow-[0_8px_30px_rgba(25,55,31,.03)] transition hover:border-[#b9d4b4] hover:shadow-[0_10px_34px_rgba(25,55,31,.07)] sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="text-base font-black text-[#203b27] group-hover:text-[#28733a]">
                        {order.orderNumber || order.id}
                      </p>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="mt-1.5 text-xs text-[#7b8c7d]">
                      Placed {formatDate(order.createdAt)}
                      {order.storeName ? ` · ${order.storeName}` : ""} · {itemCount} item
                      {itemCount === 1 ? "" : "s"}
                    </p>
                    {previewNames && (
                      <p className="mt-1 truncate text-xs font-semibold text-[#58715a]">
                        {previewNames}
                        {order.items.length > 2 ? ` +${order.items.length - 2} more` : ""}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
                    <div className="text-left lg:text-right">
                      <p className="text-base font-black text-[#245d31]">
                        {formatMinor(order.totalMinor)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#829084]">
                        {paymentMethodLabel(order.paymentMethod)}
                      </p>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                          PAYMENT_STATUS_STYLES[order.paymentStatus] ??
                          "bg-[#eef1ec] text-[#5e6b60]"
                        }`}
                      >
                        {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e4d2] bg-white px-4 py-2 text-xs font-extrabold text-[#2c6b3c] transition group-hover:bg-[#eff7ec]">
                      View details <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
          <p className="text-xs text-[#829084]">
            Page {meta.page} of {totalPages} · {meta.totalItems.toLocaleString()} order
            {meta.totalItems === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                setPage((current) => Math.max(1, current - 1));
              }}
              aria-label="Previous page"
              className="grid h-10 w-10 place-items-center rounded-full border border-[#dce8d9] bg-white text-[#347540] disabled:opacity-35"
            >
              <ArrowLeft size={17} />
            </button>
            <span className="min-w-20 text-center text-sm font-bold text-[#38543c]">
              {meta.page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => {
                setLoading(true);
                setPage((current) => current + 1);
              }}
              aria-label="Next page"
              className="grid h-10 w-10 place-items-center rounded-full border border-[#dce8d9] bg-white text-[#347540] disabled:opacity-35"
            >
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
