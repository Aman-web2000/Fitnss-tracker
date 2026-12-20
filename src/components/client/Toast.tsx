"use client";

import { createContext, use, useCallback, useRef, useState, type ReactNode } from "react";

type Toast = { id: number; msg: string; tone: "ok" | "error" };
const ToastCtx = createContext<(msg: string, tone?: Toast["tone"]) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((msg: string, tone: Toast["tone"] = "ok") => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), msg, tone });
    timer.current = setTimeout(() => setToast(null), tone === "error" ? 4000 : 2000);
  }, []);
  return (
    <ToastCtx value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(12px+env(safe-area-inset-top))] z-50 flex justify-center px-4">
        {toast ? (
          <div
            key={toast.id}
            className={
              "animate-slide-up rounded-full px-4 py-2 text-[14px] font-semibold shadow-lg " +
              (toast.tone === "error" ? "bg-danger text-base" : "bg-ink text-base")
            }
          >
            {toast.msg}
          </div>
        ) : null}
      </div>
    </ToastCtx>
  );
}

export const useToast = () => use(ToastCtx);
