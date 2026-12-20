/** Number helpers, ported 1:1 from v1 so outputs match exactly. */

/** Parse user input ("72,5", "72.5", 72.5) to a finite number, else null. */
export const num = (v: unknown): number | null => {
  const x = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : null;
};

export const r5 = (x: number) => Math.round(x / 5) * 5;
export const f5 = (x: number) => Math.floor(x / 5) * 5;
export const r50 = (x: number) => Math.round(x / 50) * 50;
export const c50 = (x: number) => Math.ceil(x / 50) * 50;
export const r1 = (x: number) => Math.round(x * 10) / 10;

/** Round to the nearest available increment (e.g. 2.5 kg plates). */
export const roundTo = (x: number, inc: number) =>
  inc > 0 ? Math.round(x / inc) * inc : Math.round(x);

/** Human quantity: 1.5 → "1½", 2 → "2", 0.5 → "½". */
export const frac = (q: number): string => {
  const w = Math.floor(q);
  const h = q - w;
  return (
    (w ? String(w) : "") +
      (Math.abs(h - 0.5) < 0.01 ? "½" : h > 0.01 ? "." + Math.round(h * 10) : "") || "0"
  );
};
