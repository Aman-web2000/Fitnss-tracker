"use client";

import { useEffect, useState } from "react";
import { cx } from "@/components/ui";

/** Active theme presets. Match the [data-theme="..."] blocks in globals.css. */
export type ThemeMode = "bioceramic" | "obsidian" | "aurora";
const STORAGE_KEY = "ppl-theme";

function applyTheme(theme: ThemeMode) {
  const root = document.documentElement;
  // The default Option B lives on :root (no attribute); only the standby
  // themes need a data-theme attribute. Empty string resets to default.
  if (theme === "bioceramic") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
}

function readInitialTheme(): ThemeMode {
  if (typeof document === "undefined") return "bioceramic";
  const v = document.documentElement.getAttribute("data-theme");
  if (v === "obsidian" || v === "aurora") return v;
  // Fall back to stored value if the attribute isn't set yet.
  if (typeof localStorage !== "undefined") {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "obsidian" || stored === "aurora" || stored === "bioceramic") return stored;
  }
  return "bioceramic";
}

const OPTIONS: { value: ThemeMode; label: string; description: string }[] = [
  { value: "bioceramic", label: "Bio-Ceramic", description: "Light, frosted glass" },
  { value: "obsidian", label: "Obsidian", description: "Dark, electric cyan" },
  { value: "aurora", label: "Aurora", description: "Slate, sports telemetry" },
];

/** Three-way segmented switcher. Persists to localStorage. */
export function ThemeSwitcher() {
  const [theme, setTheme] = useState<ThemeMode>(() => readInitialTheme());

  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {}
  }, [theme]);

  return (
    <div role="radiogroup" aria-label="Theme" className="glass-card flex flex-wrap gap-1.5 rounded-field p-1.5">
      {OPTIONS.map((opt) => {
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(opt.value)}
            title={opt.description}
            className={cx(
              "flex-1 min-w-[100px] rounded-[10px] px-3 py-2 text-[13px] font-semibold transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
              active
                ? "bg-[color:var(--color-accent)] text-[color:var(--color-ink-on-accent)]"
                : "text-ink-2",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
