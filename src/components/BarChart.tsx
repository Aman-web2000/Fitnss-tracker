/**
 * Bars above and below a zero line (no chart library). Null values are gaps,
 * not zeros. Server-renderable: fixed viewBox, scales with its container.
 */
export function BarChart({ points, label, unit = "" }: { points: { l: string; y: number | null }[]; label: string; unit?: string }) {
  if (!points.length) return null;
  const W = 340;
  const H = 180;
  const L = 44;
  const R = 6;
  const T = 10;
  const B = 22;
  const ys = points.map((p) => p.y).filter((y): y is number => y != null);
  const hi = Math.max(0, ...ys);
  const lo = Math.min(0, ...ys);
  // A "nice" step giving 3–5 gridlines, so labels never crowd each other.
  const step = [100, 200, 250, 500, 1000, 2000].find((s) => (hi - lo) / s <= 4) ?? 5000;
  const top = Math.ceil((hi * 1.05) / step) * step || step;
  const bottom = Math.floor((lo * 1.05) / step) * step || -step;
  const Y = (v: number) => T + ((top - v) / (top - bottom)) * (H - T - B);
  const slot = (W - L - R) / points.length;
  const bw = Math.max(2, slot * 0.68);
  const every = Math.ceil(points.length / 6);
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, k) => top - k * step);
  const fmt = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-IN");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`${label}: ${points.map((p) => `${p.l} ${p.y == null ? "not logged" : fmt(p.y) + unit}`).join(", ")}`}
    >
      {ticks.map((v, k) => (
        <g key={k}>
          <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke={v === 0 ? "var(--color-muted)" : "var(--color-line)"} strokeWidth={v === 0 ? 1.5 : 1} />
          <text x={L - 6} y={Y(v) + 4} textAnchor="end" fontSize="10" fill="var(--color-muted)">
            {fmt(v)}
          </text>
        </g>
      ))}
      {points.map((p, i) => {
        const x = L + i * slot + (slot - bw) / 2;
        return (
          <g key={i}>
            {p.y != null ? (
              <rect
                x={x}
                y={Math.min(Y(p.y), Y(0))}
                width={bw}
                height={Math.max(1, Math.abs(Y(p.y) - Y(0)))}
                rx={Math.min(3, bw / 3)}
                fill={p.y > 0 ? "var(--color-warn)" : "var(--color-accent)"}
              />
            ) : null}
            {(points.length - 1 - i) % every === 0 ? ( // counted back from the latest day, which is always labelled
              <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--color-muted)">
                {p.l}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
