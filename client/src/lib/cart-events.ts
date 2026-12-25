/**
 * Small integration bridge for the existing GreenBasket cart.
 * Listen for "greenbasket:add-to-cart" in your CartContext/store.
 * Keep cart persistence and authoritative quantity rules in the cart layer.
 */
import type { Product } from "@/lib/products";

export function emitAddToCart(product: Product, quantity = 1) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("greenbasket:add-to-cart", {
      detail: { product, quantity },
    }),
  );
}
