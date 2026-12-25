import { apiFetch } from "./api";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
}

export type ProductAvailability = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface Product {
  _id: string;
  name: string;
  description: string;
  image: string;
  category: string;
  categoryId: string;
  categoryName: string;
  storeId: string;
  storeName: string;
  unit: string;
  /** Effective regular price in BDT (major units), converted from integer paisa. */
  price: number;
  /** Discounted price in BDT (major units) when a valid discount exists. */
  discountPrice?: number;
  regularPriceMinor: number;
  discountedPriceMinor: number | null;
  stock: number;
  lowStockThreshold: number;
  availability: ProductAvailability;
  isAvailable: boolean;
  isActive: boolean;
  isFeatured: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductListResult {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type ProductSort =
  | "newest"
  | "name_asc"
  | "price_asc"
  | "price_desc"
  | "discount_desc";

export interface ProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  storeId?: string;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  inStock?: boolean;
  discounted?: boolean;
  sort?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function readImage(value: unknown): string {
  if (typeof value === "string") return value;
  if (isRecord(value) && typeof value.url === "string") return value.url;
  return "";
}

function removeVietnameseAccents(value: string): string {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "");
}

export function normalizeCategory(raw: unknown): Category {
  const row = isRecord(raw) ? raw : {};
  return {
    id: readString(row.id),
    name: readString(row.name) || "Uncategorized",
    slug: readString(row.slug),
    description: typeof row.description === "string" ? row.description : null,
    imageUrl: typeof row.imageUrl === "string" ? row.imageUrl : null,
  };
}

export function normalizeProduct(raw: unknown): Product {
  const row = isRecord(raw) ? raw : {};
  const regularPriceMinor = readNumber(row.regularPriceMinor);
  const discountedPriceMinor = readNumber(row.discountedPriceMinor) ?? null;
  const stockQuantity = readNumber(row.stockQuantity) ?? readNumber(row.stock) ?? 0;
  const lowStockThreshold = readNumber(row.lowStockThreshold) ?? 5;

  const price =
    regularPriceMinor !== undefined ? regularPriceMinor / 100 : (readNumber(row.price) ?? 0);
  const discountPrice =
    discountedPriceMinor !== null
      ? discountedPriceMinor / 100
      : (readNumber(row.discountPrice) ?? undefined);

  const availabilityValue = readString(row.availability);
  const availability: ProductAvailability =
    availabilityValue === "OUT_OF_STOCK" ||
    availabilityValue === "LOW_STOCK" ||
    availabilityValue === "IN_STOCK"
      ? availabilityValue
      : stockQuantity <= 0
        ? "OUT_OF_STOCK"
        : stockQuantity <= lowStockThreshold
          ? "LOW_STOCK"
          : "IN_STOCK";

  const categoryName =
    readString(row.categoryName) || readString(row.category) || "Uncategorized";

  return {
    _id: readString(row.id) || readString(row._id),
    name: readString(row.name) || "Unnamed product",
    description: readString(row.description),
    image: readImage(row.image),
    category: categoryName,
    categoryId: readString(row.categoryId),
    categoryName,
    storeId: readString(row.storeId),
    storeName: readString(row.storeName) || "GreenBasket store",
    unit: readString(row.unit) || "unit",
    price,
    ...(discountPrice !== undefined && discountPrice > 0 && discountPrice < price
      ? { discountPrice }
      : {}),
    regularPriceMinor: regularPriceMinor ?? Math.round(price * 100),
    discountedPriceMinor,
    stock: stockQuantity,
    lowStockThreshold,
    availability,
    isAvailable: availability !== "OUT_OF_STOCK" && stockQuantity > 0,
    isActive: row.isActive !== false,
    isFeatured: row.isFeatured === true,
    createdAt: readString(row.createdAt) || undefined,
    updatedAt: readString(row.updatedAt) || undefined,
  };
}

function normalizeSort(sort: string | undefined): ProductSort {
  switch (sort) {
    case "price-asc":
    case "price_asc":
      return "price_asc";
    case "price-desc":
    case "price_desc":
      return "price_desc";
    case "name-asc":
    case "name-ascending":
    case "name_asc":
      return "name_asc";
    case "discount_desc":
      return "discount_desc";
    default:
      return "newest";
  }
}

export async function getProducts(params: ProductQuery = {}): Promise<ProductListResult> {
  const {
    page = 1,
    limit = 12,
    search,
    categoryId,
    storeId,
    minPriceMinor,
    maxPriceMinor,
    inStock,
    discounted,
    sort,
  } = params;

  const query = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(Math.max(limit, 1), 50)),
    sort: normalizeSort(sort),
  });

  if (search?.trim()) query.set("q", search.trim());
  if (categoryId) query.set("categoryId", categoryId);
  if (storeId) query.set("storeId", storeId);
  if (minPriceMinor !== undefined && Number.isFinite(minPriceMinor)) {
    query.set("minPriceMinor", String(Math.max(0, Math.round(minPriceMinor))));
  }
  if (maxPriceMinor !== undefined && Number.isFinite(maxPriceMinor)) {
    query.set("maxPriceMinor", String(Math.max(0, Math.round(maxPriceMinor))));
  }
  if (inStock !== undefined) query.set("inStock", String(inStock));
  if (discounted !== undefined) query.set("discounted", String(discounted));

  const { data, meta } = await apiFetch<unknown[]>(`/products?${query.toString()}`);
  const products = (Array.isArray(data) ? data : []).map(normalizeProduct);
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const total = meta?.totalItems ?? products.length;

  return {
    products,
    total,
    page: meta?.page ?? page,
    limit: meta?.limit ?? safeLimit,
    totalPages: meta?.totalPages ?? Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const { data } = await apiFetch<unknown[]>("/products/featured");
  return (Array.isArray(data) ? data : []).map(normalizeProduct);
}

