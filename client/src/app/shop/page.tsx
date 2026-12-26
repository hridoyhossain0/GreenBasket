"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowRight, Filter, Loader2, RefreshCw, Search, ShoppingBasket, SlidersHorizontal, X } from "lucide-react";

import { getErrorMessage } from "@/lib/api";
import {
  formatPrice,
  getProductCategories,
  getProducts,
  productCategoryName,
  productDiscountPercent,
  productDiscountPrice,
  productIsAvailable,
  type Category,
  type Product,
  type ProductQuery,
  type ProductSort,
} from "@/lib/products";
import { handleAddToCart } from "@/lib/cart";
import { authClient } from "@/lib/auth-client";

const SORT_OPTIONS: Array<{ value: ProductSort; label: string }> = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name_asc", label: "Name: A-Z" },
  { value: "discount_desc", label: "Biggest discount" },
];

function readSort(value: string | null): ProductSort {
  return SORT_OPTIONS.some((o) => o.value === value) ? (value as ProductSort) : "newest";
}

function ProductCard({
  product,
  onAdd,
  adding,
}: {
  product: Product;
  onAdd: (product: Product) => void;
  adding: boolean;
}) {
  const available = productIsAvailable(product);
  const discountPrice = productDiscountPrice(product) ?? product.price;
  const discountPct = productDiscountPercent(product);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#e6ede2] bg-white shadow-[0_8px_30px_rgba(25,55,31,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(25,55,31,.08)]">
      <Link href={`/products/${encodeURIComponent(product._id)}`} className="relative block aspect-[4/3.6] overflow-hidden bg-[#f4f8f2]">
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-[#8aa28c]">
            <ShoppingBasket size={34} />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {discountPct > 0 && (
            <span className="rounded-full bg-[#f0a23a] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-sm">
              {discountPct}% off
            </span>
          )}
          {!available && (
            <span className="rounded-full bg-[#5f6f62]/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white">
              Out of stock
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#7a9a67]">
          {productCategoryName(product)}
        </p>
        <Link href={`/products/${encodeURIComponent(product._id)}`} className="mt-1 line-clamp-2 text-sm font-extrabold text-[#203b27] hover:text-[#28733a]">
          {product.name}
        </Link>
        <p className="mt-1 text-xs text-[#829084]">{product.unit}</p>
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#708272]">{product.description}</p>

        <div className="mt-auto pt-4">
          <div className="flex items-end gap-2">
            <span className="text-lg font-black text-[#245d31]">{formatPrice(discountPrice)}</span>
            {discountPct > 0 && <span className="pb-0.5 text-xs text-[#97a599] line-through">{formatPrice(product.price)}</span>}
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => onAdd(product)}
              disabled={!available || adding}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#28733a] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1f5d2f] disabled:cursor-not-allowed disabled:bg-[#c8d5c5] disabled:text-[#6e7e70]"
            >
              {adding ? <Loader2 size={14} className="animate-spin" /> : <ShoppingBasket size={14} />}
              {available ? "Add to cart" : "Unavailable"}
            </button>
            <Link
              href={`/products/${encodeURIComponent(product._id)}`}
              className="inline-flex items-center justify-center rounded-full border border-[#d6e4d2] bg-white px-4 py-2.5 text-xs font-bold text-[#2c6b3c] transition hover:bg-[#f2f8ef]"
              aria-label={`View ${product.name}`}
            >
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function ShopContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reducedMotion = useReducedMotion();
  const { data: session } = authClient.useSession();
  const sessionRole = (session?.user as { role?: string } | undefined)?.role;
  const isCustomer = sessionRole === "CUSTOMER";

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get("q") ?? "";
  const categoryId = searchParams.get("categoryId") ?? "";
  const discounted = searchParams.get("discounted") === "true";
  const inStock = searchParams.get("inStock") === "true";
  const sort = readSort(searchParams.get("sort"));
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  // search input is uncontrolled; URL param `q` is the source of truth.

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === "" || value === "false") next.delete(key);
        else next.set(key, value);
      }
      if (!("page" in patch)) next.set("page", "1");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    let cancelled = false;
    getProductCategories()
      .then((data) => {
        if (!cancelled) setCategories(data);
      })
      .catch(() => {
        /* category filter is optional */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setLoading(true);
    });
    const query: ProductQuery = {
      page,
      limit: 12,
      sort,
      ...(q ? { q } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(discounted ? { discounted: true } : {}),
      ...(inStock ? { inStock: true } : {}),
    };
    getProducts(query)
      .then((result) => {
        if (cancelled) return;
        setProducts(result.products);
        setTotal(result.total);
        setTotalPages(Math.max(1, result.totalPages));
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setProducts([]);
        setTotal(0);
        setTotalPages(1);
        setError(getErrorMessage(err, "Unable to load products."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [q, categoryId, discounted, inStock, sort, page, reloadKey]);

  function submitSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const value = String(formData.get("q") ?? "").trim();
    updateParams({ q: value, page: "1" });
    setMobileFiltersOpen(false);
  }

  async function addToCart(product: Product) {
    if (addingProductId) return;
    if (!isCustomer && sessionRole && sessionRole !== "CUSTOMER") {
      // Let shared handler show role-appropriate message.
    }
    setAddingProductId(product._id);
    try {
      const returnTo = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      await handleAddToCart(product, 1, returnTo, (href) => router.push(href));
    } finally {
      setAddingProductId(null);
    }
  }

  const hasFilters = Boolean(q || categoryId || discounted || inStock || sort !== "newest");

  return (
    <main className="min-h-screen bg-[#fbfcf8] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[.22em] text-[#6d8b5f]">GreenBasket marketplace</p>
            <h1 className="mt-1 font-[family:var(--font-display)] text-3xl font-bold tracking-tight text-[#183221] sm:text-4xl">
              Shop fresh groceries
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#708272]">
              Search real products from active stores, filter by category and offers, and add items to your cart.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 self-start rounded-full border border-[#d6e4d2] bg-white px-4 py-2.5 text-xs font-bold text-[#2c6b3c] lg:hidden"
          >
            <SlidersHorizontal size={14} /> Filters {hasFilters ? "• active" : ""}
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className={`${mobileFiltersOpen ? "block" : "hidden"} h-fit lg:sticky lg:top-6 lg:block`}>
            <div className="rounded-3xl border border-[#e6ede2] bg-white p-5 shadow-[0_8px_30px_rgba(25,55,31,.04)]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-black text-[#203b27]">
                  <Filter size={16} className="text-[#4f8a57]" /> Filters
                </h2>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      router.replace(pathname);
                    }}
                    className="text-xs font-bold text-[#8a4a44] hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <form onSubmit={submitSearch} className="mt-4">
                <label htmlFor="shop-search" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                  Search
                </label>
                <div className="relative">
                  <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7a8e7c]" />
                  <input
                    key={q}
                    id="shop-search"
                    name="q"
                    type="text"
                    defaultValue={q}
                    placeholder="Search products..."
                    className="h-11 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] pl-9 pr-3 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:ring-4 focus:ring-[#548B5D]/10"
                  />
                </div>
                <button type="submit" className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-[#28733a] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#1f5d2f]">
                  Apply search
                </button>
              </form>

              <div className="mt-5">
                <label htmlFor="shop-category" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                  Category
                </label>
                <select
                  id="shop-category"
                  value={categoryId}
                  onChange={(e) => updateParams({ categoryId: e.target.value || null })}
                  className="h-11 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 text-sm font-semibold text-[#203b27] outline-none focus:border-[#548B5D]"
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-5">
                <label htmlFor="shop-sort" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                  Sort by
                </label>
                <select
                  id="shop-sort"
                  value={sort}
                  onChange={(e) => updateParams({ sort: e.target.value })}
                  className="h-11 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 text-sm font-semibold text-[#203b27] outline-none focus:border-[#548B5D]"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-5 space-y-3 border-t border-[#eef3eb] pt-5">
                <label className="flex items-center gap-3 text-sm font-semibold text-[#3f5a46]">
                  <input
                    type="checkbox"
                    checked={discounted}
                    onChange={(e) => updateParams({ discounted: e.target.checked ? "true" : null })}
                    className="h-4 w-4 rounded border-[#c9d8c4] accent-[#28733a]"
                  />
                  Discounted only
                </label>
                <label className="flex items-center gap-3 text-sm font-semibold text-[#3f5a46]">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => updateParams({ inStock: e.target.checked ? "true" : null })}
                    className="h-4 w-4 rounded border-[#c9d8c4] accent-[#28733a]"
                  />
                  In stock only
                </label>
              </div>
            </div>
          </aside>

          <section className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#708272]">
                {loading ? "Loading products..." : `${total} product${total === 1 ? "" : "s"} found`}
                {q ? <span className="font-semibold text-[#3f5a46]"> for “{q}”</span> : ""}
              </p>
              {q && (
                <button
                  type="button"
                  onClick={() => {
                    updateParams({ q: null });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#eadedd] bg-white px-3 py-1.5 text-xs font-bold text-[#8a4a44]"
                >
                  <X size={13} /> Clear search
                </button>
              )}
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="h-96 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
                <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
                <h2 className="font-extrabold text-[#693c35]">Could not load products</h2>
                <p className="mt-2 text-sm text-[#92665e]">{error}</p>
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
                >
                  <RefreshCw size={15} /> Try again
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-16 text-center">
                <ShoppingBasket size={32} className="mx-auto mb-3 text-[#80a681]" />
                <h2 className="font-extrabold text-[#2a4330]">No products found</h2>
                <p className="mt-2 text-sm text-[#829084]">
                  Try a different search, category, or remove filters.
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      router.replace(pathname);
                    }}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-2.5 text-sm font-bold text-white"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                >
                  {products.map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      adding={addingProductId === product._id}
                      onAdd={(p) => void addToCart(p)}
                    />
                  ))}
                </motion.div>

                {totalPages > 1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateParams({ page: String(Math.max(1, page - 1)) })}
                      disabled={page <= 1}
                      className="rounded-full border border-[#d6e4d2] bg-white px-4 py-2 text-xs font-bold text-[#2c6b3c] disabled:opacity-45"
                    >
                      Previous
                    </button>
                    <span className="px-3 text-xs font-semibold text-[#708272]">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateParams({ page: String(Math.min(totalPages, page + 1)) })}
                      disabled={page >= totalPages}
                      className="rounded-full border border-[#d6e4d2] bg-white px-4 py-2 text-xs font-bold text-[#2c6b3c] disabled:opacity-45"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-[70vh] place-items-center bg-[#fbfcf8] px-5">
          <div className="flex items-center gap-3 text-sm font-bold text-[#58715a]">
            <Loader2 size={20} className="animate-spin text-[#28733a]" /> Loading shop...
          </div>
        </main>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
