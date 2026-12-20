/**
 * Calendar-day helpers on ISO "YYYY-MM-DD" strings.
 * Dates are built from local components and read back the same way, so the
 * result never depends on the machine's time zone.
 */

const pad = (n: number) => String(n).padStart(2, "0");

export const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const iso = (d: Date) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

export const parseD = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addD = (s: string, n: number) => {
  const d = parseD(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};

/** Monday of the week containing `s`. */
export const monday = (s: string) => {
  const d = parseD(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
};

export const daysBetween = (a: string, b: string) =>
  Math.round((parseD(b).getTime() - parseD(a).getTime()) / 864e5);

export const weekday = (s: string) => parseD(s).getDay();

export const fmtD = (s: string) => {
  const d = parseD(s);
  return WD[d.getDay()] + " " + d.getDate() + " " + MON[d.getMonth()];
};

export const fmtShort = (s: string) => {
  const d = parseD(s);
  return d.getDate() + " " + MON[d.getMonth()];
};

/** Is this a real calendar date (rejects 2026-02-31)? */
export const isValidIsoDate = (s: string) => ISO_DATE.test(s) && iso(parseD(s)) === s;

/** Today's date in an IANA time zone, e.g. todayIn("Asia/Kolkata"). */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return iso(now);
  }
}
