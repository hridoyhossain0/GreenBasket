"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  History,
  Loader2,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  ShoppingBag,
  Store,
  UserRound,
  X,
} from "lucide-react";

import { ApiError, apiFetch, getErrorMessage, type PaginationMeta } from "@/lib/api";
import { formatMinor } from "@/lib/products";
import { toast } from "@/lib/toast";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
  formatDate,
  managerNextStatuses,
  normalizeManagerOrder,
  type ManagerOrder,
} from "./manager-types";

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

function OrderDetailModal({
  order,
  loading,
  error,
  onClose,
  onRefresh,
  onOrderUpdated,
}: {
  order: ManagerOrder;
  loading: boolean;
  error: string;
  onClose: () => void;
  onRefresh: () => void;
  onOrderUpdated: (order: ManagerOrder) => void;
}) {
  const [note, setNote] = useState("");
  const [transitionBusy, setTransitionBusy] = useState<string | null>(null);
  const allowedNext = managerNextStatuses(order);

  async function transition(nextStatus: string) {
    const trimmedNote = note.trim();
    if (trimmedNote.length > 500) {
      toast("Status note must be 500 characters or fewer.", "error");
      return;
    }

    if (nextStatus === "CANCELLED" || nextStatus === "REJECTED") {
      const confirmed = window.confirm(
        `Move order ${order.orderNumber} to ${ORDER_STATUS_LABELS[nextStatus] ?? nextStatus}? This cannot be undone.`,
      );
      if (!confirmed) return;
    } else if (nextStatus === "DELIVERED") {
      const confirmed = window.confirm(
        `Mark order ${order.orderNumber} as delivered?${
          order.paymentMethod === "COD" ? " COD payment will be recorded as paid." : ""
        }`,
      );
      if (!confirmed) return;
    }

    setTransitionBusy(nextStatus);
    try {
      const { data } = await apiFetch<unknown>(
        `/manager/orders/${encodeURIComponent(order.id)}/status`,
        {
          method: "PATCH",
          auth: true,
          body: JSON.stringify({
            status: nextStatus,
            ...(trimmedNote ? { note: trimmedNote } : {}),
          }),
        },
      );
      const updated = normalizeManagerOrder(data);
      setNote("");
      onOrderUpdated(updated);
      toast(
        `Order ${updated.orderNumber} moved to ${ORDER_STATUS_LABELS[updated.status] ?? updated.status}.`,
        "success",
      );
    } catch (err) {
      toast(getErrorMessage(err, "Could not update the order status."), "error");
    } finally {
      setTransitionBusy(null);
    }
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 overflow-y-auto bg-[#102018]/45 px-4 py-6 backdrop-blur-[2px] sm:py-10"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !transitionBusy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-order-detail-title"
        className="mx-auto w-full max-w-4xl rounded-3xl border border-[#dce8d9] bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#edf2ea] px-5 py-5 sm:px-7">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#6d9a68]">
              Order details
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h2
                id="manager-order-detail-title"
                className="text-xl font-black tracking-tight text-[#203b27]"
              >
                {order.orderNumber || order.id}
              </h2>
              <StatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-xs text-[#829084]">
              Placed {formatDate(order.createdAt)} · {order.items.length} line item
              {order.items.length === 1 ? "" : "s"} · Total {formatMinor(order.totalMinor)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh order details"
              title="Refresh order details"
              className="grid h-10 w-10 place-items-center rounded-full border border-[#e1ebe0] text-[#5d7662] transition hover:bg-[#f2f7ef] disabled:opacity-40"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={Boolean(transitionBusy)}
              aria-label="Close order details"
              className="grid h-10 w-10 place-items-center rounded-full border border-[#e1ebe0] text-[#5d7662] transition hover:bg-[#f2f7ef] disabled:opacity-40"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="space-y-5 px-5 py-6 sm:px-7">
          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-[#f0d8d2] bg-[#fff8f6] px-4 py-3 text-xs font-semibold text-[#8a4b41]">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#e6ede2] bg-[#fbfdf9] p-4">
              <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                <UserRound size={14} /> Customer & delivery
              </h3>
              <div className="mt-3 space-y-2 text-sm text-[#33513a]">
                <p className="flex items-center justify-between gap-4">
                  <span className="text-xs text-[#829084]">Customer</span>
                  <span className="text-right font-bold">
                    {order.delivery.customerName || order.customerName || "—"}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5 text-xs text-[#829084]">
                    <Phone size={12} /> Contact
                  </span>
                  <span className="text-right font-semibold">
                    {order.delivery.contactNumber || "—"}
                  </span>
                </p>
                <p className="flex items-start justify-between gap-4">
                  <span className="flex items-center gap-1.5 text-xs text-[#829084]">
                    <MapPin size={12} /> Address
                  </span>
                  <span className="max-w-[70%] text-right text-xs leading-5 font-semibold">
                    {order.delivery.address || "—"}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-4 border-t border-[#e8efe5] pt-2">
                  <span className="text-xs text-[#829084]">Customer ID</span>
                  <span className="truncate font-mono text-[10px] text-[#6c7f6e]">
                    {order.customerId}
                  </span>
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-[#e6ede2] bg-[#fbfdf9] p-4">
              <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                <ShoppingBag size={14} /> Payment summary
              </h3>
              <div className="mt-3 space-y-2 text-sm text-[#33513a]">
                <p className="flex items-center justify-between gap-4">
                  <span className="text-xs text-[#829084]">Payment method</span>
                  <span className="font-bold">{order.paymentMethod || "—"}</span>
                </p>
                <p className="flex items-center justify-between gap-4">
                  <span className="text-xs text-[#829084]">Payment status</span>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                      PAYMENT_STATUS_STYLES[order.paymentStatus] ??
                      "bg-[#eef1ec] text-[#5e6b60]"
                    }`}
                  >
                    {order.paymentStatus}
                  </span>
                </p>
                <div className="space-y-1.5 border-t border-[#e8efe5] pt-2 text-xs">
                  <p className="flex justify-between">
                    <span className="text-[#829084]">Subtotal</span>
                    <span className="font-semibold">{formatMinor(order.subtotalMinor)}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-[#829084]">Discount</span>
                    <span className="font-semibold">−{formatMinor(order.discountMinor)}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-[#829084]">Delivery fee</span>
                    <span className="font-semibold">{formatMinor(order.deliveryFeeMinor)}</span>
                  </p>
                  <p className="flex justify-between border-t border-[#e8efe5] pt-2 text-sm font-black text-[#214b2b]">
                    <span>Total</span>
                    <span>{formatMinor(order.totalMinor)}</span>
                  </p>
                </div>
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-[#e6ede2] p-4">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
              <Package size={14} /> Items
            </h3>
            {order.items.length === 0 ? (
              <p className="mt-4 text-sm text-[#829084]">No line items are recorded for this order.</p>
            ) : (
              <div className="mt-3 divide-y divide-[#eef3eb]">
                {order.items.map((item, index) => (
                  <div
                    key={`${item.productId}-${index}`}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#e2ebe0] bg-[#f5f9f2]">
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package size={18} className="text-[#8ba78f]" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-[#203b27]">{item.productName}</p>
                        <p className="text-xs text-[#829084]">
                          {item.quantity} × {formatMinor(item.unitPriceMinor)} / {item.unit}
                          {item.discountMinor > 0
                            ? ` · discount ${formatMinor(item.discountMinor)}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <span className="font-extrabold text-[#245d31]">
                      {formatMinor(item.lineTotalMinor)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#e6ede2] p-4">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
              <History size={14} /> Update order status
            </h3>
            {allowedNext.length === 0 ? (
              <p className="mt-3 text-sm text-[#829084]">
                No further status actions are available for this order state.
              </p>
            ) : (
              <>
                <label className="mt-3 block">
                  <span className="mb-1.5 block text-[11px] font-bold text-[#7d8f80]">
                    Optional note (max 500 characters)
                  </span>
                  <textarea
                    value={note}
                    maxLength={500}
                    rows={2}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Optional note recorded in status history"
                    className="w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 py-2 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white"
                  />
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {allowedNext.map((nextStatus) => {
                    const destructive = nextStatus === "CANCELLED" || nextStatus === "REJECTED";
                    const busy = transitionBusy === nextStatus;
                    return (
                      <button
                        key={nextStatus}
                        type="button"
                        disabled={Boolean(transitionBusy)}
                        onClick={() => void transition(nextStatus)}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          destructive
                            ? "border border-[#f0d2cc] bg-[#fff8f6] text-[#a14137] hover:bg-[#fbeae6]"
                            : "bg-[#28733a] text-white hover:bg-[#1e5a2d]"
                        }`}
                      >
                        {busy ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                        {nextStatus === "CONFIRMED"
                          ? "Confirm order"
                          : nextStatus === "DELIVERED"
                            ? "Mark delivered"
                            : `Move to ${ORDER_STATUS_LABELS[nextStatus] ?? nextStatus}`}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <section className="rounded-2xl border border-[#e6ede2] p-4">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
              <Clock3 size={14} /> Status history
            </h3>
            {order.statusHistory.length === 0 ? (
              <p className="mt-3 text-sm text-[#829084]">No status history recorded.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {order.statusHistory.map((entry, index) => (
                  <li key={`${entry.status}-${entry.changedAt}-${index}`} className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#548B5D]" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#274635]">
                        {ORDER_STATUS_LABELS[entry.status] ?? entry.status}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#829084]">
                        {formatDate(entry.changedAt)}
                        {entry.changedBy ? ` · ${entry.changedBy}` : ""}
                      </p>
                      {entry.note && (
                        <p className="mt-1 rounded-lg bg-[#f5f9f2] px-2.5 py-1.5 text-xs text-[#4e6352]">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="flex justify-end border-t border-[#edf2ea] pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={Boolean(transitionBusy)}
              className="inline-flex h-11 items-center justify-center rounded-full border border-[#dce8d9] px-6 text-xs font-extrabold text-[#58715a] transition hover:bg-[#f2f7ef] disabled:opacity-50"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ManagerOrdersPanel() {
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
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
  const [selectedOrder, setSelectedOrder] = useState<ManagerOrder | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailReloadKey, setDetailReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (statusFilter) params.set("status", statusFilter);

    apiFetch<unknown[]>(`/manager/orders?${params.toString()}`, { auth: true })
      .then(({ data, meta: responseMeta }) => {
        if (cancelled) return;
        const items = (Array.isArray(data) ? data : []).map(normalizeManagerOrder);
        setOrders(items);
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

  const selectedOrderId = selectedOrder?.id ?? null;

  useEffect(() => {
    if (!selectedOrderId) return;
    let cancelled = false;
    apiFetch<unknown>(`/orders/${encodeURIComponent(selectedOrderId)}`, { auth: true })
      .then(({ data }) => {
        if (cancelled) return;
        setSelectedOrder(normalizeManagerOrder(data));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setDetailError(getErrorMessage(err, "Could not refresh order details."));
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedOrderId, detailReloadKey]);

  function handleOrderUpdated(updated: ManagerOrder) {
    setSelectedOrder(updated);
    setOrders((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  const totalPages = Math.max(1, meta.totalPages);
  const storeUnavailable =
    error?.code === "NO_STORE_ASSIGNED" || error?.code === "STORE_STATUS_INVALID";
  const hasFilter = Boolean(statusFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Store orders</h2>
          <p className="mt-1 text-sm text-[#829084]">
            View orders for your assigned store, inspect customer details, and update permitted
            lifecycle statuses.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="manager-order-status-filter">
            Filter orders by status
          </label>
          <select
            id="manager-order-status-filter"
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
              className="h-24 animate-pulse rounded-3xl border border-[#e6ede2] bg-white"
            />
          ))}
        </div>
      ) : storeUnavailable ? (
        <div className="rounded-3xl border border-[#f1e1c8] bg-[#fffaf1] p-8 text-center">
          <Store size={30} className="mx-auto mb-3 text-[#a57936]" />
          <h3 className="font-extrabold text-[#5c461f]">
            {error?.code === "NO_STORE_ASSIGNED"
              ? "No store assigned"
              : "Your store is currently inactive"}
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#8b7548]">
            {error?.code === "NO_STORE_ASSIGNED"
              ? "Order management requires an assigned active store. Contact an administrator to assign your store."
              : "Order management is unavailable until your assigned store is reactivated."}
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
      ) : error ? (
        <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
          <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
          <h3 className="font-extrabold text-[#693c35]">Could not load orders</h3>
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
            {hasFilter ? "No orders match this status" : "No store orders yet"}
          </h3>
          <p className="mt-2 text-sm text-[#829084]">
            {hasFilter
              ? "Choose another status filter to see more orders."
              : "Customer orders placed for your store will appear here."}
          </p>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage(1);
                setStatusFilter("");
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-5 py-2.5 text-xs font-bold text-[#2c6b3c]"
            >
              Clear filter
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#e6ede2] bg-white shadow-[0_8px_30px_rgba(25,55,31,.04)]">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[#f5f9f2] text-[10px] font-extrabold uppercase tracking-[.12em] text-[#718474]">
                <tr>
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Items</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3eb]">
                {orders.map((order) => (
                  <tr key={order.id} className="align-top hover:bg-[#fbfdf9]">
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="block font-extrabold text-[#203b27]">
                        {order.orderNumber || order.id}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-[#93a094]">
                        {order.id}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="block font-semibold text-[#33513a]">
                        {order.customerName || order.delivery.customerName || "—"}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#7b8c7d]">
                        {order.delivery.contactNumber || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs font-semibold text-[#58715a]">
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)} unit
                      {order.items.reduce((sum, item) => sum + item.quantity, 0) === 1 ? "" : "s"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-extrabold text-[#245d31]">
                      {formatMinor(order.totalMinor)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="block text-xs font-bold text-[#33513a]">
                        {order.paymentMethod || "—"}
                      </span>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                          PAYMENT_STATUS_STYLES[order.paymentStatus] ??
                          "bg-[#eef1ec] text-[#5e6b60]"
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-[#6f816f]">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(order);
                          setDetailError("");
                          setDetailLoading(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e4d2] bg-white px-4 py-2 text-xs font-extrabold text-[#2c6b3c] transition hover:bg-[#eff7ec]"
                      >
                        View details <ArrowRight size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          loading={detailLoading}
          error={detailError}
          onClose={() => setSelectedOrder(null)}
          onRefresh={() => {
            setDetailLoading(true);
            setDetailError("");
            setDetailReloadKey((key) => key + 1);
          }}
          onOrderUpdated={handleOrderUpdated}
        />
      )}
    </div>
  );
}
