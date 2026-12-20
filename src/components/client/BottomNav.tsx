"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  {
    href: "/today",
    label: "Today",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="3" />
        <path d="M8 13l3 3 5-6" />
      </>
    ),
  },
  { href: "/workouts", label: "Workouts", icon: <path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /> },
  { href: "/food", label: "Food", icon: <path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" /> },
  { href: "/progress", label: "Progress", icon: <path d="M3 20h18M5 16l5-5 4 3 6-7" /> },
  {
    href: "/more",
    label: "More",
    icon: (
      <>
        <circle cx="5" cy="12" r="1.6" fill="currentColor" />
        <circle cx="12" cy="12" r="1.6" fill="currentColor" />
        <circle cx="19" cy="12" r="1.6" fill="currentColor" />
      </>
    ),
  },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line-2 bg-base/95 backdrop-blur">
      <div className="mx-auto grid h-[72px] max-w-xl grid-cols-5">
        {TABS.map((t) => {
          const on = path === t.href || path.startsWith(t.href + "/");
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={"flex flex-col items-center justify-center gap-1 text-[11px] " + (on ? "font-bold text-accent" : "font-semibold text-nav")}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {t.icon}
              </svg>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
