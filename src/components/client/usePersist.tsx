"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ActionResult } from "@/server/actions/app";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

/*
 * Save queue for optimistic UIs.
 * - Each logical field has a key; a newer save for the same key replaces a
 *   pending one (debounced), and saves for one key never run concurrently,
 *   so they can't land out of order.
 * - Failed saves retry with backoff; the latest status is exposed for a
 *   "Saving… / Saved / Not saved" indicator.
 * - Pending debounced saves are flushed when the page is hidden.
 */
export function usePersist(onError?: (msg: string) => void) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const pending = useRef(new Map<string, { run: () => Promise<ActionResult>; timer: ReturnType<typeof setTimeout> | null; chain: string }>());
  const running = useRef(new Map<string, Promise<void>>());
  /** Jobs that left the debounce queue but have not finished (waiting in a chain or running). */
  const outstanding = useRef(0);
  const errRef = useRef(onError);
  useEffect(() => {
    errRef.current = onError;
  }, [onError]);

  const execute = useCallback(async (key: string) => {
    const job = pending.current.get(key);
    if (!job) return;
    pending.current.delete(key);
    const chain = job.chain;
    const prev = running.current.get(chain) ?? Promise.resolve();
    outstanding.current++;
    const p = prev.then(async () => {
      let res: ActionResult = { ok: false, error: "Could not save." };
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          res = await job.run();
        } catch {
          res = { ok: false, error: "You appear to be offline. Not saved." };
        }
        if (res.ok || !/connection|offline|Could not save/i.test(res.error)) break;
        await new Promise((r) => setTimeout(r, 600 * 2 ** attempt));
      }
      outstanding.current--;
      if (!res.ok) {
        setStatus("error");
        errRef.current?.(res.error);
      } else if (!outstanding.current && !pending.current.size) setStatus("saved");
    });
    running.current.set(chain, p);
    await p;
    if (running.current.get(chain) === p) running.current.delete(chain);
  }, []);

  /**
   * Queue a save. `delay` > 0 debounces (typing); 0 saves now (taps).
   * Saves sharing a `chain` run strictly one after another (e.g. every
   * write for one exercise slot), so a swap can't overtake a set save.
   */
  const save = useCallback(
    (key: string, run: () => Promise<ActionResult>, delay = 0, chain = key) => {
      const prev = pending.current.get(key);
      if (prev?.timer) clearTimeout(prev.timer);
      const timer = delay > 0 ? setTimeout(() => execute(key), delay) : null;
      pending.current.set(key, { run, timer, chain });
      setStatus("saving"); // truthful from the first keystroke, not only once the request starts
      if (!delay) execute(key);
    },
    [execute],
  );

  const flush = useCallback(() => {
    for (const [key, job] of pending.current) {
      if (job.timer) clearTimeout(job.timer);
      execute(key);
    }
  }, [execute]);

  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    // Closing the tab within the debounce window would drop the last edit: warn.
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!pending.current.size && !outstanding.current) return;
      flush();
      e.preventDefault();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", onBeforeUnload);
      flush(); // also runs when Next hides this page (Activity) on navigation
    };
  }, [flush]);

  return { save, flush, status };
}

export function SaveIndicator({ status }: { status: SaveStatus }) {
  const map: Record<SaveStatus, [string, string]> = {
    idle: ["", ""],
    saving: ["Saving…", "text-muted"],
    saved: ["Saved ✓", "text-lime"],
    error: ["Not saved", "text-danger"],
  };
  const [t, c] = map[status];
  return (
    <span aria-live="polite" className={"text-[12px] font-semibold " + c}>
      {t}
    </span>
  );
}
