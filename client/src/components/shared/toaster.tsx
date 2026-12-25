"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { subscribeToasts, type ToastPayload } from "@/lib/toast";

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
} as const;

const STYLES = {
  success: "border-[#cfe4c8] bg-white text-[#214b2b]",
  error: "border-[#f0d2cc] bg-white text-[#7a3b31]",
  info: "border-[#d6e3d2] bg-white text-[#214b2b]",
} as const;

const ICON_STYLES = {
  success: "text-[#3f8a4b]",
  error: "text-[#c0564a]",
  info: "text-[#4a7c5b]",
} as const;

export default function Toaster() {
  const [toasts, setToasts] = useState<ToastPayload[]>([]);

  useEffect(() => {
    const unsubscribe = subscribeToasts((payload) => {
      setToasts((current) => [...current.slice(-3), payload]);
      window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== payload.id));
      }, 4200);
    });
    return unsubscribe;
  }, []);

  const dismiss = (id: string) =>
    setToasts((current) => current.filter((item) => item.id !== id));

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-5 right-4 z-[100] flex w-[min(92vw,22rem)] flex-col gap-2.5 sm:right-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => {
          const Icon = ICONS[item.kind];
          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.22 }}
              role={item.kind === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-[0_18px_45px_rgba(25,55,31,0.16)] ${STYLES[item.kind]}`}
            >
              <Icon size={18} className={`mt-0.5 shrink-0 ${ICON_STYLES[item.kind]}`} />
              <p className="flex-1 leading-5">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="mt-0.5 rounded-full p-0.5 text-[#93a094] transition hover:bg-[#f0f5ed] hover:text-[#214b2b]"
              >
                <X size={15} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
