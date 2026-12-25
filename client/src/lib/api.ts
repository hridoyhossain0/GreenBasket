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
