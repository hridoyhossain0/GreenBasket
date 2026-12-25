export const AUTH_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL || "http://localhost:5000"
).replace(/\/$/, "");

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || `${AUTH_BASE_URL}/api/v1`
).replace(/\/$/, "");

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Fetches the short-lived Better Auth JWT using the browser session cookie. */
export async function getAccessToken(): Promise<string | null> {
  try {
    const response = await fetch(`${AUTH_BASE_URL}/api/auth/token`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const payload: unknown = await response.json();
    if (isRecord(payload) && typeof payload.token === "string") return payload.token;
    return null;
  } catch {
    return null;
  }
}

/**
 * Calls the Express API and unwraps the `{ success, data, meta }` envelope.
 * Authenticated calls attach a fresh Better Auth JWT as a Bearer token.
 */
export interface ProductListItem {
  productId: string;
  name: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  images?: string[];
}

export interface CartItem {
  productId: string;
  productName: string;
  imageUrl: string;
  unit: string;
  quantity: number;
  regularPriceMinor: number;
  discountedPriceMinor?: number | null;
  unitPriceMinor: number;
  lineTotalMinor: number;
  stockQuantity: number;
}

export interface Cart {
  storeId: string | null;
  storeName: string | null;
  items: CartItem[];
  itemCount: number;
  subtotalMinor: number;
  discountMinor: number;
  updatedAt: string;
}

export async function fetchProducts(
  page?: number,
  limit?: number,
  category?: string,
  search?: string,
) {
  const res = await fetch(`${API_BASE_URL}/products`, {
    credentials: 'include',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) throw new Error('Failed to fetch products');
  return res.json();
}

export async function fetchCart() {
  const res = await fetch(`${API_BASE_URL}/cart/me`, {
    credentials: 'include',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) throw new Error('Failed to fetch cart');
  return res.json();
}

export async function fetchProductById(id: string) {
  const res = await fetch(`${API_BASE_URL}/products/${id}`, {
    credentials: 'include',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) throw new Error('Failed to fetch product');
  return res.json();
}

export async function fetchCustomerOverview() {
  const res = await fetch(`${API_BASE_URL}/user/overview`, {
    credentials: 'include',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) throw new Error('Failed to fetch customer overview');
  return res.json();
}

export async function fetchManagerOverview() {
  const res = await fetch(`${API_BASE_URL}/manager/overview`, {
    credentials: 'include',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) throw new Error('Failed to fetch manager overview');
  return res.json();
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<{ data: T; meta?: PaginationMeta }> {
  const { auth = false, headers, ...rest } = init;
  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");

  if (
    rest.body !== undefined &&
    !(rest.body instanceof FormData) &&
    !requestHeaders.has("Content-Type")
  ) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = await getAccessToken();
    if (!token) {
      throw new ApiError(401, "UNAUTHENTICATED", "Please sign in to continue.");
    }
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: requestHeaders,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the GreenBasket server. Please check your connection and try again.",
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorBody = isRecord(payload) && isRecord(payload.error) ? payload.error : null;
    const code = typeof errorBody?.code === "string" ? errorBody.code : "REQUEST_FAILED";
    const message =
      typeof errorBody?.message === "string"
        ? errorBody.message
        : `Request failed with status ${response.status}.`;
    throw new ApiError(response.status, code, message, errorBody?.details);
  }

  if (isRecord(payload) && "data" in payload) {
    const meta = isRecord(payload.meta) ? (payload.meta as unknown as PaginationMeta) : undefined;
    return { data: payload.data as T, meta };
  }

  return { data: payload as T };
}
