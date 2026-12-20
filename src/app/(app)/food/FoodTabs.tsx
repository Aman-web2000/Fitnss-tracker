import Link from "next/link";
import { cx } from "@/components/ui";

/** Log | Plan switcher at the top of the Food tab. */
export function FoodTabs({ on }: { on: "log" | "plan" }) {
  const tab = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx(
        "grid h-11 place-items-center rounded-field text-[14px]",
        active ? "bg-accent font-extrabold text-base" : "border border-line bg-card font-semibold text-ink-2",
      )}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Food" className="grid grid-cols-2 gap-1.5">
      {tab("/food", "Log", on === "log")}
      {tab("/food/plan", "Meal plan", on === "plan")}
    </nav>
  );
}
