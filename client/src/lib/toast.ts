export type ToastKind = "success" | "error" | "info";

export interface ToastPayload {
  id: string;
  kind: ToastKind;
  message: string;
}

const TOAST_EVENT = "greenbasket:toast";

export function toast(message: string, kind: ToastKind = "info"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ToastPayload>(TOAST_EVENT, {
      detail: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        kind,
        message,
      },
    }),
  );
}

export function subscribeToasts(handler: (payload: ToastPayload) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const listener = (event: Event) => {
    const custom = event as CustomEvent<ToastPayload>;
    if (custom.detail) handler(custom.detail);
  };
  window.addEventListener(TOAST_EVENT, listener);
  return () => window.removeEventListener(TOAST_EVENT, listener);
}
