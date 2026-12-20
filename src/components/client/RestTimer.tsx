"use client";

import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";

/*
 * Rest timer shared across the app. Stores the end timestamp (not a countdown),
 * so it stays correct when the phone sleeps or the tab is backgrounded.
 */
const Ctx = createContext<{ start: (seconds: number) => void }>({ start: () => {} });

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [end, setEnd] = useState<number | null>(null);
  // Clock starts at 0 and is only read in handlers/effects, never during
  // render, so the static shell stays deterministic (Cache Components rule).
  const [now, setNow] = useState(0);
  const left = end ? Math.max(0, Math.round((end - now) / 1000)) : 0;

  useEffect(() => {
    if (!end) return;
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, [end]);

  useEffect(() => {
    if (!end || left > 0) return;
    try {
      navigator.vibrate?.([200, 100, 200]);
    } catch {}
    const t = setTimeout(() => setEnd(null), 1500);
    return () => clearTimeout(t);
  }, [end, left]);

  const start = useCallback((seconds: number) => {
    setNow(Date.now());
    setEnd(Date.now() + seconds * 1000);
  }, []);

  return (
    <Ctx value={{ start }}>
      {children}
      {end ? (
        <div className="fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 mx-auto max-w-xl px-3.5">
          <div role="timer" aria-live="off" className="animate-slide-up flex items-center gap-2.5 rounded-2xl bg-accent py-2.5 pr-3 pl-4 text-base shadow-[0_8px_30px_rgba(255,106,61,0.25)]">
            <span className="text-[12px] font-bold">{left ? "REST" : "GO"}</span>
            <span className="display flex-1 text-[34px] tabular-nums">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
            <button type="button" onClick={() => setEnd((e) => (e ?? Date.now()) + 30_000)} className="h-10 rounded-field bg-base/15 px-3.5 font-bold">
              +30 s
            </button>
            <button type="button" onClick={() => setEnd(null)} className="h-10 rounded-field bg-base px-3.5 font-bold text-ink">
              Skip
            </button>
          </div>
        </div>
      ) : null}
    </Ctx>
  );
}

export const useRestTimer = () => use(Ctx);
