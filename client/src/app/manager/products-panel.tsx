"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Store,
  Upload,
  X,
} from "lucide-react";

import { ApiError, apiFetch, getErrorMessage, type PaginationMeta } from "@/lib/api";
import {
  formatMinor,
  getProductCategories,
  type Category,
} from "@/lib/products";
import { toast } from "@/lib/toast";
import {
  PRODUCT_AVAILABILITY_LABELS,
  PRODUCT_AVAILABILITY_STYLES,
  fetchManagerStore,
  formatDate,
  formatMinorAsInput,
  normalizeManagerProduct,
  parseMajorToMinor,
  type ManagerProduct,
  type ManagerStore,
  type UploadResult,
} from "./manager-types";

const PAGE_SIZE = 8;
const PRODUCT_UNITS = ["kg", "g", "piece", "pack", "liter", "ml", "dozen", "custom"] as const;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 4096;

type ActiveFilter = "" | "true" | "false";

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const dimensions = { width: image.naturalWidth, height: image.naturalHeight };
      URL.revokeObjectURL(objectUrl);
      resolve(dimensions);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("The selected file is not a readable image."));
    };
    image.src = objectUrl;
  });
}

function normalizeUploadResult(raw: unknown): UploadResult {
  const row = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    url: typeof row.url === "string" ? row.url : "",
    storageKey: typeof row.storageKey === "string" ? row.storageKey : "",
    mimeType: typeof row.mimeType === "string" ? row.mimeType : "",
    sizeBytes: typeof row.sizeBytes === "number" ? row.sizeBytes : 0,
    ...(typeof row.width === "number" ? { width: row.width } : {}),
    ...(typeof row.height === "number" ? { height: row.height } : {}),
  };
}

interface ProductFormInitial {
  product: ManagerProduct | null;
}

