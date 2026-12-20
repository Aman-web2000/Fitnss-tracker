/**
 * Minimal responsive SVG line chart (no chart library needed).
 * Server-renderable: uses a fixed viewBox and scales with its container.
 */
export function LineChart({ points, label, unit = "" }: { points: { l: string; y: number }[]; label: string; unit?: string }) {
  if (!points.length) return null;
  const W = 340;
  const H = 170;
  const L = 40;
  const R = 10;
  const T = 12;
  const B = 24;
  const ys = points.map((p) => p.y);
  const mn = Math.min(...ys);
  const mx = Math.max(...ys);
  const pad = Math.max(0.5, (mx - mn) * 0.15);
  const y0 = mn - pad;
  const y1 = mx + pad;
  const X = (i: number) => L + (points.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (points.length - 1));
  const Y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const every = Math.ceil(points.length / 5);
  const path = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ");
  const area = `${path} L${X(points.length - 1).toFixed(1)},${H - B} L${X(0).toFixed(1)},${H - B} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${label}: ${points.map((p) => `${p.l} ${p.y}${unit}`).join(", ")}`}>
      <defs>
        <linearGradient id="lc-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3].map((k) => {
        const v = y0 + ((y1 - y0) * k) / 3;
        return (
          <g key={k}>
            <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--color-line)" strokeWidth="1" />
            <text x={L - 6} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">
              {v.toFixed(1)}
            </text>
          </g>
        );
      })}
      {points.length > 1 ? <path d={area} fill="url(#lc-fill)" /> : null}
      <path d={path} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={X(i)} cy={Y(p.y)} r="3.5" fill="var(--color-accent)" />
          {i % every === 0 || i === points.length - 1 ? (
            <text
              x={X(i)}
              y={H - 6}
              textAnchor={points.length > 1 && i === 0 ? "start" : points.length > 1 && i === points.length - 1 ? "end" : "middle"}
              fontSize="11"
              fill="var(--color-muted)"
            >
              {p.l}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
