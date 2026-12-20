import type { ComponentProps, ReactNode } from "react";
import type { Rich } from "@/domain/rich";

/* Small, server-safe presentational primitives for the athletic theme. */

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Card({ className, children, ...rest }: ComponentProps<"section">) {
  return (
    <section className={cx("rounded-card border border-line bg-card p-4", className)} {...rest}>
      {children}
    </section>
  );
}

export function CardTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <h3 className="display text-[22px] uppercase">{children}</h3>
      {aside ? <div className="ml-auto">{aside}</div> : null}
    </div>
  );
}

export function PageHeader({ over, title, aside }: { over: ReactNode; title: ReactNode; aside?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 pt-1">
      <div className="min-w-0">
        <div className="text-[13px] font-semibold uppercase text-muted">{over}</div>
        <h1 className="display truncate text-[44px] uppercase">{title}</h1>
      </div>
      {aside}
    </header>
  );
}

export function Bar({ pct, color = "bg-accent", label }: { pct: number; color?: string; label?: string }) {
  const w = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <div className="h-1.5 rounded-full bg-line" role="progressbar" aria-valuenow={w} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={cx("h-1.5 rounded-full transition-[width] duration-300", color)} style={{ width: `${w}%` }} />
    </div>
  );
}

export function StatTile({
  label,
  value,
  of,
  pct,
  color,
}: {
  label: string;
  value: ReactNode;
  of?: ReactNode;
  pct?: number;
  color?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-tile bg-card p-3">
      <span className="eyebrow truncate">{label}</span>
      <span className="display text-[30px]">
        {value}
        {of != null ? <span className="text-base text-muted">/{of}</span> : null}
      </span>
      {pct != null ? <Bar pct={pct} color={color} label={label} /> : null}
    </div>
  );
}

export function Kpi({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="min-w-0 rounded-tile bg-base p-3 text-center">
      <div className="display text-[26px]">{value}</div>
      <div className="mt-1 text-[12px] text-muted">{label}</div>
    </div>
  );
}

type Tone = "info" | "warn" | "accent";
const toneCls: Record<Tone, string> = {
  info: "bg-info-soft border-[#203247]",
  warn: "bg-warn-soft border-[#3d331a]",
  accent: "bg-accent-soft border-[#45261b]",
};

export function Callout({ tone = "info", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <div className={cx("rounded-field border px-3 py-2.5 text-[14px] leading-snug", toneCls[tone], className)}>{children}</div>;
}

export function Disclosure({
  summary,
  children,
  open,
  badge,
}: {
  summary: ReactNode;
  children: ReactNode;
  open?: boolean;
  badge?: ReactNode;
}) {
  return (
    <details open={open} className="group rounded-card border border-line bg-card">
      <summary className="flex min-h-14 cursor-pointer items-center gap-3 px-4 text-[15px] font-semibold select-none">
        <span className="flex-1">{summary}</span>
        {badge != null ? <span className="text-[13px] font-semibold text-muted">{badge}</span> : null}
        <svg className="size-4 text-muted transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

export function RichText({ r, accent = true }: { r: Rich; accent?: boolean }) {
  return (
    <>
      {r.map((s, i) =>
        typeof s === "string" ? (
          <span key={i}>{s}</span>
        ) : (
          <b key={i} className={accent ? "font-bold text-accent" : "font-bold"}>
            {s.b}
          </b>
        ),
      )}
    </>
  );
}

export function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("text-[13px] leading-snug text-muted", className)}>{children}</p>;
}

export const CheckIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12l5 5 9-10" />
  </svg>
);

export function Table({ rows, head, numeric = true }: { rows: ReactNode[][]; head?: ReactNode[]; numeric?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[14px]">
        {head ? (
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i} className={cx("border-b border-line py-2 text-left text-[12px] font-semibold text-muted", i > 0 && "pl-3")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line-2 last:border-0">
              {r.map((c, j) => (
                <td key={j} className={cx("py-2 align-top", j > 0 && "pl-3", numeric && j === r.length - 1 && r.length > 1 && "text-right tabular-nums")}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-card bg-card", className)} />;
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-3.5" aria-busy="true" aria-label="Loading">
      <div className="h-16 w-2/3 animate-pulse rounded-field bg-card" />
      <Skeleton className="h-10" />
      <div className="grid grid-cols-3 gap-2">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
