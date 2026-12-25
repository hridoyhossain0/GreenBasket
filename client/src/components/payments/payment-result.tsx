"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole, roleLabel, safeReturnTo, signInHref } from "@/lib/auth-helpers";
import { formatMinor } from "@/lib/products";
import { toast } from "@/lib/toast";

export type PaymentResultOutcome = "success" | "fail" | "cancel";

interface PaymentSummary {
  id: string;
  orderId: string;
  customerId: string;
  gateway: string;
  transactionId: string;
  amountMinor: number;
  currency: string;
  status: "INITIATED" | "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED";
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const REASON_MESSAGES: Record<string, string> = {
  payment_not_found: "We could not find a matching payment record for this result.",
  invalid_transaction: "The payment result did not match a valid transaction.",
  order_not_found: "The order linked to this payment could not be found.",
  verification_mismatch: "Payment verification failed because the gateway details did not match.",
  verification_failed: "Payment verification failed. The payment was not marked as successful.",
  verification_unavailable: "The payment gateway is temporarily unavailable for verification.",
  not_found: "The payment record could not be found.",
  late_success_refund_review: "The payment succeeded after the order was cancelled. Support will review it.",
};

const STATUS_LABELS: Record<PaymentSummary["status"], string> = {
  INITIATED: "Initiated",
  PENDING: "Pending verification",
  PAID: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
}

function titleForOutcome(outcome: PaymentResultOutcome): string {
  if (outcome === "success") return "Payment successful";
  if (outcome === "fail") return "Payment failed";
  return "Payment cancelled";
}

function descriptionForOutcome(outcome: PaymentResultOutcome): string {
  if (outcome === "success") {
    return "Your payment has been confirmed. Your order is now being prepared by the store.";
  }
  if (outcome === "fail") {
    return "Your online payment did not complete. If a pending order was created, it was cancelled and any reserved stock released.";
  }
  return "The online payment was cancelled before completion. You can return to the shop and check out again.";
}

export default function PaymentResultPage({ outcome }: { outcome: PaymentResultOutcome }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();
  const sessionUser = session?.user as { id?: string; role?: string; name?: string } | undefined;
  const role = sessionUser?.role;

  const paymentId = searchParams.get("paymentId") || "";
  const reason = searchParams.get("reason") || "";
  const queryString = searchParams.toString();
  const currentPath = queryString ? `${pathname}?${queryString}` : pathname;
  const returnTo = safeReturnTo(currentPath, "/customer");

  const redirectedRef = useRef(false);
  const [payment, setPayment] = useState<PaymentSummary | null>(null);
  const [loading, setLoading] = useState(Boolean(paymentId));
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (isPending || redirectedRef.current) return;
    if (!sessionUser) {
      redirectedRef.current = true;
      router.replace(signInHref(returnTo));
      return;
    }
    if (role !== "CUSTOMER" && role !== "ADMIN") {
      redirectedRef.current = true;
      toast(
        `${roleLabel(role)} accounts cannot view payment results. Redirected to your dashboard.`,
        "error",
      );
      router.replace(dashboardForRole(role));
    }
  }, [isPending, sessionUser, role, returnTo, router]);

  useEffect(() => {
    if (
      isPending ||
      !sessionUser ||
      !paymentId ||
      (role !== "CUSTOMER" && role !== "ADMIN")
    ) {
      return;
    }
    let cancelled = false;

    apiFetch<PaymentSummary>(`/payments/${encodeURIComponent(paymentId)}/status`, {
      auth: true,
    })
      .then(({ data }) => {
        if (cancelled) return;
        setPayment(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPayment(null);
        setError(
          err instanceof ApiError
            ? err
            : new ApiError(500, "UNKNOWN", getErrorMessage(err, "Unable to verify this payment.")),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, sessionUser, paymentId, role, reloadKey]);

  if (isPending) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
          <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading payment result...
        </div>
      </main>
    );
  }

  if (!sessionUser) {
    return (
      <main className="grid min-h-[65vh] place-items-center bg-[#fbfcf8] px-5 text-center">
        <div className="max-w-md">
          <ShieldCheck size={38} className="mx-auto mb-3 text-[#80a681]" />
          <h1 className="text-2xl font-black text-[#203b27]">Sign in to view this payment result</h1>
          <p className="mt-2 text-sm leading-6 text-[#829084]">
            Redirecting you to Login so we can show the authoritative payment status.
          </p>
          <Link
            href={signInHref(returnTo)}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
          >
            Go to Login <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  if (role !== "CUSTOMER" && role !== "ADMIN") {
    return (
      <main className="grid min-h-[65vh] place-items-center bg-[#fbfcf8] px-5 text-center">
        <div className="max-w-md">
          <ShieldCheck size={38} className="mx-auto mb-3 text-[#80a681]" />
          <h1 className="text-2xl font-black text-[#203b27]">Payment result unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-[#829084]">
            {roleLabel(role)} accounts cannot view Customer payment results. Redirecting you to
            your dashboard.
          </p>
          <Link
            href={dashboardForRole(role)}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
          >
            Go to dashboard <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const reportedStatus = payment?.status ?? null;
  const effectiveOutcome: PaymentResultOutcome =
    reportedStatus === "PAID"
      ? "success"
      : reportedStatus === "FAILED"
        ? "fail"
        : reportedStatus === "CANCELLED" || reportedStatus === "REFUNDED"
          ? "cancel"
          : outcome;
  const isPendingStatus = reportedStatus === "PENDING" || reportedStatus === "INITIATED";
  const isSuccess = effectiveOutcome === "success";
  const isCancel = effectiveOutcome === "cancel";
  const reasonMessage = reason ? REASON_MESSAGES[reason] : "";
  const dashboardHref = dashboardForRole(role);

  return (
    <main className="min-h-screen bg-[#fbfcf8] px-4 py-10 text-[#203b27] sm:px-6 lg:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-[2rem] border border-[#e3ece0] bg-white p-6 text-center shadow-[0_16px_45px_rgba(25,55,31,.07)] sm:p-10">
          <span
            className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${
              isSuccess
                ? "bg-[#eaf5e5] text-[#2f6b32]"
                : isCancel
                  ? "bg-[#f1f1ef] text-[#5f665f]"
                  : "bg-[#fae9e5] text-[#a14b3f]"
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 size={32} />
            ) : isCancel ? (
              <XCircle size={32} />
            ) : (
              <AlertCircle size={32} />
            )}
          </span>

          <p className="mt-5 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#6d9a68]">
            {isPendingStatus
              ? "Payment status pending"
              : isSuccess
                ? "Payment confirmed"
                : isCancel
                  ? "Payment cancelled"
                  : "Payment not completed"}
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
            {isPendingStatus ? "Payment verification pending" : titleForOutcome(effectiveOutcome)}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-[#7b8c7d]">
            {isPendingStatus
              ? "The payment gateway has not confirmed this payment yet. Refresh the status in a moment. We only mark an order paid after server-side verification."
              : descriptionForOutcome(effectiveOutcome)}
          </p>

          {reasonMessage && (
            <div className="mx-auto mt-5 flex max-w-lg items-start gap-2 rounded-2xl border border-[#f0d8d2] bg-[#fff8f6] p-4 text-left text-xs leading-5 text-[#8c4e44]">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{reasonMessage}</span>
            </div>
          )}

          {paymentId && loading && (
            <p className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#58715a]">
              <Loader2 size={16} className="animate-spin text-[#28733a]" /> Verifying payment
              status...
            </p>
          )}

          {paymentId && !loading && error && (
            <div className="mt-6 rounded-2xl border border-[#f0d8d2] bg-[#fff8f6] p-4 text-left text-sm text-[#8c4e44]">
              <p className="flex items-center gap-2 font-bold">
                <AlertCircle size={17} /> Could not verify payment status
              </p>
              <p className="mt-1.5 text-xs leading-5">{getErrorMessage(error)}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setError(null);
                  setReloadKey((key) => key + 1);
                }}
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-4 py-2.5 text-xs font-bold text-white"
              >
                <RefreshCw size={14} /> Try again
              </button>
            </div>
          )}

          {payment && !loading && !error && (
            <dl className="mx-auto mt-7 max-w-md space-y-3 rounded-2xl border border-[#e7eee4] bg-[#fbfdf9] p-5 text-left text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#7b8c7d]">Status</dt>
                <dd className="font-extrabold text-[#28432d]">
                  {STATUS_LABELS[payment.status] ?? payment.status}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#7b8c7d]">Amount</dt>
                <dd className="font-extrabold text-[#245d31]">
                  {formatMinor(payment.amountMinor)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#7b8c7d]">Transaction ID</dt>
                <dd className="truncate font-mono text-xs font-semibold text-[#4e6352]">
                  {payment.transactionId}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#7b8c7d]">Order</dt>
                <dd className="truncate font-mono text-xs font-semibold text-[#4e6352]">
                  {payment.orderId}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#7b8c7d]">Created</dt>
                <dd className="text-xs font-semibold text-[#4e6352]">
                  {formatDate(payment.createdAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#7b8c7d]">Verified</dt>
                <dd className="text-xs font-semibold text-[#4e6352]">
                  {formatDate(payment.verifiedAt)}
                </dd>
              </div>
            </dl>
          )}

          {!paymentId && (
            <p className="mt-5 text-xs text-[#829084]">
              No payment reference was provided with this result, so only the gateway outcome can
              be shown. Visit your dashboard to review recent orders.
            </p>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#1e5a2d]"
            >
              {isSuccess ? "View dashboard" : "Go to dashboard"} <ArrowRight size={16} />
            </Link>
            {role === "CUSTOMER" && payment?.orderId && (
              <Link
                href={`/customer/orders/${encodeURIComponent(payment.orderId)}`}
                className="inline-flex items-center gap-2 rounded-full border border-[#dce8d9] bg-white px-5 py-3 text-sm font-bold text-[#2c6b3c] transition hover:bg-[#f2f8ef]"
              >
                Track order <ArrowRight size={16} />
              </Link>
            )}
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full border border-[#dce8d9] bg-white px-5 py-3 text-sm font-bold text-[#2c6b3c] transition hover:bg-[#f2f8ef]"
            >
              <ArrowLeft size={16} /> Back to shop
            </Link>
          </div>

          {isPendingStatus && (
            <p className="mt-5 flex items-center justify-center gap-2 text-xs font-semibold text-[#8a6a1f]">
              <Clock3 size={15} /> Refresh this page to check for the latest verified status.
            </p>
          )}
          {isSuccess && (
            <p className="mt-5 flex items-center justify-center gap-2 text-xs font-semibold text-[#4b6e50]">
              <CreditCard size={15} /> Payment was confirmed securely by the GreenBasket server.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
