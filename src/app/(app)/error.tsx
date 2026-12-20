"use client";

import { useEffect } from "react";

/** Error boundary for app pages: show a retry instead of a blank screen. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
  return (
    <div className="rounded-card border border-line bg-card p-5">
      <h2 className="display text-[28px] uppercase">Something went wrong</h2>
      <p className="mt-2 text-[14px] text-muted">
        This screen couldn’t load. Your saved data is safe. Check your connection and try again.
        {digest ? <span className="mt-1 block text-[12px] text-dim">Ref: {digest}</span> : null}
      </p>
      <button onClick={() => retry()} className="mt-4 h-12 w-full rounded-field bg-accent font-extrabold text-base">
        Try again
      </button>
    </div>
  );
}