export async function getOfferProducts(): Promise<Product[]> {
  const { data } = await apiFetch<unknown[]>("/products/offers");
  return (Array.isArray(data) ? data : []).map(normalizeProduct);
}

export async function getProductById(id: string): Promise<Product> {
  const { data } = await apiFetch<unknown>(`/products/${encodeURIComponent(id)}`, {
    auth: true,
  });
  if (!isRecord(data) || !(typeof data.id === "string" || typeof data._id === "string")) {
    throw new Error("Product not found.");
  }
  return normalizeProduct(data);
}

export async function getProductCategories(): Promise<Category[]> {
  const { data } = await apiFetch<unknown[]>("/categories");
  return (Array.isArray(data) ? data : [])
    .map(normalizeCategory)
    .filter((category) => category.id)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function productCategoryName(product: Product): string {
  return product.categoryName || "Uncategorized";
}

export function productDiscountPrice(product: Product): number | undefined {
  const value = product.discountPrice;
  return typeof value === "number" && value > 0 && value < product.price ? value : undefined;
}

export function productDiscountPercent(product: Product): number {
  const discounted = productDiscountPrice(product);
  if (!discounted || product.price <= 0) return 0;
  return Math.round(((product.price - discounted) / product.price) * 100);
}

export function productIsAvailable(product: Product): boolean {
  return product.isAvailable;
}

/** Formats an amount expressed in BDT major units. */
export function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

/** Formats an amount stored as integer BDT paisa. */
export function formatMinor(minor: number): string {
  return formatPrice((Number.isFinite(minor) ? minor : 0) / 100);
}

/** Finds a category matching a URL slug/name fragment (used by legacy ?category= links). */
export function findCategoryByQuery(
  categories: Category[],
  value: string | null | undefined,
): Category | undefined {
  if (!value) return undefined;
  const needle = removeVietnameseAccents(value.trim().toLowerCase());
  if (!needle) return undefined;
  return (
    categories.find((category) => category.id === value) ??
    categories.find((category) => category.slug.toLowerCase() === needle) ??
    categories.find((category) => removeVietnameseAccents(category.name.toLowerCase()).includes(needle)) ??
    categories.find((category) => category.slug.toLowerCase().includes(needle))
  );
}
