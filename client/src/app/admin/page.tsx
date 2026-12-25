"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  CreditCard,
  Leaf,
  Loader2,
  Package,
  RefreshCw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  UsersRound,
} from "lucide-react";

import { apiFetch, getErrorMessage } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole, roleLabel, signInHref } from "@/lib/auth-helpers";
import { formatMinor } from "@/lib/products";
import { toast } from "@/lib/toast";

type AdminTab = "overview" | "managers" | "transactions" | "profile";
type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
type PaymentStatus =
  | "INITIATED"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

interface AdminOverview {
  totalCustomers: number;
  totalStoreManagers: number;
  totalStores: number;
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  revenueMinor: number;
}

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  status: UserStatus;
  assignedStoreId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Transaction {
  paymentId: string;
  transactionId: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  amountMinor: number;
  currency: string;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  createdAt: string;
  verifiedAt: string | null;
}

interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

const TABS: Array<{ id: AdminTab; label: string; icon: typeof Activity }> = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "managers", label: "Store Managers", icon: UsersRound },
  { id: "transactions", label: "Transactions", icon: CreditCard },
  { id: "profile", label: "Profile", icon: UserRound },
];

const PAYMENT_STATUSES: Array<{ value: "" | PaymentStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "INITIATED", label: "Initiated" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUNDED", label: "Refunded" },
];

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-[#e6f4df] text-[#2f6b32]",
  INACTIVE: "bg-[#f3ece2] text-[#8a6a3e]",
  SUSPENDED: "bg-[#f9e5e2] text-[#a14137]",
  PAID: "bg-[#e6f4df] text-[#2f6b32]",
  PENDING: "bg-[#fdf2d9] text-[#8a6a1f]",
  INITIATED: "bg-[#e8eef7] text-[#39557a]",
  FAILED: "bg-[#f9e5e2] text-[#a14137]",
  CANCELLED: "bg-[#f1f1ef] text-[#666]",
  REFUNDED: "bg-[#efe8f8] text-[#5b3e82]",
};

function formatDate(value: string | null | undefined, includeTime = true): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return includeTime ? date.toLocaleString() : date.toLocaleDateString();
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
  icon: typeof Activity;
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

