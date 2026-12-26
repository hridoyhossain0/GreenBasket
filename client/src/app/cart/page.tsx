"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingBasket,
  Store,
  Trash2,
} from "lucide-react";

import { ApiError, getErrorMessage } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole, roleLabel, signInHref } from "@/lib/auth-helpers";
import { CART_EVENT, clearCart, getCart, removeCartItem, updateCartItem, type Cart } from "@/lib/cart";
import { formatMinor } from "@/lib/products";
import { toast } from "@/lib/toast";

export default function CartPage() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { data: session, isPending } = authClient.useSession();
  const sessionUser = session?.user as { id?: string; role?: string } | undefined;
  const role = sessionUser?.role;

  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!sessionUser?.id) {
      router.replace(signInHref("/cart"));
      return;
    }
    if (role !== "CUSTOMER") {
      router.replace(dashboardForRole(role));
    }
  }, [isPending, sessionUser?.id, role, router]);

  useEffect(() => {
    if (isPending || role !== "CUSTOMER") return;
    let cancelled = false;
    void (async () => {
      try {
        const next = await getCart();
        if (cancelled) return;
        setCart(next);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof ApiError ? err : new ApiError(500, "UNKNOWN", getErrorMessage(err, "Unable to load cart.")));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    const onUpdate = () => {
      void (async () => {
        try {
          const next = await getCart();
          if (!cancelled) { setCart(next); setError(null); }
        } catch { /* keep current cart on background refresh errors */ }
      })();
    };
    window.addEventListener(CART_EVENT, onUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener(CART_EVENT, onUpdate);
    };
  }, [isPending, role]);

  async function reloadCart() {
    setLoading(true);
    try {
      const next = await getCart();
      setCart(next);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(500, "UNKNOWN", getErrorMessage(err, "Unable to load cart.")));
    } finally {
      setLoading(false);
    }
  }

  async function changeQuantity(itemId: string, quantity: number) {
    if (busyItemId) return;
    setBusyItemId(itemId);
    try {
      const next = await updateCartItem(itemId, quantity);
      setCart(next);
    } catch (err) {
      toast(getErrorMessage(err, "Could not update quantity."), "error");
      await reloadCart();
    } finally {
      setBusyItemId(null);
    }
  }

  async function removeItem(itemId: string) {
    if (busyItemId) return;
    setBusyItemId(itemId);
    try {
      const next = await removeCartItem(itemId);
      setCart(next);
      toast("Item removed from cart.", "info");
    } catch (err) {
      toast(getErrorMessage(err, "Could not remove item."), "error");
      await reloadCart();
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleClear() {
    if (clearing || !cart || cart.items.length === 0) return;
    if (!window.confirm("Clear all items from your cart?")) return;
    setClearing(true);
    try {
      const next = await clearCart();
      setCart(next);
      toast("Cart cleared.", "info");
    } catch (err) {
      toast(getErrorMessage(err, "Could not clear cart."), "error");
    } finally {
      setClearing(false);
    }
  }

  if (isPending) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
          <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading cart...
        </div>
      </main>
    );
  }

  if (!sessionUser) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
        <p className="text-sm font-bold text-[#58715a]">Redirecting to sign in...</p>
      </main>
    );
  }

  if (role !== "CUSTOMER") {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#e6ede2] bg-white p-8 text-center shadow-sm">
          <AlertCircle size={34} className="mx-auto mb-3 text-[#b45b4c]" />
          <h1 className="font-[family:var(--font-display)] text-2xl font-bold text-[#1f3d28]">Cart is for customers</h1>
          <p className="mt-2 text-sm leading-6 text-[#6b7d6d]">
            You are signed in as <span className="font-semibold">{roleLabel(role)}</span>. Shopping cart actions are only available to Customer accounts.
          </p>
          <Link href={dashboardForRole(role)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white">
            Go to your dashboard <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fbfcf8] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/shop" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#347540] hover:text-[#1e5a2d]">
              <ArrowLeft size={15} /> Continue shopping
            </Link>
            <h1 className="mt-2 font-[family:var(--font-display)] text-3xl font-bold tracking-tight text-[#183221] sm:text-4xl">
              My cart
            </h1>
            <p className="mt-1 text-sm text-[#708272]">
              Review your items, update quantities, then proceed to checkout when you&apos;re ready.
            </p>
          </div>
          {cart && cart.items.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              disabled={clearing}
              className="inline-flex items-center gap-2 rounded-full border border-[#eadedd] bg-white px-4 py-2.5 text-xs font-bold text-[#8a4a44] transition hover:bg-[#fff7f6] disabled:opacity-60"
            >
              {clearing ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Clear cart
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,.9fr)]">
            <div className="h-72 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
            <div className="h-72 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
            <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
            <h2 className="font-extrabold text-[#693c35]">Could not load your cart</h2>
            <p className="mt-2 text-sm text-[#92665e]">{getErrorMessage(error)}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void reloadCart();
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
            >
              Try again
            </button>
          </div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-16 text-center shadow-[0_8px_30px_rgba(25,55,31,.03)]">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#edf5ea] text-[#4f8a57]">
              <ShoppingBasket size={30} />
            </span>
            <h2 className="mt-4 font-[family:var(--font-display)] text-2xl font-bold text-[#203b27]">Your cart is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#708272]">
              Add fresh groceries from the shop. You can review delivery details and choose payment at checkout.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(40,115,58,.18)] transition hover:bg-[#1f5d2f]"
            >
              Browse products <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,.9fr)] lg:items-start">
            <section className="space-y-4">
              <div className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf3eb] pb-4">
                  <div>
                    <p className="text-sm font-black text-[#203b27]">
                      {cart.itemCount} item{cart.itemCount === 1 ? "" : "s"} in cart
                    </p>
                    {cart.storeName && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#708272]">
                        <Store size={13} className="text-[#4f8a57]" /> From {cart.storeName}
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-[#829084]">Prices are confirmed again at checkout.</p>
                </div>

                <div className="divide-y divide-[#eef3eb]">
                  {cart.items.map((item, index) => {
                    const busy = busyItemId === item.itemId;
                    const lineWasDiscounted =
                      item.discountedPriceMinor !== null && item.discountedPriceMinor < item.regularPriceMinor;
                    return (
                      <motion.div
                        key={item.itemId}
                        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18, delay: reducedMotion ? 0 : index * 0.03 }}
                        className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-4">
                          <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-[#e2ebe0] bg-[#f5f9f2] sm:h-24 sm:w-24">
                            {item.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover" />
                            ) : (
                              <ShoppingBag size={24} className="text-[#8aa28c]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/products/${encodeURIComponent(item.productId)}`}
                              className="line-clamp-2 text-sm font-extrabold text-[#203b27] hover:text-[#28733a] sm:text-base"
                            >
                              {item.productName}
                            </Link>
                            <p className="mt-1 text-xs text-[#7b8c7d]">
                              {item.unit}
                              {item.stockQuantity <= 5 ? (
                                <span className={item.stockQuantity <= 0 ? "ml-2 font-semibold text-[#b45b4c]" : "ml-2 font-semibold text-[#a06a1f]"}>
                                  {item.stockQuantity <= 0 ? "Out of stock" : `Only ${item.stockQuantity} left`}
                                </span>
                              ) : null}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="text-sm font-black text-[#245d31]">{formatMinor(item.unitPriceMinor)}</span>
                              {lineWasDiscounted && (
                                <span className="text-xs text-[#97a599] line-through">{formatMinor(item.regularPriceMinor)}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
                          <div className="inline-flex items-center rounded-full border border-[#dce8d9] bg-[#fbfdf9] p-1">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.productName}`}
                              onClick={() => changeQuantity(item.itemId, item.quantity - 1)}
                              disabled={busy || item.quantity <= 1}
                              className="grid h-9 w-9 place-items-center rounded-full text-[#3d6a45] transition hover:bg-[#eef6eb] disabled:opacity-40"
                            >
                              <Minus size={15} />
                            </button>
                            <span className="min-w-10 text-center text-sm font-extrabold text-[#203b27]">
                              {busy ? <Loader2 size={14} className="mx-auto animate-spin" /> : item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${item.productName}`}
                              onClick={() => changeQuantity(item.itemId, item.quantity + 1)}
                              disabled={busy || item.quantity >= item.stockQuantity}
                              className="grid h-9 w-9 place-items-center rounded-full text-[#3d6a45] transition hover:bg-[#eef6eb] disabled:opacity-40"
                            >
                              <Plus size={15} />
                            </button>
                          </div>

                          <div className="text-right">
                            <p className="text-base font-black text-[#203b27]">{formatMinor(item.lineTotalMinor)}</p>
                            <button
                              type="button"
                              onClick={() => removeItem(item.itemId)}
                              disabled={busy}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#a14b3f] hover:text-[#833a31] disabled:opacity-50"
                            >
                              <Trash2 size={12} /> Remove
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </section>

            <aside className="rounded-3xl border border-[#e6ede2] bg-white p-6 shadow-[0_8px_30px_rgba(25,55,31,.04)] lg:sticky lg:top-6">
              <h2 className="text-lg font-black text-[#203b27]">Order summary</h2>
              <p className="mt-1 text-xs text-[#829084]">Delivery address and payment method are selected at checkout.</p>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#6f8271]">Subtotal</dt>
                  <dd className="font-semibold text-[#203b27]">{formatMinor(cart.subtotalMinor)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#6f8271]">Product discount</dt>
                  <dd className={`font-semibold ${cart.discountMinor > 0 ? "text-[#2f6b32]" : "text-[#203b27]"}`}>
                    {cart.discountMinor > 0 ? `- ${formatMinor(cart.discountMinor)}` : formatMinor(0)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#6f8271]">Delivery fee</dt>
                  <dd className="font-semibold text-[#6f8271]">Calculated at checkout</dd>
                </div>
                <div className="border-t border-[#edf3eb] pt-3">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-base font-black text-[#203b27]">Estimated total</dt>
                    <dd className="text-xl font-black text-[#245d31]">
                      {formatMinor(Math.max(0, cart.subtotalMinor - cart.discountMinor))}
                    </dd>
                  </div>
                  <p className="mt-1 text-[11px] text-[#8b9c8d]">Final total may include a delivery fee.</p>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => router.push("/checkout")}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#28733a] px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(40,115,58,.2)] transition hover:bg-[#1f5d2f]"
              >
                Proceed to checkout <ArrowRight size={16} />
              </button>
              <p className="mt-4 text-center text-[11px] leading-5 text-[#829084]">
                You&apos;ll enter delivery details and choose Cash on Delivery or SSLCommerz on the next step.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
