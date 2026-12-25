"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  History,
  Loader2,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  UserRound,
  XCircle,
} from "lucide-react";

import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  ORDER_TRACKING_STEPS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_STYLES,
  customerCanCancel,
  customerCancellationMessage,
  formatDate,
  normalizeOrder,
  paymentMethodLabel,
  type Order,
} from "@/lib/orders";
import { formatMinor } from "@/lib/products";
import { toast } from "@/lib/toast";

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

function actorLabel(order: Order, changedBy: string): string {
  if (!changedBy) return "System";
  if (changedBy === "SYSTEM") return "System";
  if (changedBy === order.customerId) return "You";
  return "Store team";
}

export default function CustomerOrderDetailsPage() {
  const params = useParams<{ orderId?: string }>();
  const orderId = params?.orderId ?? "";

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!orderId) return;

    apiFetch<unknown>(`/orders/${encodeURIComponent(orderId)}`, { auth: true })
      .then(({ data }) => {
        if (cancelled) return;
        setOrder(normalizeOrder(data));
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setOrder(null);
        setError(
          err instanceof ApiError
            ? err
            : new ApiError(500, "UNKNOWN", getErrorMessage(err, "Unable to load order details.")),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderId, reloadKey]);

  async function handleCancelOrder() {
    if (!order || cancelling) return;
    setCancelling(true);
    try {
      const { data } = await apiFetch<unknown>(
        `/orders/${encodeURIComponent(order.id)}/cancel`,
        {
          method: "POST",
          auth: true,
          body: JSON.stringify({}),
        },
      );
      setOrder(normalizeOrder(data));
      setConfirmCancel(false);
      toast("Order cancelled. Any reserved stock has been released.", "success");
    } catch (err) {
      setConfirmCancel(false);
      toast(getErrorMessage(err, "Could not cancel this order."), "error");
      // Refresh from the server so the UI reflects the authoritative order state.
      setReloadKey((key) => key + 1);
    } finally {
      setCancelling(false);
    }
  }

  if (!orderId) {
    return (
      <div className="space-y-4">
        <Link
          href="/customer/orders"
          className="inline-flex items-center gap-2 text-xs font-extrabold text-[#347540] hover:text-[#1e5a2d]"
        >
          <ArrowLeft size={15} /> Back to my orders
        </Link>
        <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
          <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
          <h2 className="font-extrabold text-[#693c35]">Order not found</h2>
          <p className="mt-2 text-sm text-[#92665e]">
            The order identifier is missing. Choose an order from your order history.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-12 w-48 animate-pulse rounded-full bg-[#eaf1e7]" />
        <div className="h-36 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-56 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
          <div className="h-56 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
        </div>
        <div className="h-52 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
      </div>
    );
  }

  if (error || !order) {
    const notFound =
      error?.status === 404 ||
      error?.code === "ORDER_ACCESS_DENIED" ||
      error?.code === "RESOURCE_NOT_FOUND";
    return (
      <div className="space-y-4">
        <Link
          href="/customer/orders"
          className="inline-flex items-center gap-2 text-xs font-extrabold text-[#347540] hover:text-[#1e5a2d]"
        >
          <ArrowLeft size={15} /> Back to my orders
        </Link>
        <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
          <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
          <h2 className="font-extrabold text-[#693c35]">
            {notFound ? "Order not found" : "Could not load order details"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#92665e]">
            {notFound
              ? "This order does not exist or is not available for your account."
              : getErrorMessage(error, "Please try again.")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {!notFound && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setReloadKey((key) => key + 1);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
              >
                <RefreshCw size={15} /> Try again
              </button>
            )}
            <Link
              href="/customer/orders"
              className="inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-5 py-3 text-sm font-bold text-[#2c6b3c]"
            >
              <ArrowLeft size={15} /> My orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const isTerminalCancellation = order.status === "CANCELLED" || order.status === "REJECTED";
  const currentStepIndex = ORDER_TRACKING_STEPS.findIndex(
    (step) => step.status === order.status,
  );
  const canCancel = customerCanCancel(order);
  const latestFirstHistory = [...order.statusHistory].reverse();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/customer/orders"
            className="inline-flex items-center gap-2 text-xs font-extrabold text-[#347540] hover:text-[#1e5a2d]"
          >
            <ArrowLeft size={15} /> Back to my orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-black tracking-tight">
              {order.orderNumber || order.id}
            </h2>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-[#829084]">
            Placed {formatDate(order.createdAt)}
            {order.storeName ? ` · ${order.storeName}` : ""} · {itemCount} item
            {itemCount === 1 ? "" : "s"} · Total {formatMinor(order.totalMinor)}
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
          <RefreshCw size={14} /> Refresh status
        </button>
      </div>

      {isTerminalCancellation && (
        <div className="flex items-start gap-3 rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] px-5 py-4">
          <XCircle size={20} className="mt-0.5 shrink-0 text-[#b45b4c]" />
          <div>
            <h3 className="text-sm font-extrabold text-[#693c35]">
              {order.status === "CANCELLED" ? "This order was cancelled" : "This order was rejected"}
            </h3>
            <p className="mt-1 text-xs leading-5 text-[#92665e]">
              {order.status === "CANCELLED"
                ? "No further delivery or payment action will be taken for this order. Any reserved stock has been released."
                : "The store could not fulfil this order. Please place a new order if you still need these items."}
              {order.cancelledAt ? ` Cancelled ${formatDate(order.cancelledAt)}.` : ""}
            </p>
          </div>
        </div>
      )}

      <section className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-black text-[#203b27]">
            <Truck size={17} className="text-[#3d774a]" /> Order tracking
          </h3>
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#829084]">
            <Clock3 size={13} /> Live status from the store
          </span>
        </div>

        {isTerminalCancellation ? (
          <p className="mt-4 rounded-2xl border border-[#e8efe5] bg-[#fbfdf9] px-4 py-3 text-xs leading-5 text-[#5e7161]">
            This order ended as {ORDER_STATUS_LABELS[order.status] ?? order.status}, so delivery
            tracking is not active. The full status history is shown below.
          </p>
        ) : (
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {ORDER_TRACKING_STEPS.map((step, index) => {
              const reached = currentStepIndex >= index;
              const current = currentStepIndex === index;
              const historyEntry = latestFirstHistory.find(
                (entry) => entry.status === step.status,
              );
              return (
                <li
                  key={step.status}
                  aria-current={current ? "step" : undefined}
                  className={`rounded-2xl border p-3.5 ${
                    current
                      ? "border-[#9cc396] bg-[#f1f8ee]"
                      : reached
                        ? "border-[#dce8d9] bg-[#fbfdf9]"
                        : "border-[#edf2ea] bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${
                        reached
                          ? "bg-[#28733a] text-white"
                          : "bg-[#eef2eb] text-[#8a9a8c]"
                      }`}
                    >
                      {reached ? <CheckCircle2 size={15} /> : index + 1}
                    </span>
                    <p
                      className={`text-xs font-extrabold ${
                        reached ? "text-[#214b2b]" : "text-[#829084]"
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                  <p className="mt-2 text-[11px] leading-4 text-[#7b8c7d]">{step.description}</p>
                  {historyEntry ? (
                    <p className="mt-1.5 text-[10px] font-semibold text-[#4e6352]">
                      {formatDate(historyEntry.changedAt)}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-black text-[#203b27]">
            <MapPin size={17} className="text-[#3d774a]" /> Delivery information
          </h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start justify-between gap-4">
              <dt className="flex items-center gap-1.5 text-xs text-[#829084]">
                <UserRound size={13} /> Recipient
              </dt>
              <dd className="text-right font-bold text-[#33513a]">
                {order.delivery.customerName || "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="flex items-center gap-1.5 text-xs text-[#829084]">
                <Phone size={13} /> Contact
              </dt>
              <dd className="text-right font-semibold text-[#33513a]">
                {order.delivery.contactNumber || "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-t border-[#eef3eb] pt-3">
              <dt className="flex items-center gap-1.5 text-xs text-[#829084]">
                <MapPin size={13} /> Address
              </dt>
              <dd className="max-w-[68%] text-right text-xs font-semibold leading-5 text-[#33513a]">
                {order.delivery.address || "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-t border-[#eef3eb] pt-3">
              <dt className="flex items-center gap-1.5 text-xs text-[#829084]">
                <Store size={13} /> Store
              </dt>
              <dd className="text-right text-xs font-bold text-[#33513a]">
                {order.storeName || "GreenBasket store"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-black text-[#203b27]">
            <ShoppingBag size={17} className="text-[#3d774a]" /> Payment information
          </h3>
          <div className="mt-4 space-y-3 text-sm">
            <p className="flex items-center justify-between gap-4">
              <span className="text-xs text-[#829084]">Payment method</span>
              <span className="font-bold text-[#33513a]">
                {paymentMethodLabel(order.paymentMethod)}
              </span>
            </p>
            <p className="flex items-center justify-between gap-4">
              <span className="text-xs text-[#829084]">Payment status</span>
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                  PAYMENT_STATUS_STYLES[order.paymentStatus] ??
                  "bg-[#eef1ec] text-[#5e6b60]"
                }`}
              >
                {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
              </span>
            </p>
            <div className="space-y-2 border-t border-[#eef3eb] pt-3 text-xs">
              <p className="flex justify-between gap-4">
                <span className="text-[#829084]">Subtotal</span>
                <span className="font-semibold text-[#33513a]">
                  {formatMinor(order.subtotalMinor)}
                </span>
              </p>
              <p className="flex justify-between gap-4">
                <span className="text-[#829084]">Discount</span>
                <span className="font-semibold text-[#33513a]">
                  −{formatMinor(order.discountMinor)}
                </span>
              </p>
              <p className="flex justify-between gap-4">
                <span className="text-[#829084]">Delivery fee</span>
                <span className="font-semibold text-[#33513a]">
                  {formatMinor(order.deliveryFeeMinor)}
                </span>
              </p>
              <p className="flex justify-between gap-4 border-t border-[#eef3eb] pt-3 text-sm font-black text-[#214b2b]">
                <span>Total</span>
                <span>{formatMinor(order.totalMinor)}</span>
              </p>
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-black text-[#203b27]">
          <Package size={17} className="text-[#3d774a]" /> Items in this order
        </h3>
        {order.items.length === 0 ? (
          <p className="mt-4 text-sm text-[#829084]">
            No line items are recorded for this order.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#eef3eb]">
            {order.items.map((item, index) => (
              <div
                key={`${item.productId}-${index}`}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#e2ebe0] bg-[#f5f9f2]">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package size={20} className="text-[#8ba78f]" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#203b27]">{item.productName}</p>
                    <p className="mt-0.5 text-xs text-[#829084]">
                      {item.quantity} × {formatMinor(item.unitPriceMinor)} / {item.unit}
                      {item.discountMinor > 0
                        ? ` · discount ${formatMinor(item.discountMinor)}`
                        : ""}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-extrabold text-[#245d31]">
                  {formatMinor(item.lineTotalMinor)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-black text-[#203b27]">
          <ShieldAlert size={17} className="text-[#3d774a]" /> Order cancellation
        </h3>

        {canCancel ? (
          confirmCancel ? (
            <div className="mt-4 rounded-2xl border border-[#f0d2cc] bg-[#fff8f6] p-4">
              <p className="text-sm font-extrabold text-[#693c35]">
                Cancel order {order.orderNumber || order.id}?
              </p>
              <p className="mt-1 text-xs leading-5 text-[#92665e]">
                This cannot be undone. Reserved stock will be released and any pending payment
                will be cancelled.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => setConfirmCancel(false)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#dce8d9] bg-white px-5 py-2.5 text-xs font-extrabold text-[#58715a] transition hover:bg-[#f2f7ef] disabled:opacity-50"
                >
                  Keep order
                </button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => void handleCancelOrder()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#a14137] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#84342c] disabled:opacity-60"
                >
                  {cancelling ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <XCircle size={14} />
                  )}
                  {cancelling ? "Cancelling..." : "Yes, cancel order"}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-[#e8efe5] bg-[#fbfdf9] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-[#28432d]">
                  You can still cancel this order
                </p>
                <p className="mt-1 text-xs leading-5 text-[#7b8c8d]">
                  Cancellation is available while the order is pending or confirmed and before
                  processing starts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#f0d2cc] bg-[#fff8f6] px-5 py-2.5 text-xs font-extrabold text-[#a14137] transition hover:bg-[#fbeae6]"
              >
                <XCircle size={14} /> Cancel order
              </button>
            </div>
          )
        ) : (
          <p className="mt-4 flex items-start gap-2 rounded-2xl border border-[#e8efe5] bg-[#fbfdf9] p-4 text-xs leading-5 text-[#5e7161]">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#6f8b72]" />
            {customerCancellationMessage(order)}
          </p>
        )}
      </section>

      <section className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-black text-[#203b27]">
          <History size={17} className="text-[#3d774a]" /> Status history
        </h3>
        {latestFirstHistory.length === 0 ? (
          <p className="mt-4 text-sm text-[#829084]">No status history recorded.</p>
        ) : (
          <ol className="mt-4 space-y-4">
            {latestFirstHistory.map((entry, index) => (
              <li key={`${entry.status}-${entry.changedAt}-${index}`} className="flex gap-3">
                <span
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                    index === 0 ? "bg-[#28733a]" : "bg-[#b9d0b5]"
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-extrabold text-[#274635]">
                      {ORDER_STATUS_LABELS[entry.status] ?? entry.status}
                    </p>
                    {index === 0 && (
                      <span className="rounded-full bg-[#eaf5e5] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#2f6b32]">
                        Latest
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#829084]">
                    {formatDate(entry.changedAt)}
                    {entry.changedBy ? ` · ${actorLabel(order, entry.changedBy)}` : ""}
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
    </div>
  );
}
