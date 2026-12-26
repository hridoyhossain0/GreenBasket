"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
} from "lucide-react";

import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole, roleLabel, signInHref } from "@/lib/auth-helpers";
import { emitCartUpdated, getCart, type Cart } from "@/lib/cart";
import { formatMinor } from "@/lib/products";
import { toast } from "@/lib/toast";

type PaymentMethod = "COD" | "SSLCOMMERZ";

interface DeliveryDetails {
  customerName: string;
  contactNumber: string;
  address: string;
}

interface QuoteResponse {
  storeId: string;
  storeName: string;
  items: Array<{
    itemId: string;
    productId: string;
    productName: string;
    imageUrl: string;
    unit: string;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    stockQuantity: number;
  }>;
  itemCount: number;
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
  paymentMethods: PaymentMethod[];
}

interface CheckoutOrder {
  id: string;
  orderNumber: string;
  storeId: string;
  totalMinor: number;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  status: string;
}

interface CheckoutOrderResponse {
  checkoutGroupId: string | null;
  orders: CheckoutOrder[];
  payment: {
    required: boolean;
    method: PaymentMethod;
    payableOrderIds: string[];
    nextAction: "NONE" | "INITIATE_PAYMENT";
  };
}

interface PaymentInitiationResponse {
  paymentId: string;
  orderId: string;
  transactionId: string;
  amountMinor: number;
  currency: string;
  status: string;
  gatewayUrl: string;
  alreadyPaid?: boolean;
}

function makeIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${rand}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function normalizeQuote(raw: unknown): QuoteResponse {
  const row = isRecord(raw) ? raw : {};
  const items = Array.isArray(row.items) ? row.items : [];
  return {
    storeId: readString(row.storeId),
    storeName: readString(row.storeName),
    itemCount: readNumber(row.itemCount),
    subtotalMinor: readNumber(row.subtotalMinor),
    discountMinor: readNumber(row.discountMinor),
    deliveryFeeMinor: readNumber(row.deliveryFeeMinor),
    totalMinor: readNumber(row.totalMinor),
    paymentMethods: Array.isArray(row.paymentMethods)
      ? (row.paymentMethods.filter((m): m is PaymentMethod => m === "COD" || m === "SSLCOMMERZ"))
      : ["COD", "SSLCOMMERZ"],
    items: items.map((item) => {
      const it = isRecord(item) ? item : {};
      return {
        itemId: readString(it.itemId),
        productId: readString(it.productId),
        productName: readString(it.productName),
        imageUrl: readString(it.imageUrl),
        unit: readString(it.unit),
        quantity: readNumber(it.quantity),
        unitPriceMinor: readNumber(it.unitPriceMinor),
        lineTotalMinor: readNumber(it.lineTotalMinor),
        stockQuantity: readNumber(it.stockQuantity),
      };
    }),
  };
}

