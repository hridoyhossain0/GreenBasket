"use client";

import { apiFetch, getErrorMessage } from "./api";
import { authClient } from "./auth-client";
import { safeReturnTo, signInHref } from "./auth-helpers";
import { toast } from "./toast";

export interface CartItem {
  itemId: string;
  productId: string;
  productName: string;
  imageUrl: string;
  unit: string;
  quantity: number;
  regularPriceMinor: number;
  discountedPriceMinor: number | null;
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

export interface AddableProduct {
  _id: string;
  name?: string;
}

export const CART_EVENT = "greenbasket:cart-updated";
const PENDING_ADD_KEY = "greenbasket:pending-cart-add";

interface PendingCartAdd {
  productId: string;
  quantity: number;
  productName?: string;
}

export function emitCartUpdated(itemCount?: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ itemCount?: number }>(CART_EVENT, { detail: { itemCount } }),
  );
}

export async function getCart(): Promise<Cart> {
  const { data } = await apiFetch<Cart>("/cart", { auth: true });
  return data;
}

export async function addCartItem(productId: string, quantity: number): Promise<Cart> {
  const { data } = await apiFetch<Cart>("/cart/items", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ productId, quantity }),
  });
  emitCartUpdated(data.itemCount);
  return data;
}

export async function updateCartItem(itemId: string, quantity: number): Promise<Cart> {
  const { data } = await apiFetch<Cart>(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify({ quantity }),
  });
  emitCartUpdated(data.itemCount);
  return data;
}

export async function removeCartItem(itemId: string): Promise<Cart> {
  const { data } = await apiFetch<Cart>(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
    auth: true,
  });
  emitCartUpdated(data.itemCount);
  return data;
}

export async function clearCart(): Promise<Cart> {
  const { data } = await apiFetch<Cart>("/cart", {
    method: "DELETE",
    auth: true,
  });
  emitCartUpdated(data.itemCount);
  return data;
}

export function queuePendingCartAdd(productId: string, quantity: number, productName?: string): void {
  if (typeof window === "undefined") return;
  const pending: PendingCartAdd = { productId, quantity, productName };
  try {
    window.sessionStorage.setItem(PENDING_ADD_KEY, JSON.stringify(pending));
  } catch {
    // Ignore storage failures (private mode / quota); user can add again after login.
  }
}

/** Completes an add-to-cart action that was started while logged out. */
export async function consumePendingCartAdd(): Promise<Cart | null> {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(PENDING_ADD_KEY);
    if (raw) window.sessionStorage.removeItem(PENDING_ADD_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Partial<PendingCartAdd>;
    if (typeof candidate.productId !== "string") return null;
    const quantity =
      typeof candidate.quantity === "number" && Number.isInteger(candidate.quantity) && candidate.quantity > 0
        ? candidate.quantity
        : 1;
    const cart = await addCartItem(candidate.productId, quantity);
    toast(`${candidate.productName ?? "Product"} added to your basket`, "success");
    return cart;
  } catch (error) {
    toast(getErrorMessage(error, "Could not add the product to your basket."), "error");
    return null;
  }
}

/**
 * Adds a product through the authenticated cart API.
 * Guests are redirected to Login with the intended page preserved and the add queued.
 */
export async function handleAddToCart(
  product: AddableProduct,
  quantity: number,
  returnTo: string,
  onRedirect?: (href: string) => void,
): Promise<Cart | null> {
  try {
    const { data: session } = await authClient.getSession();
    const user = session?.user as { role?: string } | undefined;

    if (!user) {
      queuePendingCartAdd(product._id, quantity, product.name);
      const href = signInHref(safeReturnTo(returnTo, "/shop"));
      if (onRedirect) onRedirect(href);
      else if (typeof window !== "undefined") window.location.assign(href);
      return null;
    }

    if (user.role !== "CUSTOMER") {
      toast("Only customer accounts can add products to a cart.", "error");
      return null;
    }

    const cart = await addCartItem(product._id, quantity);
    toast(`${product.name ?? "Product"} added to your basket`, "success");
    return cart;
  } catch (error) {
    toast(getErrorMessage(error, "Could not add the product to your basket."), "error");
    return null;
  }
}
