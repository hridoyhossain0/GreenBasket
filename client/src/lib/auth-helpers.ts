export type UserRole = "CUSTOMER" | "STORE_MANAGER" | "ADMIN";

export interface SessionUserLike {
  id?: string;
  name?: string;
  email?: string;
  image?: string | null;
  role?: string;
}

/** Only allow same-origin relative paths to prevent open redirects. */
export function safeReturnTo(value: string | null | undefined, fallback = ""): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (/[\r\n\t]/.test(trimmed)) return fallback;
  return trimmed;
}

export function dashboardForRole(role: string | null | undefined): string {
  if (role === "ADMIN") return "/admin";
  if (role === "STORE_MANAGER") return "/manager";
  if (role === "CUSTOMER") return "/customer";
  // Unknown/missing role: send to resolver page (it will fetch the real role from API).
  return "/dashboard";
}

export function isKnownRole(role: string | null | undefined): role is UserRole {
  return role === "ADMIN" || role === "STORE_MANAGER" || role === "CUSTOMER";
}

export function signInHref(returnTo?: string | null): string {
  const safe = safeReturnTo(returnTo);
  return safe ? `/sign-in?returnTo=${encodeURIComponent(safe)}` : "/sign-in";
}

export function roleLabel(role: string | null | undefined): string {
  if (role === "ADMIN") return "Admin";
  if (role === "STORE_MANAGER") return "Store Manager";
  if (role === "CUSTOMER") return "Customer";
  return "Account";
}