function normalizeCheckoutResponse(raw: unknown): CheckoutOrderResponse {
  const row = isRecord(raw) ? raw : {};
  const payment = isRecord(row.payment) ? row.payment : {};
  const ordersRaw = Array.isArray(row.orders) ? row.orders : [];
  return {
    checkoutGroupId: typeof row.checkoutGroupId === "string" ? row.checkoutGroupId : null,
    orders: ordersRaw.map((o) => {
      const or = isRecord(o) ? o : {};
      return {
        id: readString(or.id),
        orderNumber: readString(or.orderNumber),
        storeId: readString(or.storeId),
        totalMinor: readNumber(or.totalMinor),
        paymentMethod: (readString(or.paymentMethod) as PaymentMethod) || "COD",
        paymentStatus: readString(or.paymentStatus),
        status: readString(or.status),
      };
    }),
    payment: {
      required: Boolean(payment.required),
      method: (readString(payment.method) as PaymentMethod) || "COD",
      payableOrderIds: Array.isArray(payment.payableOrderIds)
        ? payment.payableOrderIds.filter((v): v is string => typeof v === "string")
        : [],
      nextAction: payment.nextAction === "INITIATE_PAYMENT" ? "INITIATE_PAYMENT" : "NONE",
    },
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs font-medium text-[#c44f45]">{message}</p>;
}

export default function CheckoutPage() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { data: session, isPending } = authClient.useSession();
  const sessionUser = session?.user as { id?: string; role?: string; name?: string } | undefined;
  const role = sessionUser?.role;

  const [cart, setCart] = useState<Cart | null>(null);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState<string | null>(null);

  const [delivery, setDelivery] = useState<DeliveryDetails>({
    customerName: "",
    contactNumber: "",
    address: "",
  });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | "">("");

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [checkoutKey, setCheckoutKey] = useState<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    if (!sessionUser?.id) {
      router.replace(signInHref("/checkout"));
      return;
    }
    if (role !== "CUSTOMER") {
      router.replace(dashboardForRole(role));
    }
  }, [isPending, sessionUser?.id, role, router]);

  useEffect(() => {
    if (isPending || role !== "CUSTOMER") return;
    let cancelled = false;
    (async () => {
      try {
        const nextCart = await getCart();
        if (cancelled) return;
        setCart(nextCart);
        setCartError(null);
        // Prefill name from session for convenience.
        setDelivery((d) => ({ ...d, customerName: d.customerName || sessionUser?.name || "" }));
      } catch (err) {
        if (cancelled) return;
        setCartError(getErrorMessage(err, "Unable to load your cart."));
      } finally {
        if (!cancelled) setCartLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isPending, role, sessionUser?.name]);

  const validation = useMemo(() => {
    const errors: Partial<Record<keyof DeliveryDetails, string>> = {};
    const name = delivery.customerName.trim();
    const phone = delivery.contactNumber.trim();
    const address = delivery.address.trim();
    if (!name) errors.customerName = "Full name is required.";
    else if (name.length < 2) errors.customerName = "Name is too short.";
    else if (name.length > 120) errors.customerName = "Name is too long.";
    if (!phone) errors.contactNumber = "Contact number is required.";
    else if (!/^[0-9+()\-\s]{7,20}$/.test(phone)) errors.contactNumber = "Enter a valid phone number.";
    if (!address) errors.address = "Delivery address is required.";
    else if (address.length < 10) errors.address = "Please provide a full delivery address.";
    else if (address.length > 300) errors.address = "Address is too long.";
    return { errors, valid: Object.keys(errors).length === 0, normalized: { customerName: name, contactNumber: phone, address } };
  }, [delivery]);

  const canQuote = Boolean(cart && cart.items.length > 0 && validation.valid);

  async function refreshQuote() {
    if (!cart || cart.items.length === 0) return;
    if (!validation.valid) {
      setTouched({ customerName: true, contactNumber: true, address: true });
      return;
    }
    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const { data } = await apiFetch<unknown>("/checkout/quote", {
        method: "POST",
        auth: true,
        body: JSON.stringify({ delivery: validation.normalized }),
      });
      setQuote(normalizeQuote(data));
    } catch (err) {
      setQuote(null);
      setQuoteError(getErrorMessage(err, "Could not calculate checkout quote."));
    } finally {
      setQuoteLoading(false);
    }
  }

  // Auto-refresh quote when delivery becomes valid (debounced) or cart loads.
  useEffect(() => {
    if (!cart || cart.items.length === 0) return;
    if (!validation.valid) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        setQuoteLoading(true);
        setQuoteError(null);
        try {
          const { data } = await apiFetch<unknown>("/checkout/quote", {
            method: "POST",
            auth: true,
            body: JSON.stringify({ delivery: validation.normalized }),
          });
          setQuote(normalizeQuote(data));
        } catch (err) {
          setQuote(null);
          setQuoteError(getErrorMessage(err, "Could not calculate checkout quote."));
        } finally {
          setQuoteLoading(false);
        }
      })();
    }, 450);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validation.valid, validation.normalized.customerName, validation.normalized.contactNumber, validation.normalized.address, cart?.itemCount, cart?.updatedAt]);

  async function placeOrder() {
    if (placing) return;
    setPlaceError(null);
    setTouched({ customerName: true, contactNumber: true, address: true });
    if (!validation.valid) {
      setPlaceError("Please complete the delivery details before placing your order.");
      return;
    }
    if (!paymentMethod) {
      setPlaceError("Please select a payment method.");
      return;
    }
    if (!cart || cart.items.length === 0) {
      setPlaceError("Your cart is empty.");
      return;
    }

    const activeCheckoutKey = checkoutKey ?? makeIdempotencyKey("checkout");
    if (!checkoutKey) setCheckoutKey(activeCheckoutKey);

    setPlacing(true);
    try {
      const { data } = await apiFetch<unknown>("/checkout/orders", {
        method: "POST",
        auth: true,
        headers: { "Idempotency-Key": activeCheckoutKey },
        body: JSON.stringify({
          delivery: validation.normalized,
          paymentMethod,
        }),
      });
      const result = normalizeCheckoutResponse(data);
      const primaryOrder = result.orders[0];
      if (!primaryOrder) {
        throw new Error("Order was created but no order details were returned.");
      }

      if (result.payment.required && result.payment.nextAction === "INITIATE_PAYMENT") {
        const orderId = result.payment.payableOrderIds[0] || primaryOrder.id;
        const { data: paymentData } = await apiFetch<unknown>("/payments/sslcommerz/initiate", {
          method: "POST",
          auth: true,
          headers: { "Idempotency-Key": makeIdempotencyKey(`pay-${orderId}`) },
          body: JSON.stringify({ orderId }),
        });
        const pay = isRecord(paymentData) ? (paymentData as unknown as PaymentInitiationResponse) : null;
        const gatewayUrl = pay?.gatewayUrl;
        emitCartUpdated(0);
        if (gatewayUrl && typeof gatewayUrl === "string") {
          toast("Redirecting to secure SSLCommerz payment...", "success");
          window.location.assign(gatewayUrl);
          return;
        }
        // Fallback: go to order page where user can retry payment/status.
        toast("Payment session created. Continue from your order page.", "info");
        router.push(`/customer/orders/${encodeURIComponent(orderId)}`);
        return;
      }

      // COD / no payment required.
      emitCartUpdated(0);
      toast(`Order ${primaryOrder.orderNumber} placed successfully.`, "success");
      router.push(`/customer/orders/${encodeURIComponent(primaryOrder.id)}`);
    } catch (err) {
      const msg = getErrorMessage(err, "Could not place the order. Please try again.");
      setPlaceError(msg);
      toast(msg, "error");
      // Refresh cart because stock/availability may have changed.
      try {
        const next = await getCart();
        setCart(next);
      } catch {
        /* ignore */
      }
    } finally {
      setPlacing(false);
    }
  }

  if (isPending) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
          <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading checkout...
        </div>
      </main>
    );
  }

  if (!sessionUser) {
    return <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5"><p className="text-sm font-bold text-[#58715a]">Redirecting to sign in...</p></main>;
  }

  if (role !== "CUSTOMER") {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#e6ede2] bg-white p-8 text-center shadow-sm">
          <AlertCircle size={34} className="mx-auto mb-3 text-[#b45b4c]" />
          <h1 className="font-[family:var(--font-display)] text-2xl font-bold text-[#1f3d28]">Checkout is for customers</h1>
          <p className="mt-2 text-sm leading-6 text-[#6b7d6d]">
            You are signed in as <span className="font-semibold">{roleLabel(role)}</span>. Checkout is only available to Customer accounts.
          </p>
          <Link href={dashboardForRole(role)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white">
            Go to your dashboard <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const displayQuote = quote;
  const itemsForSummary = displayQuote?.items ?? cart?.items ?? [];
  const subtotal = displayQuote?.subtotalMinor ?? cart?.subtotalMinor ?? 0;
  const discount = displayQuote?.discountMinor ?? cart?.discountMinor ?? 0;
  const deliveryFee = displayQuote?.deliveryFeeMinor ?? null;
  const total = displayQuote?.totalMinor ?? Math.max(0, subtotal - discount);

  return (
    <main className="min-h-screen bg-[#fbfcf8] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6">
          <Link href="/cart" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#347540] hover:text-[#1e5a2d]">
            <ArrowLeft size={15} /> Back to cart
          </Link>
          <h1 className="mt-2 font-[family:var(--font-display)] text-3xl font-bold tracking-tight text-[#183221] sm:text-4xl">
            Checkout
          </h1>
          <p className="mt-1 text-sm text-[#708272]">
            Confirm delivery details, review the server-calculated total, then place your order.
          </p>
        </div>

        {cartLoading ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
            <div className="h-96 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
            <div className="h-96 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
          </div>
        ) : cartError ? (
          <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
            <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
            <h2 className="font-extrabold text-[#693c35]">Could not load checkout</h2>
            <p className="mt-2 text-sm text-[#92665e]">{cartError}</p>
            <Link href="/cart" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white">
              Return to cart
            </Link>
          </div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-16 text-center">
            <ShoppingBag size={30} className="mx-auto mb-3 text-[#80a681]" />
            <h2 className="font-[family:var(--font-display)] text-2xl font-bold text-[#203b27]">Your cart is empty</h2>
            <p className="mt-2 text-sm text-[#708272]">Add products before checking out.</p>
            <Link href="/shop" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-6 py-3 text-sm font-bold text-white">
              Browse products <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:items-start">
            <motion.section
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf5e5] text-[#2f6b32]">
                    <MapPin size={18} />
                  </span>
                  <div>
                    <h2 className="text-base font-black text-[#203b27]">Delivery details</h2>
                    <p className="text-xs text-[#829084]">Required before placing an order.</p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4">
                  <label className="block">
                    <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#274635]">
                      <UserRound size={14} className="text-[#5f8a52]" /> Full name
                    </span>
                    <input
                      type="text"
                      value={delivery.customerName}
                      onChange={(e) => setDelivery((d) => ({ ...d, customerName: e.target.value }))}
                      onBlur={() => setTouched((t) => ({ ...t, customerName: true }))}
                      placeholder="Recipient name"
                      maxLength={120}
                      className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none transition focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                    />
                    {touched.customerName && <FieldError message={validation.errors.customerName} />}
                  </label>

                  <label className="block">
                    <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#274635]">
                      <Phone size={14} className="text-[#5f8a52]" /> Contact number
                    </span>
                    <input
                      type="tel"
                      value={delivery.contactNumber}
                      onChange={(e) => setDelivery((d) => ({ ...d, contactNumber: e.target.value }))}
                      onBlur={() => setTouched((t) => ({ ...t, contactNumber: true }))}
                      placeholder="01XXXXXXXXX"
                      maxLength={20}
                      className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none transition focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                    />
                    {touched.contactNumber && <FieldError message={validation.errors.contactNumber} />}
                  </label>

                  <label className="block">
                    <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#274635]">
                      <MapPin size={14} className="text-[#5f8a52]" /> Delivery address
                    </span>
                    <textarea
                      value={delivery.address}
                      onChange={(e) => setDelivery((d) => ({ ...d, address: e.target.value }))}
                      onBlur={() => setTouched((t) => ({ ...t, address: true }))}
                      placeholder="House, road, area, city"
                      rows={4}
                      maxLength={300}
                      className="w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 py-3 text-sm text-[#203b27] outline-none transition focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
                    />
                    {touched.address && <FieldError message={validation.errors.address} />}
                  </label>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={refreshQuote}
                    disabled={quoteLoading || !cart.items.length}
                    className="inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-4 py-2.5 text-xs font-bold text-[#2c6b3c] transition hover:bg-[#f2f8ef] disabled:opacity-60"
                  >
                    {quoteLoading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                    Refresh quote
                  </button>
                  {validation.valid && !quoteError && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4f7a56]">
                      <CheckCircle2 size={14} /> Delivery details look good.
                    </span>
                  )}
                </div>
                {quoteError && (
                  <p className="mt-3 rounded-xl border border-[#f0d8d2] bg-[#fff8f6] px-4 py-3 text-xs text-[#8c4e44]">
                    {quoteError}
                  </p>
                )}
              </div>

              <div className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)] sm:p-6">
                <h2 className="text-base font-black text-[#203b27]">Payment method</h2>
                <p className="mt-1 text-xs text-[#829084]">
                  Choose how you want to pay. SSLCommerz will redirect you to a secure hosted payment page.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${paymentMethod === "COD" ? "border-[#7db283] bg-[#f4faf2] ring-2 ring-[#dcebd6]" : "border-[#dce8d9] bg-white hover:border-[#b9d4b4]"}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="COD"
                      checked={paymentMethod === "COD"}
                      onChange={() => setPaymentMethod("COD")}
                      className="mt-1 accent-[#28733a]"
                    />
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#edf5ea] text-[#3f7048]">
                      <Banknote size={19} />
                    </span>
                    <span>
                      <span className="block text-sm font-extrabold text-[#203b27]">Cash on Delivery</span>
                      <span className="mt-0.5 block text-xs leading-5 text-[#708272]">Pay when your order is delivered.</span>
                    </span>
                  </label>

                  <label className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${paymentMethod === "SSLCOMMERZ" ? "border-[#7db283] bg-[#f4faf2] ring-2 ring-[#dcebd6]" : "border-[#dce8d9] bg-white hover:border-[#b9d4b4]"}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="SSLCOMMERZ"
                      checked={paymentMethod === "SSLCOMMERZ"}
                      onChange={() => setPaymentMethod("SSLCOMMERZ")}
                      className="mt-1 accent-[#28733a]"
                    />
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8f0fa] text-[#345a86]">
                      <CreditCard size={19} />
                    </span>
                    <span>
                      <span className="block text-sm font-extrabold text-[#203b27]">Pay online (SSLCommerz)</span>
                      <span className="mt-0.5 block text-xs leading-5 text-[#708272]">Card / mobile banking via secure gateway.</span>
                    </span>
                  </label>
                </div>
              </div>
            </motion.section>

            <motion.aside
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reducedMotion ? 0 : 0.05 }}
              className="rounded-3xl border border-[#e6ede2] bg-white p-6 shadow-[0_8px_30px_rgba(25,55,31,.04)] lg:sticky lg:top-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-black text-[#203b27]">Order summary</h2>
                {displayQuote?.storeName && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f8f2] px-3 py-1 text-[10px] font-bold text-[#56705a]">
                    <Store size={12} /> {displayQuote.storeName}
                  </span>
                )}
              </div>

              <div className="mt-4 max-h-72 space-y-3 overflow-auto pr-1">
                {itemsForSummary.map((item) => (
                  <div key={item.itemId || item.productId} className="flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-semibold text-[#2b4432]">{item.productName}</p>
                      <p className="mt-0.5 text-xs text-[#829084]">
                        {item.quantity} × {formatMinor(item.unitPriceMinor)}
                      </p>
                    </div>
                    <p className="shrink-0 font-bold text-[#203b27]">{formatMinor(item.lineTotalMinor)}</p>
                  </div>
                ))}
              </div>

              <dl className="mt-5 space-y-3 border-t border-[#edf3eb] pt-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#6f8271]">Subtotal</dt>
                  <dd className="font-semibold text-[#203b27]">{formatMinor(subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#6f8271]">Discount</dt>
                  <dd className={`font-semibold ${discount > 0 ? "text-[#2f6b32]" : "text-[#203b27]"}`}>
                    {discount > 0 ? `- ${formatMinor(discount)}` : formatMinor(0)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#6f8271]">Delivery fee</dt>
                  <dd className="font-semibold text-[#203b27]">
                    {deliveryFee === null ? <span className="text-[#829084]">Calculated from quote</span> : formatMinor(deliveryFee)}
                  </dd>
                </div>
                <div className="border-t border-[#edf3eb] pt-3">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-base font-black text-[#203b27]">Total payable</dt>
                    <dd className="text-xl font-black text-[#245d31]">{formatMinor(total)}</dd>
                  </div>
                </div>
              </dl>

              {placeError && (
                <div className="mt-4 rounded-xl border border-[#f0d8d2] bg-[#fff8f6] px-4 py-3 text-xs leading-5 text-[#8c4e44]">
                  {placeError}
                </div>
              )}

              <button
                type="button"
                onClick={placeOrder}
                disabled={placing || cartLoading || !cart.items.length}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#28733a] px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(40,115,58,.2)] transition hover:bg-[#1f5d2f] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {placing ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
                {placing
                  ? paymentMethod === "SSLCOMMERZ"
                    ? "Placing order & opening payment..."
                    : "Placing order..."
                  : "Place order"}
              </button>

              <p className="mt-4 text-center text-[11px] leading-5 text-[#829084]">
                By placing the order, you confirm the delivery details. Final prices and stock are validated by the server.
              </p>
              {!canQuote && cart.items.length > 0 && (
                <p className="mt-2 text-center text-[11px] text-[#8a6a3e]">
                  Enter valid delivery details to calculate the final delivery fee.
                </p>
              )}
            </motion.aside>
          </div>
        )}
      </div>
    </main>
  );
}
