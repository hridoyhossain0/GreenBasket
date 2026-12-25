"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBasket,
  Store,
  Truck,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { authClient } from "@/lib/auth-client";
import {
  formatPrice,
  getProductById,
  productCategoryName,
  productDiscountPercent,
  productDiscountPrice,
  productIsAvailable,
  type Product,
} from "@/lib/products";
import { consumePendingCartAdd, handleAddToCart } from "@/lib/cart";
import { getErrorMessage } from "@/lib/api";
import { dashboardForRole, roleLabel, signInHref } from "@/lib/auth-helpers";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=85";

function ProductDetailsContent() {
  const params = useParams<{ id: string }>();
  const productId = params?.id ?? "";
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { data: session, isPending: authPending } = authClient.useSession();

  const sessionUser = session?.user as
    | { id?: string; role?: string; name?: string }
    | undefined;
  const role = sessionUser?.role;
  const isCustomer = role === "CUSTOMER";

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const pendingAddHandled = useRef(false);

  // Complete an add-to-basket action that was queued before login.
  useEffect(() => {
    if (pendingAddHandled.current || !isCustomer) return;
    pendingAddHandled.current = true;
    void consumePendingCartAdd();
  }, [isCustomer]);

  // Product details are authentication-gated; preserve the intended URL for Login.
  useEffect(() => {
    if (authPending) return;
    if (!sessionUser) {
      router.replace(signInHref(productId ? `/products/${productId}` : "/shop"));
    }
  }, [authPending, sessionUser, productId, router]);

  useEffect(() => {
    if (authPending || !sessionUser || !productId) return;
    let cancelled = false;

    getProductById(productId)
      .then((result) => {
        if (cancelled) return;
        setProduct(result);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setProduct(null);
        setError(getErrorMessage(err, "Unable to load this product."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authPending, sessionUser, productId, reloadKey]);

  const retry = useCallback(() => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  }, []);

  async function addToCart() {
    if (!product || !isCustomer || adding) return;
    setAdding(true);
    try {
      await handleAddToCart(
        product,
        quantity,
        `/products/${product._id}`,
        (href) => router.push(href),
      );
    } finally {
      setAdding(false);
    }
  }

  if (authPending) {
    return (
      <main className="grid min-h-[65vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="w-full max-w-sm animate-pulse space-y-4">
          <div className="aspect-[4/3] rounded-3xl bg-[#eaf0e6]" />
          <div className="h-5 w-2/3 rounded bg-[#eaf0e6]" />
          <div className="h-4 w-1/2 rounded bg-[#eaf0e6]" />
        </div>
      </main>
    );
  }

  if (!sessionUser) {
    return (
      <main className="grid min-h-[65vh] place-items-center bg-[#fbfcf8] px-5 text-center">
        <div className="max-w-sm">
          <ShoppingBasket size={34} className="mx-auto mb-3 text-[#80a681]" />
          <h1 className="text-xl font-black text-[#203b27]">Sign in to view product details</h1>
          <p className="mt-2 text-sm text-[#829084]">
            Redirecting you to Login so we can bring you back to this product.
          </p>
          <Link
            href={signInHref(productId ? `/products/${productId}` : "/shop")}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
          >
            Go to Login <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="grid min-h-[65vh] place-items-center bg-[#fbfcf8] px-5">
        <div className="w-full max-w-sm animate-pulse space-y-4">
          <div className="aspect-[4/3] rounded-3xl bg-[#eaf0e6]" />
          <div className="h-5 w-2/3 rounded bg-[#eaf0e6]" />
          <div className="h-4 w-1/2 rounded bg-[#eaf0e6]" />
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen bg-[#fbfcf8] text-[#203b27]">
        <div className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#638267] transition hover:text-[#28733a]"
          >
            <ArrowLeft size={17} /> Back to shop
          </Link>
          <div className="mt-16 text-center">
            <ShoppingBasket size={38} className="mx-auto mb-3 text-[#80a681]" />
            <h1 className="text-2xl font-black text-[#203b27]">Product unavailable</h1>
            <p className="mt-2 text-sm text-[#829084]">
              {error || "This product could not be found."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-5 py-3 text-sm font-bold text-[#2c6b3c]"
              >
                <RefreshCw size={15} /> Try again
              </button>
              <Link
                href="/shop"
                className="inline-flex rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
              >
                Back to shop
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const discounted = productDiscountPrice(product);
  const available = productIsAvailable(product);
  const stock = product.stock;
  const maxQuantity = available ? Math.min(Math.max(stock, 1), 100) : 1;

  return (
    <main className="min-h-screen bg-[#fbfcf8] text-[#203b27]">
      <div className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#638267] transition hover:text-[#28733a]"
        >
          <ArrowLeft size={17} /> Back to shop
        </Link>

        {!isCustomer && (
          <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#d8e8d2] bg-[#f3f9ef] px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm font-semibold text-[#3c5c42]">
              You are signed in as {roleLabel(role)}. Only Customer accounts can add products to a
              cart.
            </p>
            <Link
              href={dashboardForRole(role)}
              className="rounded-full bg-[#214F34] px-4 py-2 text-xs font-bold text-white"
            >
              Go to dashboard
            </Link>
          </div>
        )}

        <div className="mt-7 grid gap-9 lg:grid-cols-2 lg:gap-14">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="relative overflow-hidden rounded-[2rem] bg-[#eff5eb]"
          >
            <div className="aspect-square sm:aspect-[5/4]">
              <img
                src={product.image || FALLBACK_IMAGE}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>
            {discounted !== undefined && (
              <span className="absolute left-5 top-5 rounded-full bg-[#e5f4d9] px-4 py-2 text-xs font-extrabold text-[#2f6b32]">
                Save {productDiscountPercent(product)}%
              </span>
            )}
            {!available && (
              <span className="absolute inset-0 grid place-items-center bg-white/60 text-base font-extrabold text-[#4b5d4d] backdrop-blur-[2px]">
                Out of stock
              </span>
            )}
          </motion.div>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="flex flex-col justify-center"
          >
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#6d9a68]">
              {productCategoryName(product)}
            </p>
            <h1 className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-3 text-sm leading-7 text-[#7b897d]">
              {product.description ||
                "A carefully selected grocery essential from one of our trusted local stores."}
            </p>

            <div className="mt-6 flex flex-wrap items-end gap-3">
              <span className="text-3xl font-black text-[#245d31]">
                {formatPrice(discounted ?? product.price)}
              </span>
              {discounted !== undefined && (
                <span className="pb-1 text-base text-[#9aa69a] line-through">
                  {formatPrice(product.price)}
                </span>
              )}
              {discounted !== undefined && (
                <span className="mb-1 rounded-full bg-[#e9f7d9] px-2.5 py-1 text-[11px] font-extrabold text-[#2f6b32]">
                  {Math.round(product.price - discounted)} BDT off
                </span>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-[#e7eee4] bg-white p-4 sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#91a092]">Unit</p>
                <p className="mt-1 text-sm font-bold">{product.unit}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#91a092]">
                  Availability
                </p>
                <p
                  className={`mt-1 text-sm font-bold ${
                    available ? "text-[#43864a]" : "text-[#b45b4c]"
                  }`}
                >
                  {available ? "In stock" : "Out of stock"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#91a092]">
                  Stock
                </p>
                <p className="mt-1 text-sm font-bold">{stock} units available</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#91a092]">
                  Category
                </p>
                <p className="mt-1 text-sm font-bold">{productCategoryName(product)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#91a092]">
                  Regular price
                </p>
                <p className="mt-1 text-sm font-bold">{formatPrice(product.price)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#91a092]">
                  Discounted price
                </p>
                <p className="mt-1 text-sm font-bold">
                  {discounted !== undefined ? formatPrice(discounted) : "No discount"}
                </p>
              </div>
            </div>

            {isCustomer ? (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <div className="flex h-12 items-center justify-between rounded-full border border-[#dce8d9] bg-white px-2 sm:w-36">
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    disabled={quantity <= 1 || adding}
                    aria-label="Decrease quantity"
                    className="grid h-9 w-9 place-items-center rounded-full text-[#347540] hover:bg-[#eff7ec] disabled:opacity-30"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="text-sm font-extrabold" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
                    disabled={quantity >= maxQuantity || adding}
                    aria-label="Increase quantity"
                    className="grid h-9 w-9 place-items-center rounded-full text-[#347540] hover:bg-[#eff7ec] disabled:opacity-30"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={!available || adding}
                  onClick={() => void addToCart()}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#28733a] px-6 text-sm font-extrabold text-white shadow-lg shadow-[#28733a]/15 transition hover:-translate-y-0.5 hover:bg-[#1e5a2d] disabled:cursor-not-allowed disabled:bg-[#aab8aa] disabled:hover:translate-y-0"
                >
                  <ShoppingBasket size={18} />
                  {adding
                    ? "Adding to basket…"
                    : available
                      ? "Add to basket"
                      : "Out of stock"}
                </button>
              </div>
            ) : (
              <div className="mt-6 rounded-full border border-[#e0eadd] bg-[#f7faf5] px-5 py-3.5 text-center text-xs font-semibold text-[#6b806d]">
                Add to Cart is available for Customer accounts only.
              </div>
            )}

            <div className="mt-6 grid gap-3 border-t border-[#e8eee7] pt-5 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf6e8] text-[#347540]">
                  <Truck size={19} />
                </span>
                <div>
                  <p className="text-xs font-extrabold">Local store delivery</p>
                  <p className="mt-1 text-[11px] text-[#829084]">
                    Delivery details confirmed at checkout
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf6e8] text-[#347540]">
                  <ShieldCheck size={19} />
                </span>
                <div>
                  <p className="text-xs font-extrabold">Secure checkout</p>
                  <p className="mt-1 text-[11px] text-[#829084]">
                    Choose an available payment method
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 rounded-2xl bg-[#f0f6ec] p-5">
              <h2 className="flex items-center gap-2 font-extrabold">
                <Store size={18} className="text-[#347540]" /> Store information
              </h2>
              <p className="mt-2 text-sm font-semibold">{product.storeName}</p>
              <p className="mt-1 text-xs leading-5 text-[#7b897d]">
                Verified GreenBasket partner store · Store ID {product.storeId}
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-[65vh] place-items-center bg-[#fbfcf8] px-5">
          <div className="w-full max-w-sm animate-pulse space-y-4">
            <div className="aspect-[4/3] rounded-3xl bg-[#eaf0e6]" />
            <div className="h-5 w-2/3 rounded bg-[#eaf0e6]" />
            <div className="h-4 w-1/2 rounded bg-[#eaf0e6]" />
          </div>
        </main>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}