function ProductFormModal({
  initial,
  store,
  categories,
  onClose,
  onSaved,
}: {
  initial: ProductFormInitial;
  store: ManagerStore | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const product = initial.product;
  const isEdit = Boolean(product);

  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [unit, setUnit] = useState(product?.unit ?? "piece");
  const [regularPrice, setRegularPrice] = useState(
    product ? formatMinorAsInput(product.regularPriceMinor) : "",
  );
  const [discountedPrice, setDiscountedPrice] = useState(
    product ? formatMinorAsInput(product.discountedPriceMinor) : "",
  );
  const [stockQuantity, setStockQuantity] = useState(
    product ? String(product.stockQuantity) : "0",
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    product ? String(product.lowStockThreshold) : "5",
  );
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [imageUrl, setImageUrl] = useState(product?.image.url ?? "");
  const [imageStorageKey, setImageStorageKey] = useState<string | null>(
    product?.image.storageKey ?? null,
  );
  const [imageAltText] = useState<string | null>(product?.image.altText ?? null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeCategories = useMemo(() => categories.filter((category) => category.id), [categories]);
  const selectedCategoryMissing =
    Boolean(categoryId) && !activeCategories.some((category) => category.id === categoryId);

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast("Choose a JPEG, PNG or WebP image.", "error");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast("Image files must be 5 MB or smaller.", "error");
      return;
    }

    setUploading(true);
    try {
      const dimensions = await readImageDimensions(file);
      if (dimensions.width > MAX_IMAGE_DIMENSION || dimensions.height > MAX_IMAGE_DIMENSION) {
        toast(
          `Image dimensions must not exceed ${MAX_IMAGE_DIMENSION}×${MAX_IMAGE_DIMENSION} pixels.`,
          "error",
        );
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      const { data } = await apiFetch<unknown>("/uploads/product-image", {
        method: "POST",
        auth: true,
        body: formData,
      });
      const upload = normalizeUploadResult(data);
      if (!upload.url) {
        throw new Error("The upload did not return an image URL.");
      }
      setImageUrl(upload.url);
      setImageStorageKey(upload.storageKey || null);
      toast("Product image uploaded.", "success");
    } catch (err) {
      toast(getErrorMessage(err, "Could not upload the product image."), "error");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploading) return;

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    if (trimmedName.length < 1 || trimmedName.length > 160) {
      toast("Product name must be between 1 and 160 characters.", "error");
      return;
    }
    if (trimmedDescription.length < 1 || trimmedDescription.length > 5000) {
      toast("Description must be between 1 and 5000 characters.", "error");
      return;
    }
    if (!categoryId) {
      toast("Select a product category.", "error");
      return;
    }
    if (!PRODUCT_UNITS.includes(unit as (typeof PRODUCT_UNITS)[number])) {
      toast("Select a valid unit.", "error");
      return;
    }

    const regularPriceMinor = parseMajorToMinor(regularPrice);
    if (regularPriceMinor === null) {
      toast("Enter a valid regular price greater than 0 with up to 2 decimals.", "error");
      return;
    }
    let discountedPriceMinor: number | null = null;
    if (discountedPrice.trim()) {
      discountedPriceMinor = parseMajorToMinor(discountedPrice);
      if (discountedPriceMinor === null) {
        toast("Enter a valid discounted price with up to 2 decimals.", "error");
        return;
      }
      if (discountedPriceMinor >= regularPriceMinor) {
        toast("Discounted price must be less than the regular price.", "error");
        return;
      }
    }

    if (!/^\d+$/.test(stockQuantity.trim())) {
      toast("Stock quantity must be a non-negative whole number.", "error");
      return;
    }
    if (!/^\d+$/.test(lowStockThreshold.trim())) {
      toast("Low-stock threshold must be a non-negative whole number.", "error");
      return;
    }
    const parsedStock = Number(stockQuantity.trim());
    const parsedThreshold = Number(lowStockThreshold.trim());
    if (!Number.isSafeInteger(parsedStock) || parsedStock < 0 || parsedStock > 1_000_000) {
      toast("Stock quantity must be an integer between 0 and 1,000,000.", "error");
      return;
    }
    if (
      !Number.isSafeInteger(parsedThreshold) ||
      parsedThreshold < 0 ||
      parsedThreshold > 1_000_000
    ) {
      toast("Low-stock threshold must be an integer between 0 and 1,000,000.", "error");
      return;
    }
    if (!imageUrl) {
      toast("Upload a product image before saving.", "error");
      return;
    }

    const payload = {
      categoryId,
      name: trimmedName,
      description: trimmedDescription,
      image: {
        url: imageUrl,
        ...(imageStorageKey ? { storageKey: imageStorageKey } : {}),
        ...(imageAltText ? { altText: imageAltText } : {}),
      },
      unit,
      regularPriceMinor,
      discountedPriceMinor,
      stockQuantity: parsedStock,
      lowStockThreshold: parsedThreshold,
      isFeatured,
    };

    setSaving(true);
    try {
      const { data } = await apiFetch<unknown>(
        isEdit ? `/manager/products/${encodeURIComponent(product!.id)}` : "/manager/products",
        {
          method: isEdit ? "PATCH" : "POST",
          auth: true,
          body: JSON.stringify(payload),
        },
      );
      normalizeManagerProduct(data);
      toast(isEdit ? "Product updated successfully." : "Product created successfully.", "success");
      onSaved();
    } catch (err) {
      toast(
        getErrorMessage(err, isEdit ? "Could not update the product." : "Could not create the product."),
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 overflow-y-auto bg-[#102018]/45 px-4 py-6 backdrop-blur-[2px] sm:py-10"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving && !uploading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-product-form-title"
        className="mx-auto w-full max-w-3xl rounded-3xl border border-[#dce8d9] bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#edf2ea] px-5 py-5 sm:px-7">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#6d9a68]">
              {isEdit ? "Edit product" : "Add product"}
            </p>
            <h2 id="manager-product-form-title" className="mt-0.5 text-xl font-black text-[#203b27]">
              {isEdit ? product?.name : "New catalogue item"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || uploading}
            aria-label="Close product form"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#e1ebe0] text-[#5d7662] transition hover:bg-[#f2f7ef] disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-6 sm:px-7">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                Store name
              </span>
              <input
                type="text"
                value={store?.name ?? (isEdit ? product?.storeName ?? "" : "")}
                readOnly
                className="h-12 w-full cursor-not-allowed rounded-xl border border-[#e2ebe0] bg-[#f4f8f2] px-4 text-sm font-semibold text-[#617264]"
              />
              <span className="mt-1.5 block text-[11px] text-[#8b9c8d]">
                Read-only. Products always belong to your assigned store.
              </span>
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                Category
              </span>
              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                required
                className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 text-sm font-semibold text-[#203b27] outline-none focus:border-[#548B5D]"
              >
                <option value="">Select category</option>
                {selectedCategoryMissing && (
                  <option value={categoryId}>
                    {product?.categoryName ?? "Current category (unavailable)"}
                  </option>
                )}
                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {activeCategories.length === 0 && (
                <span className="mt-1.5 block text-[11px] text-[#a16835]">
                  No active categories were found. Ask an administrator to prepare categories.
                </span>
              )}
            </label>
          </div>

          <label className="block">
            <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
              Product name
            </span>
            <input
              type="text"
              value={name}
              maxLength={160}
              onChange={(event) => setName(event.target.value)}
              required
              placeholder="e.g. Fresh organic spinach"
              className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
              Description
            </span>
            <textarea
              value={description}
              maxLength={5000}
              onChange={(event) => setDescription(event.target.value)}
              required
              rows={4}
              placeholder="Describe the product, freshness and packaging."
              className="w-full resize-y rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 py-3 text-sm leading-6 text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white"
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-3">
            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                Unit
              </span>
              <select
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 text-sm font-semibold text-[#203b27] outline-none focus:border-[#548B5D]"
              >
                {PRODUCT_UNITS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                Regular price (BDT)
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={regularPrice}
                onChange={(event) => setRegularPrice(event.target.value)}
                required
                placeholder="120.00"
                className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                Discounted price (BDT)
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={discountedPrice}
                onChange={(event) => setDiscountedPrice(event.target.value)}
                placeholder="Optional"
                className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white"
              />
            </label>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                Stock quantity
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={1_000_000}
                step={1}
                value={stockQuantity}
                onChange={(event) => setStockQuantity(event.target.value)}
                required
                className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
                Low-stock threshold
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={1_000_000}
                step={1}
                value={lowStockThreshold}
                onChange={(event) => setLowStockThreshold(event.target.value)}
                required
                className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white"
              />
              <span className="mt-1.5 block text-[11px] text-[#8b9c8d]">
                Products at or below this quantity are flagged as low stock.
              </span>
            </label>
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-[#e2ebe0] bg-[#f7fbf5] p-4">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(event) => setIsFeatured(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#28733a]"
            />
            <span>
              <span className="block text-sm font-bold text-[#28432d]">Feature this product</span>
              <span className="mt-0.5 block text-xs text-[#7b8e7d]">
                Featured products can appear in marketplace highlights.
              </span>
            </span>
          </label>

          <div className="rounded-2xl border border-[#e2ebe0] bg-[#fbfdf9] p-4">
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#6d806f]">
              Product image
            </p>
            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="grid h-28 w-36 shrink-0 place-items-center overflow-hidden rounded-2xl border border-[#dce8d9] bg-white">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl} alt="Product preview" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-1 text-[#91a693]">
                    <ImagePlus size={22} />
                    <span className="text-[10px] font-bold">No image</span>
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="manager-product-image"
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#cfe0cb] bg-white px-4 py-2.5 text-xs font-extrabold text-[#2c6b3c] transition hover:bg-[#eff7ec] ${
                    uploading || saving ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  {uploading ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Upload size={15} />
                  )}
                  {uploading ? "Uploading..." : imageUrl ? "Replace image" : "Upload image"}
                </label>
                <input
                  id="manager-product-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading || saving}
                  onChange={handleImageChange}
                  className="sr-only"
                />
                <p className="mt-2 text-[11px] leading-5 text-[#829084]">
                  JPEG, PNG or WebP only, up to 5 MB and 4096×4096 pixels. File contents are
                  validated by the server before storage.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-[#edf2ea] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || uploading}
              className="inline-flex h-11 items-center justify-center rounded-full border border-[#dce8d9] px-5 text-xs font-extrabold text-[#58715a] transition hover:bg-[#f2f7ef] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#28733a] px-6 text-xs font-extrabold text-white transition hover:bg-[#1e5a2d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? "Saving..." : isEdit ? "Save changes" : "Create product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ManagerProductsPanel() {
  const [products, setProducts] = useState<ManagerProduct[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_SIZE,
    totalItems: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [store, setStore] = useState<ManagerStore | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ManagerProduct | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProductCategories()
      .then((items) => {
        if (!cancelled) setCategories(items);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    fetchManagerStore()
      .then((item) => {
        if (!cancelled) setStore(item);
      })
      .catch(() => {
        if (!cancelled) setStore(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (appliedQuery) params.set("q", appliedQuery);
    if (activeFilter) params.set("isActive", activeFilter);

    apiFetch<unknown[]>(`/manager/products?${params.toString()}`, { auth: true })
      .then(({ data, meta: responseMeta }) => {
        if (cancelled) return;
        const items = (Array.isArray(data) ? data : []).map(normalizeManagerProduct);
        setProducts(items);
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
        setProducts([]);
        setError(
          err instanceof ApiError
            ? err
            : new ApiError(500, "UNKNOWN", getErrorMessage(err, "Unable to load products.")),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, appliedQuery, activeFilter, reloadKey]);

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setPage(1);
    setAppliedQuery(query.trim());
    setReloadKey((key) => key + 1);
  }

  function clearFilters() {
    setQuery("");
    setAppliedQuery("");
    setActiveFilter("");
    setPage(1);
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  async function adjustStock(product: ManagerProduct, delta: number) {
    const nextStock = Math.min(1_000_000, Math.max(0, product.stockQuantity + delta));
    if (nextStock === product.stockQuantity) return;
    setBusyId(product.id);
    try {
      const { data } = await apiFetch<unknown>(
        `/manager/products/${encodeURIComponent(product.id)}`,
        {
          method: "PATCH",
          auth: true,
          body: JSON.stringify({ stockQuantity: nextStock }),
        },
      );
      const updated = normalizeManagerProduct(data);
      setProducts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast(`${updated.name} stock is now ${updated.stockQuantity}.`, "success");
    } catch (err) {
      toast(getErrorMessage(err, "Could not update stock."), "error");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleActive(product: ManagerProduct) {
    const nextActive = !product.isActive;
    setBusyId(product.id);
    try {
      const { data } = await apiFetch<unknown>(
        `/manager/products/${encodeURIComponent(product.id)}`,
        {
          method: "PATCH",
          auth: true,
          body: JSON.stringify({ isActive: nextActive }),
        },
      );
      const updated = normalizeManagerProduct(data);
      setProducts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast(
        nextActive
          ? `${updated.name} is now published and available.`
          : `${updated.name} is now unpublished.`,
        "success",
      );
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast(getErrorMessage(err, "Could not update product availability."), "error");
    } finally {
      setBusyId(null);
    }
  }

  async function archiveProduct(product: ManagerProduct) {
    const confirmed = window.confirm(
      `Archive "${product.name}"?\n\nIt will be hidden from the marketplace and new orders, while past order history is preserved.`,
    );
    if (!confirmed) return;
    setBusyId(product.id);
    try {
      await apiFetch<unknown>(`/manager/products/${encodeURIComponent(product.id)}`, {
        method: "DELETE",
        auth: true,
      });
      toast(`${product.name} was archived.`, "success");
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast(getErrorMessage(err, "Could not archive the product."), "error");
    } finally {
      setBusyId(null);
    }
  }

  const hasFilters = Boolean(appliedQuery || activeFilter);
  const totalPages = Math.max(1, meta.totalPages);
  const storeUnavailable =
    error?.code === "NO_STORE_ASSIGNED" || error?.code === "STORE_STATUS_INVALID";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Products & inventory</h2>
          <p className="mt-1 text-sm text-[#829084]">
            Search, add, edit, archive and manage stock and availability for your assigned store.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
          {!storeUnavailable && (
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1e5a2d]"
            >
              <Plus size={15} /> Add product
            </button>
          )}
        </div>
      </div>

      <form
        onSubmit={applyFilters}
        className="flex flex-col gap-3 rounded-3xl border border-[#e6ede2] bg-white p-4 shadow-[0_8px_30px_rgba(25,55,31,.04)] lg:flex-row lg:items-end"
      >
        <label className="flex-1">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#7d8f80]">
            Search products
          </span>
          <input
            type="search"
            value={query}
            maxLength={120}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or description"
            className="h-11 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D]"
          />
        </label>
        <label className="lg:w-52">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#7d8f80]">
            Availability
          </span>
          <select
            value={activeFilter}
            onChange={(event) => {
              setLoading(true);
              setPage(1);
              setActiveFilter(event.target.value as ActiveFilter);
            }}
            className="h-11 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-3 text-sm font-semibold text-[#33513a] outline-none focus:border-[#548B5D]"
          >
            <option value="">All products</option>
            <option value="true">Active / published</option>
            <option value="false">Archived / unpublished</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button
            type="submit"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#28733a] px-5 text-xs font-extrabold text-white transition hover:bg-[#1e5a2d]"
          >
            <Search size={14} /> Apply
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
              ? "Product operations require an assigned active store. Contact an administrator to assign your store."
              : "Product operations are unavailable until your assigned store is reactivated."}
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
          <h3 className="font-extrabold text-[#693c35]">Could not load products</h3>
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
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-14 text-center">
          <Package size={32} className="mx-auto mb-3 text-[#80a681]" />
          <h3 className="font-extrabold">
            {hasFilters ? "No products match your filters" : "No products yet"}
          </h3>
          <p className="mt-2 text-sm text-[#829084]">
            {hasFilters
              ? "Try a different search term or clear the availability filter."
              : "Add your first product to start selling in the marketplace."}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#d6e4d2] bg-white px-5 py-2.5 text-xs font-bold text-[#2c6b3c]"
            >
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setFormOpen(true);
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-2.5 text-xs font-bold text-white"
            >
              <Plus size={15} /> Add product
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#e6ede2] bg-white shadow-[0_8px_30px_rgba(25,55,31,.04)]">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[#f5f9f2] text-[10px] font-extrabold uppercase tracking-[.12em] text-[#718474]">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Availability</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3eb]">
                {products.map((product) => {
                  const busy = busyId === product.id;
                  const hasDiscount = product.discountedPriceMinor !== null;
                  return (
                    <tr key={product.id} className="align-middle hover:bg-[#fbfdf9]">
                      <td className="min-w-64 px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#e2ebe0] bg-[#f5f9f2]">
                            {product.image.url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={product.image.url}
                                alt={product.image.altText ?? product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package size={20} className="text-[#8ba78f]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-extrabold text-[#203b27]">{product.name}</p>
                            <p className="mt-0.5 text-xs text-[#7b8c7d]">
                              {product.categoryName ?? "Uncategorized"} · {product.unit}
                              {product.isFeatured ? " · Featured" : ""}
                            </p>
                            <p className="mt-1 max-w-xs truncate text-[11px] text-[#93a094]">
                              Updated {formatDate(product.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="block font-extrabold text-[#245d31]">
                          {formatMinor(product.discountedPriceMinor ?? product.regularPriceMinor)}
                        </span>
                        {hasDiscount && (
                          <span className="mt-0.5 block text-xs text-[#8b9c8d] line-through">
                            {formatMinor(product.regularPriceMinor)}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busy || product.stockQuantity <= 0}
                            onClick={() => void adjustStock(product, -1)}
                            aria-label={`Decrease stock for ${product.name}`}
                            className="grid h-8 w-8 place-items-center rounded-full border border-[#dce8d9] text-lg font-black leading-none text-[#3d6b46] transition hover:bg-[#f2f8ef] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            −
                          </button>
                          <span className="min-w-12 text-center font-extrabold text-[#203b27]">
                            {product.stockQuantity}
                          </span>
                          <button
                            type="button"
                            disabled={busy || product.stockQuantity >= 1_000_000}
                            onClick={() => void adjustStock(product, 1)}
                            aria-label={`Increase stock for ${product.name}`}
                            className="grid h-8 w-8 place-items-center rounded-full border border-[#dce8d9] text-lg font-black leading-none text-[#3d6b46] transition hover:bg-[#f2f8ef] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            +
                          </button>
                        </div>
                        <p className="mt-1 text-[11px] text-[#8b9c8d]">
                          Low threshold: {product.lowStockThreshold}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                            PRODUCT_AVAILABILITY_STYLES[product.availability] ??
                            "bg-[#eef1ec] text-[#5e6b60]"
                          }`}
                        >
                          {PRODUCT_AVAILABILITY_LABELS[product.availability] ?? product.availability}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                            product.isActive
                              ? "bg-[#e6f4df] text-[#2f6b32]"
                              : "bg-[#f3ece2] text-[#8a6a3e]"
                          }`}
                        >
                          {product.isActive ? "Published" : "Archived"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${product.name}`}
                            title="Edit product"
                            className="grid h-9 w-9 place-items-center rounded-full border border-[#dce8d9] text-[#3d6b46] transition hover:bg-[#f2f8ef]"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void toggleActive(product)}
                            aria-label={
                              product.isActive ? `Unpublish ${product.name}` : `Publish ${product.name}`
                            }
                            title={product.isActive ? "Unpublish" : "Publish"}
                            className="grid h-9 w-9 place-items-center rounded-full border border-[#dce8d9] text-[#3d6b46] transition hover:bg-[#f2f8ef] disabled:opacity-40"
                          >
                            {busy ? (
                              <Loader2 size={15} className="animate-spin" />
                            ) : product.isActive ? (
                              <EyeOff size={15} />
                            ) : (
                              <Eye size={15} />
                            )}
                          </button>
                          {product.isActive && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void archiveProduct(product)}
                              aria-label={`Archive ${product.name}`}
                              title="Archive product"
                              className="grid h-9 w-9 place-items-center rounded-full border border-[#f0d2cc] text-[#a14137] transition hover:bg-[#fff4f2] disabled:opacity-40"
                            >
                              <Archive size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
          <p className="text-xs text-[#829084]">
            Page {meta.page} of {totalPages} · {meta.totalItems.toLocaleString()} product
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

      {formOpen && (
        <ProductFormModal
          key={editingProduct?.id ?? "new"}
          initial={{ product: editingProduct }}
          store={store}
          categories={categories}
          onClose={() => {
            setFormOpen(false);
            setEditingProduct(null);
          }}
          onSaved={() => {
            setFormOpen(false);
            setEditingProduct(null);
            if (!editingProduct) setPage(1);
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
      )}
    </div>
  );
}
