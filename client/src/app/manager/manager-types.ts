import { apiFetch } from "@/lib/api";
import type { Order } from "@/lib/orders";

export type ManagerOrder = Order;

export {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
  formatDate,
  normalizeOrder as normalizeManagerOrder,
  type OrderItem as ManagerOrderItem,
  type OrderStatusHistoryEntry,
} from "@/lib/orders";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export interface ManagerProductImage {
  url: string;
  storageKey: string | null;
  altText: string | null;
}

export interface ManagerProduct {
  id: string;
  storeId: string;
  storeName?: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  description: string;
  image: ManagerProductImage;
  unit: string;
  regularPriceMinor: number;
  discountedPriceMinor: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  availability: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ManagerStore {
  id: string;
  name: string;
  slug: string;
  description?: string;
  address: string;
  contactNumber: string;
  status: string;
}

export interface UploadResult {
  url: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
}

export function normalizeManagerProduct(raw: unknown): ManagerProduct {
  const row = isRecord(raw) ? raw : {};
  const rawImage = isRecord(row.image) ? row.image : {};
  const imageUrl = readString(rawImage.url);
  const stockQuantity = readNumber(row.stockQuantity) ?? 0;
  const lowStockThreshold = readNumber(row.lowStockThreshold) ?? 5;
  const availabilityRaw = readString(row.availability);
  const availability: ManagerProduct["availability"] =
    availabilityRaw === "OUT_OF_STOCK" || availabilityRaw === "LOW_STOCK" || availabilityRaw === "IN_STOCK"
      ? availabilityRaw
      : stockQuantity === 0
        ? "OUT_OF_STOCK"
        : stockQuantity <= lowStockThreshold
          ? "LOW_STOCK"
          : "IN_STOCK";

  return {
    id: readString(row.id) || readString(row._id),
    storeId: readString(row.storeId),
    ...(readOptionalString(row.storeName) ? { storeName: readString(row.storeName) } : {}),
    categoryId: readString(row.categoryId),
    ...(readOptionalString(row.categoryName) ? { categoryName: readString(row.categoryName) } : {}),
    name: readString(row.name),
    description: readString(row.description),
    image: {
      url: imageUrl,
      storageKey:
        typeof rawImage.storageKey === "string" && rawImage.storageKey ? rawImage.storageKey : null,
      altText: typeof rawImage.altText === "string" && rawImage.altText ? rawImage.altText : null,
    },
    unit: readString(row.unit) || "piece",
    regularPriceMinor: readNumber(row.regularPriceMinor) ?? 0,
    discountedPriceMinor: readNumber(row.discountedPriceMinor) ?? null,
    stockQuantity,
    lowStockThreshold,
    availability,
    isActive: row.isActive !== false,
    isFeatured: row.isFeatured === true,
    createdAt: readString(row.createdAt),
    updatedAt: readString(row.updatedAt),
  };
}

export async function fetchManagerStore(): Promise<ManagerStore> {
  const { data } = await apiFetch<unknown>("/manager/store", { auth: true });
  const payload = isRecord(data) ? data : {};
  const rawStore = isRecord(payload.store) ? payload.store : payload;

  return {
    id: readString(rawStore.id),
    name: readString(rawStore.name),
    slug: readString(rawStore.slug),
    ...(readOptionalString(rawStore.description)
      ? { description: readString(rawStore.description) }
      : {}),
    address: readString(rawStore.address),
    contactNumber: readString(rawStore.contactNumber),
    status: readString(rawStore.status),
  };
}

export function formatMinorAsInput(minor: number | null | undefined): string {
  if (minor === null || minor === undefined) return "";
  return (minor / 100).toFixed(2).replace(/\.00$/, "");
}

/** Converts a positive BDT major-unit string to integer paisa without float drift. */
export function parseMajorToMinor(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [majorPart, decimalPart = ""] = value.split(".");
  const major = Number(majorPart);
  const minor = Number((decimalPart + "00").slice(0, 2));
  if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor)) return null;
  const total = major * 100 + minor;
  return Number.isSafeInteger(total) && total > 0 ? total : null;
}

/** Locked lifecycle (docs/decisions.md §6); manager UI hides Admin-only transitions. */
export const ALLOWED_ORDER_TRANSITIONS: Record<string, readonly string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED", "REJECTED"],
  CONFIRMED: ["PROCESSING", "CANCELLED", "REJECTED"],
  PROCESSING: ["READY_FOR_DELIVERY", "CANCELLED"],
  READY_FOR_DELIVERY: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REJECTED: [],
};

export function managerNextStatuses(order: Order): string[] {
  const allowed = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
  if (order.paymentMethod === "SSLCOMMERZ" && order.paymentStatus === "PAID") {
    return allowed.filter((status) => status !== "CANCELLED" && status !== "REJECTED");
  }
  return [...allowed];
}

export const PRODUCT_AVAILABILITY_LABELS: Record<string, string> = {
  IN_STOCK: "In stock",
  LOW_STOCK: "Low stock",
  OUT_OF_STOCK: "Out of stock",
};

export const PRODUCT_AVAILABILITY_STYLES: Record<string, string> = {
  IN_STOCK: "bg-[#e6f4df] text-[#2f6b32]",
  LOW_STOCK: "bg-[#fdf2d9] text-[#8a6a1f]",
  OUT_OF_STOCK: "bg-[#f9e5e2] text-[#a14137]",
};
