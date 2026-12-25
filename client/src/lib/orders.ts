function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export interface OrderItem {
  productId: string;
  productName: string;
  imageUrl: string;
  unit: string;
  quantity: number;
  unitPriceMinor: number;
  lineSubtotalMinor: number;
  discountMinor: number;
  lineTotalMinor: number;
}

export interface OrderStatusHistoryEntry {
  status: string;
  changedBy: string;
  changedAt: string;
  note?: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName?: string;
  storeId: string;
  storeName?: string;
  items: OrderItem[];
  delivery: {
    customerName: string;
    contactNumber: string;
    address: string;
  };
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
}

export function normalizeOrder(raw: unknown): Order {
  const row = isRecord(raw) ? raw : {};
  const delivery = isRecord(row.delivery) ? row.delivery : {};
  const items = Array.isArray(row.items) ? row.items : [];
  const statusHistory = Array.isArray(row.statusHistory) ? row.statusHistory : [];

  return {
    id: readString(row.id) || readString(row._id),
    orderNumber: readString(row.orderNumber),
    customerId: readString(row.customerId),
    ...(readString(row.customerName) ? { customerName: readString(row.customerName) } : {}),
    storeId: readString(row.storeId),
    ...(readString(row.storeName) ? { storeName: readString(row.storeName) } : {}),
    items: items.map((item) => {
      const value = isRecord(item) ? item : {};
      return {
        productId: readString(value.productId),
        productName: readString(value.productName) || "Product",
        imageUrl: readString(value.imageUrl),
        unit: readString(value.unit) || "piece",
        quantity: readNumber(value.quantity) ?? 0,
        unitPriceMinor: readNumber(value.unitPriceMinor) ?? 0,
        lineSubtotalMinor: readNumber(value.lineSubtotalMinor) ?? 0,
        discountMinor: readNumber(value.discountMinor) ?? 0,
        lineTotalMinor: readNumber(value.lineTotalMinor) ?? 0,
      };
    }),
    delivery: {
      customerName: readString(delivery.customerName),
      contactNumber: readString(delivery.contactNumber),
      address: readString(delivery.address),
    },
    subtotalMinor: readNumber(row.subtotalMinor) ?? 0,
    discountMinor: readNumber(row.discountMinor) ?? 0,
    deliveryFeeMinor: readNumber(row.deliveryFeeMinor) ?? 0,
    totalMinor: readNumber(row.totalMinor) ?? 0,
    paymentMethod: readString(row.paymentMethod),
    paymentStatus: readString(row.paymentStatus),
    status: readString(row.status) || "PENDING",
    statusHistory: statusHistory.map((entry) => {
      const value = isRecord(entry) ? entry : {};
      return {
        status: readString(value.status),
        changedBy: readString(value.changedBy),
        changedAt: readString(value.changedAt),
        ...(typeof value.note === "string" ? { note: value.note } : {}),
      };
    }),
    createdAt: readString(row.createdAt),
    updatedAt: readString(row.updatedAt),
    cancelledAt:
      typeof row.cancelledAt === "string" && row.cancelledAt ? row.cancelledAt : null,
  };
}

export function formatDate(value: string | null | undefined, includeTime = true): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return includeTime ? date.toLocaleString() : date.toLocaleDateString();
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  READY_FOR_DELIVERY: "Ready for Delivery",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
};

export const ORDER_STATUS_OPTIONS = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "REJECTED",
] as const;

export const ORDER_STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-[#fdf2d9] text-[#8a6a1f]",
  CONFIRMED: "bg-[#e8f0fa] text-[#345a86]",
  PROCESSING: "bg-[#e8f0fa] text-[#345a86]",
  READY_FOR_DELIVERY: "bg-[#e8f0fa] text-[#345a86]",
  OUT_FOR_DELIVERY: "bg-[#eef0fb] text-[#494a91]",
  DELIVERED: "bg-[#e6f4df] text-[#2f6b32]",
  CANCELLED: "bg-[#f1f1ef] text-[#666]",
  REJECTED: "bg-[#f9e5e2] text-[#a14137]",
};

export const PAYMENT_STATUS_STYLES: Record<string, string> = {
  UNPAID: "bg-[#fdf2d9] text-[#8a6a1f]",
  PENDING: "bg-[#fdf2d9] text-[#8a6a1f]",
  PAID: "bg-[#e6f4df] text-[#2f6b32]",
  FAILED: "bg-[#f9e5e2] text-[#a14137]",
  CANCELLED: "bg-[#f1f1ef] text-[#666]",
  REFUNDED: "bg-[#efe8f8] text-[#5b3e82]",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  UNPAID: "Unpaid",
  PENDING: "Payment pending",
  PAID: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

export function paymentMethodLabel(method: string): string {
  if (method === "COD") return "Cash on Delivery";
  if (method === "SSLCOMMERZ") return "SSLCommerz";
  return method || "—";
}

export const ORDER_TRACKING_STEPS = [
  { status: "PENDING", label: "Order placed", description: "We received your order." },
  { status: "CONFIRMED", label: "Confirmed", description: "The store confirmed your order." },
  { status: "PROCESSING", label: "Processing", description: "Your items are being prepared." },
  {
    status: "READY_FOR_DELIVERY",
    label: "Ready for delivery",
    description: "Packed and ready to leave the store.",
  },
  {
    status: "OUT_FOR_DELIVERY",
    label: "Out for delivery",
    description: "On the way to your delivery address.",
  },
  { status: "DELIVERED", label: "Delivered", description: "Order completed." },
] as const;

/** Mirrors the server-side customer cutoff in docs/decisions.md §6. */
export function customerCanCancel(
  order: Pick<Order, "status" | "paymentMethod" | "paymentStatus">,
): boolean {
  const eligibleStatus = order.status === "PENDING" || order.status === "CONFIRMED";
  const eligiblePayment =
    order.paymentMethod === "COD" ||
    order.paymentStatus === "UNPAID" ||
    order.paymentStatus === "PENDING";
  return eligibleStatus && eligiblePayment;
}

export function customerCancellationMessage(
  order: Pick<Order, "status" | "paymentMethod" | "paymentStatus">,
): string {
  if (order.status === "CANCELLED") return "This order has been cancelled.";
  if (order.status === "REJECTED") return "This order was rejected by the store.";
  if (order.paymentMethod === "SSLCOMMERZ" && order.paymentStatus === "PAID") {
    return "Paid online orders cannot be cancelled from your account. Contact support for refund assistance.";
  }
  if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
    return "Orders can only be cancelled before the store starts processing them.";
  }
  return "This order can no longer be cancelled.";
}