function OverviewPanel({ onOpenTab }: { onOpenTab: (tab: AdminTab) => void }) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<AdminOverview>("/admin/overview", { auth: true })
      .then(({ data }) => {
        if (cancelled) return;
        setOverview(data);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(err, "Unable to load the platform overview."));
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

  if (error || !overview) {
    return (
      <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
        <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
        <h3 className="font-extrabold text-[#693c35]">Overview unavailable</h3>
        <p className="mt-2 text-sm text-[#92665e]">{error || "Please try again."}</p>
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Platform overview</h2>
          <p className="mt-1 text-sm text-[#829084]">
            Live marketplace totals from users, stores, products, orders and verified payments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-4 py-2.5 text-xs font-bold text-[#2c6b3c] transition hover:bg-[#f2f8ef]"
        >
          <RefreshCw size={14} /> Refresh metrics
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Customers" value={overview.totalCustomers.toLocaleString()} icon={UsersRound} />
        <MetricCard
          label="Store Managers"
          value={overview.totalStoreManagers.toLocaleString()}
          icon={Store}
          tone="blue"
        />
        <MetricCard label="Stores" value={overview.totalStores.toLocaleString()} icon={Store} tone="blue" />
        <MetricCard label="Products" value={overview.totalProducts.toLocaleString()} icon={Package} />
        <MetricCard
          label="Total Orders"
          value={overview.totalOrders.toLocaleString()}
          icon={ShoppingBag}
          tone="blue"
        />
        <MetricCard
          label="Pending Orders"
          value={overview.pendingOrders.toLocaleString()}
          icon={AlertCircle}
          tone="amber"
        />
        <MetricCard
          label="Delivered Orders"
          value={overview.deliveredOrders.toLocaleString()}
          icon={CheckCircle2}
        />
        <MetricCard
          label="Verified Revenue"
          value={formatMinor(overview.revenueMinor)}
          hint="Confirmed PAID payments only"
          icon={CreditCard}
        />
      </div>

      <div className="grid gap-4 rounded-3xl border border-[#dfead9] bg-[#f5faf2] p-5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onOpenTab("managers")}
          className="flex items-center justify-between gap-4 rounded-2xl border border-[#dcebd6] bg-white px-5 py-4 text-left transition hover:border-[#9cc396] hover:shadow-sm"
        >
          <span>
            <span className="block text-sm font-extrabold text-[#214b2b]">
              Manage store managers
            </span>
            <span className="mt-0.5 block text-xs text-[#7b8e7d]">
              Activate or deactivate Store Manager accounts
            </span>
          </span>
          <ArrowRight size={18} className="shrink-0 text-[#3d774a]" />
        </button>
        <button
          type="button"
          onClick={() => onOpenTab("transactions")}
          className="flex items-center justify-between gap-4 rounded-2xl border border-[#dcebd6] bg-white px-5 py-4 text-left transition hover:border-[#9cc396] hover:shadow-sm"
        >
          <span>
            <span className="block text-sm font-extrabold text-[#214b2b]">Review transactions</span>
            <span className="mt-0.5 block text-xs text-[#7b8e7d]">
              Filter payments by status and date range
            </span>
          </span>
          <ArrowRight size={18} className="shrink-0 text-[#3d774a]" />
        </button>
      </div>
    </div>
  );
}

function ManagersPanel() {
  const [managers, setManagers] = useState<ProfileUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<ProfileUser[]>("/admin/store-managers", { auth: true })
      .then(({ data }) => {
        if (cancelled) return;
        setManagers(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(err, "Unable to load store managers."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function changeStatus(manager: ProfileUser, nextStatus: UserStatus) {
    const action = nextStatus === "ACTIVE" ? "activate" : "deactivate";
    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${manager.name || manager.email}?` +
        (nextStatus === "INACTIVE"
          ? "\n\nDeactivated managers can no longer sign in or access protected endpoints until reactivated."
          : ""),
    );
    if (!confirmed) return;

    setUpdatingId(manager.id);
    try {
      const { data } = await apiFetch<ProfileUser>(
        `/admin/store-managers/${encodeURIComponent(manager.id)}/status`,
        {
          method: "PATCH",
          auth: true,
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      setManagers((current) =>
        current.map((item) => (item.id === manager.id ? data : item)),
      );
      toast(
        `${data.name || data.email} is now ${nextStatus.toLowerCase()}.`,
        "success",
      );
    } catch (err) {
      toast(getErrorMessage(err, `Could not ${action} this store manager.`), "error");
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-3xl border border-[#e6ede2] bg-white"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
        <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
        <h3 className="font-extrabold text-[#693c35]">Could not load store managers</h3>
        <p className="mt-2 text-sm text-[#92665e]">{error}</p>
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Store managers</h2>
          <p className="mt-1 text-sm text-[#829084]">
            {managers.length} registered Store Manager{managers.length === 1 ? "" : "s"}. Activate
            or deactivate accounts; historical records are never deleted.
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
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {managers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-14 text-center">
          <UsersRound size={32} className="mx-auto mb-3 text-[#80a681]" />
          <h3 className="font-extrabold">No store managers registered yet</h3>
          <p className="mt-2 text-sm text-[#829084]">
            Store Managers who register will appear here for activation management.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {managers.map((manager) => {
            const isBusy = updatingId === manager.id;
            const isActive = manager.status === "ACTIVE";
            return (
              <article
                key={manager.id}
                className="flex flex-col gap-4 rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {manager.image ? (
                    <img
                      src={manager.image}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#eaf5e5] text-[#2f6b32]">
                      <UserRound size={20} />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-extrabold text-[#203b27]">
                        {manager.name || "Unnamed manager"}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                          STATUS_STYLES[manager.status] ?? "bg-[#eef1ec] text-[#5e6b60]"
                        }`}
                      >
                        {manager.status}
                      </span>
                    </div>
                    <p className="truncate text-sm text-[#6f816f]">{manager.email}</p>
                    <p className="mt-1 text-[11px] text-[#93a094]">
                      {manager.assignedStoreId
                        ? `Assigned store: ${manager.assignedStoreId}`
                        : "No store assigned"}
                      {" · "}Joined {formatDate(manager.createdAt, false)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  {isActive ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void changeStatus(manager, "INACTIVE")}
                      className="inline-flex items-center gap-2 rounded-full border border-[#f0d2cc] bg-[#fff8f6] px-5 py-2.5 text-xs font-extrabold text-[#a14137] transition hover:bg-[#fbeae6] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isBusy ? <Loader2 size={15} className="animate-spin" /> : <Ban size={15} />}
                      Deactivate
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void changeStatus(manager, "ACTIVE")}
                      className="inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1e5a2d] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      Activate
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TransactionsPanel() {
  const [status, setStatus] = useState<"" | PaymentStatus>("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [applied, setApplied] = useState({ status: "", fromDate: "", toDate: "" });
  const [page, setPage] = useState(1);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (applied.status) params.set("status", applied.status);
    if (applied.fromDate) {
      const from = new Date(`${applied.fromDate}T00:00:00`);
      if (!Number.isNaN(from.getTime())) params.set("from", from.toISOString());
    }
    if (applied.toDate) {
      const to = new Date(`${applied.toDate}T23:59:59.999`);
      if (!Number.isNaN(to.getTime())) params.set("to", to.toISOString());
    }

    apiFetch<Transaction[]>(`/admin/transactions?${params.toString()}`, { auth: true })
      .then(({ data, meta: responseMeta }) => {
        if (cancelled) return;
        setTransactions(Array.isArray(data) ? data : []);
        setMeta(
          responseMeta ?? {
            page,
            limit: 10,
            totalItems: Array.isArray(data) ? data.length : 0,
            totalPages: 1,
          },
        );
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setTransactions([]);
        setError(getErrorMessage(err, "Unable to load transactions."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applied, page, reloadKey]);

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      toast("The start date must be before or equal to the end date.", "error");
      return;
    }
    setPage(1);
    setLoading(true);
    setApplied({ status, fromDate, toDate });
  }

  function clearFilters() {
    setStatus("");
    setFromDate("");
    setToDate("");
    setPage(1);
    setLoading(true);
    setApplied({ status: "", fromDate: "", toDate: "" });
  }

  const hasFilters = Boolean(applied.status || applied.fromDate || applied.toDate);
  const totalPages = Math.max(1, meta.totalPages);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-black tracking-tight">Transactions</h2>
        <p className="mt-1 text-sm text-[#829084]">
          Review payment attempts with order, customer and gateway verification details.
        </p>
      </div>

      <form
        onSubmit={applyFilters}
        className="flex flex-col gap-3 rounded-3xl border border-[#e6ede2] bg-white p-4 shadow-[0_8px_30px_rgba(25,55,31,.04)] lg:flex-row lg:items-end"
      >
        <label className="flex-1">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#7d8f80]">
            Payment status
          </span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as "" | PaymentStatus)}
            className="h-11 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 text-sm font-semibold text-[#33513a] outline-none focus:border-[#548B5D]"
          >
            {PAYMENT_STATUSES.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex-1">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#7d8f80]">
            From date
          </span>
          <input
            type="date"
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
            className="h-11 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 text-sm font-semibold text-[#33513a] outline-none focus:border-[#548B5D]"
          />
        </label>
        <label className="flex-1">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#7d8f80]">
            To date
          </span>
          <input
            type="date"
            value={toDate}
            onChange={(event) => setToDate(event.target.value)}
            className="h-11 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 text-sm font-semibold text-[#33513a] outline-none focus:border-[#548B5D]"
          />
        </label>
        <div className="flex gap-2">
          <button
            type="submit"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#28733a] px-5 text-xs font-extrabold text-white transition hover:bg-[#1e5a2d]"
          >
            Apply filters
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-11 items-center rounded-full border border-[#dce8d9] px-4 text-xs font-bold text-[#58715a] transition hover:bg-[#f2f7ef]"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <div className="space-y-2 rounded-3xl border border-[#e6ede2] bg-white p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-12 animate-pulse rounded-xl bg-[#f0f5ed]" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
          <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
          <h3 className="font-extrabold text-[#693c35]">Could not load transactions</h3>
          <p className="mt-2 text-sm text-[#92665e]">{error}</p>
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
      ) : transactions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-14 text-center">
          <CreditCard size={32} className="mx-auto mb-3 text-[#80a681]" />
          <h3 className="font-extrabold">No transactions found</h3>
          <p className="mt-2 text-sm text-[#829084]">
            {hasFilters
              ? "Try adjusting the status or date range filters."
              : "Payments will appear here once customers start checking out."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#e6ede2] bg-white shadow-[0_8px_30px_rgba(25,55,31,.04)]">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[#f5f9f2] text-[10px] font-extrabold uppercase tracking-[.12em] text-[#718474]">
                <tr>
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Transaction / Payment</th>
                  <th className="px-5 py-3.5">Created</th>
                  <th className="px-5 py-3.5">Verified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3eb]">
                {transactions.map((transaction) => (
                  <tr key={transaction.paymentId} className="align-top hover:bg-[#fbfdf9]">
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="block font-extrabold text-[#203b27]">
                        {transaction.orderNumber || "—"}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-[#93a094]">
                        {transaction.orderId}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="block font-semibold text-[#33513a]">
                        {transaction.customerName || "Unknown customer"}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#7b8c7d]">
                        {transaction.customerEmail || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-extrabold text-[#245d31]">
                      {formatMinor(transaction.amountMinor)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                          STATUS_STYLES[transaction.paymentStatus] ??
                          "bg-[#eef1ec] text-[#5e6b60]"
                        }`}
                      >
                        {transaction.paymentStatus}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs font-semibold text-[#58715a]">
                      {transaction.paymentMethod || "—"}
                    </td>
                    <td className="px-5 py-4 font-mono text-[10px] leading-5 text-[#7b8c7d]">
                      <span className="block">{transaction.transactionId}</span>
                      <span className="block">{transaction.paymentId}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-[#6f816f]">
                      {formatDate(transaction.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-[#6f816f]">
                      {formatDate(transaction.verifiedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && (
        <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
          <p className="text-xs text-[#829084]">
            Page {meta.page} of {totalPages} · {meta.totalItems.toLocaleString()} transaction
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

function ProfilePanel({ onSaved }: { onSaved: () => void }) {
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<ProfileUser>("/users/me", { auth: true })
      .then(({ data }) => {
        if (cancelled) return;
        setProfile(data);
        setName(data.name ?? "");
        setImage(data.image ?? "");
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(err, "Unable to load your profile."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const trimmedName = name.trim();
    const trimmedImage = image.trim();

    if (trimmedName.length < 1 || trimmedName.length > 120) {
      toast("Name must be between 1 and 120 characters.", "error");
      return;
    }
    if (trimmedImage) {
      try {
        const parsed = new URL(trimmedImage);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("bad");
      } catch {
        toast("Photo URL must be a valid http(s) URL.", "error");
        return;
      }
    }

    const nextImage = trimmedImage || null;
    const changes: { name?: string; image?: string | null } = {};
    if (trimmedName !== profile.name) changes.name = trimmedName;
    if (nextImage !== profile.image) changes.image = nextImage;
    if (Object.keys(changes).length === 0) {
      toast("No profile changes to save.", "info");
      return;
    }

    setSaving(true);
    try {
      const { data } = await apiFetch<ProfileUser>("/users/me", {
        method: "PATCH",
        auth: true,
        body: JSON.stringify(changes),
      });
      setProfile(data);
      setName(data.name ?? "");
      setImage(data.image ?? "");
      toast("Profile updated successfully.", "success");
      onSaved();
    } catch (err) {
      toast(getErrorMessage(err, "Could not update your profile."), "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="h-72 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
        <div className="h-96 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
        <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
        <h3 className="font-extrabold text-[#693c35]">Profile unavailable</h3>
        <p className="mt-2 text-sm text-[#92665e]">{error || "Please try again."}</p>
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
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-black tracking-tight">Admin profile</h2>
        <p className="mt-1 text-sm text-[#829084]">
          View your account details and update your display name or profile photo URL.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.2fr]">
        <div className="rounded-3xl border border-[#e6ede2] bg-white p-6 shadow-[0_8px_30px_rgba(25,55,31,.04)]">
          <div className="flex items-center gap-4">
            {profile.image ? (
              <img
                src={profile.image}
                alt=""
                className="h-16 w-16 rounded-full object-cover ring-4 ring-[#eaf5e5]"
              />
            ) : (
              <span className="grid h-16 w-16 place-items-center rounded-full bg-[#eaf5e5] text-[#2f6b32]">
                <ShieldCheck size={26} />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-lg font-black text-[#203b27]">{profile.name}</h3>
              <p className="truncate text-sm text-[#7b8c7d]">{profile.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#214F34] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  {roleLabel(profile.role)}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                    STATUS_STYLES[profile.status] ?? "bg-[#eef1ec] text-[#5e6b60]"
                  }`}
                >
                  {profile.status}
                </span>
              </div>
            </div>
          </div>
          <dl className="mt-6 space-y-3 border-t border-[#eef3eb] pt-5 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-[#829084]">User ID</dt>
              <dd className="truncate font-mono text-[#4e6352]">{profile.id}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#829084]">Member since</dt>
              <dd className="font-semibold text-[#4e6352]">{formatDate(profile.createdAt, false)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#829084]">Last updated</dt>
              <dd className="font-semibold text-[#4e6352]">{formatDate(profile.updatedAt)}</dd>
            </div>
          </dl>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-3xl border border-[#e6ede2] bg-white p-6 shadow-[0_8px_30px_rgba(25,55,31,.04)]"
        >
          <div>
            <label htmlFor="admin-name" className="mb-2 block text-sm font-semibold text-[#274635]">
              Display name
            </label>
            <input
              id="admin-name"
              type="text"
              value={name}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
              required
              className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
            />
          </div>

          <div>
            <label htmlFor="admin-image" className="mb-2 block text-sm font-semibold text-[#274635]">
              Profile photo URL <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              id="admin-image"
              type="url"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
            />
            <p className="mt-1.5 text-[11px] text-[#8b9c8d]">
              Leave blank to remove your profile photo.
            </p>
          </div>

          <div>
            <label htmlFor="admin-email" className="mb-2 block text-sm font-semibold text-[#274635]">
              Email address
            </label>
            <input
              id="admin-email"
              type="email"
              value={profile.email}
              readOnly
              disabled
              className="h-12 w-full cursor-not-allowed rounded-xl border border-[#e6ede2] bg-[#f4f7f2] px-4 text-sm text-[#7b8c7d]"
            />
            <p className="mt-1.5 text-[11px] text-[#8b9c8d]">
              Email changes are managed through account security settings.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#28733a] px-6 text-sm font-extrabold text-white shadow-lg shadow-[#28733a]/15 transition hover:bg-[#1e5a2d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
            {saving ? "Saving..." : "Save profile"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { data: session, isPending, refetch } = authClient.useSession();
  const sessionUser = session?.user as { id?: string; name?: string; role?: string } | undefined;
  const role = sessionUser?.role;
  const isAdmin = Boolean(sessionUser) && role === "ADMIN";
  const redirectedRef = useRef(false);
  const [tab, setTab] = useState<AdminTab>("overview");

  useEffect(() => {
    if (isPending || redirectedRef.current) return;
    if (!sessionUser) {
      redirectedRef.current = true;
      router.replace(signInHref("/admin"));
      return;
    }
    if (role !== "ADMIN") {
      redirectedRef.current = true;
      toast(
        `${roleLabel(role)} accounts cannot access the Admin Dashboard. Redirected to your dashboard.`,
        "error",
      );
      router.replace(dashboardForRole(role));
    }
  }, [isPending, sessionUser, role, router]);

  const tabTitle = useMemo(
    () => TABS.find((item) => item.id === tab)?.label ?? "Admin",
    [tab],
  );

  if (isPending) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
          <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading Admin Dashboard...
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="grid min-h-[65vh] place-items-center bg-[#fbfcf8] px-5 text-center">
        <div className="max-w-md">
          <ShieldCheck size={38} className="mx-auto mb-3 text-[#80a681]" />
          <h1 className="text-2xl font-black text-[#203b27]">Admin access only</h1>
          <p className="mt-2 text-sm leading-6 text-[#829084]">
            This dashboard is restricted to Administrators. Redirecting you to the right place.
          </p>
          <Link
            href={sessionUser ? dashboardForRole(role) : signInHref("/admin")}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
          >
            Continue <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fbfcf8] text-[#203b27]">
      <div className="border-b border-[#e8eee7] bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#173d25] text-[#c9efa9]">
              <Leaf size={23} />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#6d9a68]">
                GreenBasket Administration
              </p>
              <h1 className="text-2xl font-black tracking-tight">Admin Dashboard</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-[#dce8d9] bg-[#f5faf2] px-4 py-2 text-xs font-bold text-[#3d6b46] sm:inline-flex">
              {sessionUser?.name || "Administrator"}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dce8d9] bg-white px-4 py-2 text-xs font-bold text-[#3d6b46] transition hover:bg-[#f2f8ef]"
            >
              Back to store
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 py-7 sm:px-6 lg:px-10">
        <div
          role="tablist"
          aria-label="Admin dashboard sections"
          className="mb-7 flex gap-2 overflow-x-auto rounded-2xl border border-[#e6ede2] bg-white p-1.5 shadow-[0_8px_30px_rgba(25,55,31,.035)]"
        >
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                  active
                    ? "bg-[#214F34] text-white shadow-sm"
                    : "text-[#5f7462] hover:bg-[#f1f7ee] hover:text-[#214F34]"
                }`}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>

        <section aria-label={`${tabTitle} section`}>
          {tab === "overview" && <OverviewPanel onOpenTab={setTab} />}
          {tab === "managers" && <ManagersPanel />}
          {tab === "transactions" && <TransactionsPanel />}
          {tab === "profile" && <ProfilePanel onSaved={() => void refetch()} />}
        </section>
      </div>
    </main>
  );
}
