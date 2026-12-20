"use client";

import { useMemo, useState } from "react";
import { Callout, Card, Disclosure, Kpi, Muted, PageHeader, Table, cx } from "@/components/ui";
import { WD } from "@/domain/dates";
import { dayPlan, qtyText } from "@/domain/diet";
import { DINNERS } from "@/domain/foods";
import { shoppingList } from "@/domain/shopping";
import type { Targets } from "@/domain/targets";
import type { DietType } from "@/domain/types";

const TYPES: [DietType, string][] = [
  ["gym", "Gym day"],
  ["football", "Football"],
  ["rest", "Rest"],
];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function DietClient({
  todayWd,
  week,
  T,
  wheyG,
  creatine,
}: {
  todayWd: number;
  week: { wd: number; type: DietType; office: boolean }[];
  T: Targets;
  wheyG: number;
  creatine: number;
}) {
  const [wd, setWd] = useState(todayWd);
  const [typeOverride, setType] = useState<DietType | null>(null);
  const [officeOverride, setOffice] = useState<boolean | null>(null);
  const planned = week.find((d) => d.wd === wd)!;
  const type = typeOverride ?? planned.type;
  const office = officeOverride ?? planned.office;

  const P = useMemo(() => dayPlan(wd, type, office, T.k[type], wheyG), [wd, type, office, T, wheyG]);
  const shop = useMemo(() => shoppingList(week.map((d) => dayPlan(d.wd, d.type, d.office, T.k[d.type], wheyG)), creatine), [week, T, wheyG, creatine]);
  const short = T.P - P.tot.p;

  const pickDay = (w: number) => {
    setWd(w);
    setType(null);
    setOffice(null);
  };

  return (
    <>
      <PageHeader over="Auto-scaled to your targets" title="Diet plan" />

      <div className="grid grid-cols-7 gap-1">
        {ORDER.map((w) => (
          <button
            key={w}
            onClick={() => pickDay(w)}
            aria-pressed={w === wd}
            className={cx(
              "h-11 rounded-field text-[13px] font-bold",
              w === wd ? "bg-ink text-base" : "border border-line bg-card text-ink-2",
              w === todayWd && w !== wd && "border-accent",
            )}
          >
            {WD[w]}
          </button>
        ))}
      </div>
      <div role="tablist" aria-label="Day type" className="grid grid-cols-3 gap-1 rounded-tile bg-card p-1">
        {TYPES.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={type === k} onClick={() => setType(k)} className={cx("h-10 rounded-field text-[14px] font-bold", type === k ? "bg-accent text-base" : "text-ink-2")}>
            {l}
          </button>
        ))}
      </div>
      <label className="flex cursor-pointer items-center gap-3 rounded-tile border border-line bg-card px-3 py-2.5">
        <input type="checkbox" checked={office} onChange={(e) => setOffice(e.target.checked)} className="size-5 accent-[var(--color-accent)]" />
        <span className="flex-1">
          <span className="block text-[15px] font-semibold">Office day: make-ahead meals</span>
          <span className="block text-[12px] text-muted">{office ? "Breakfast and lunch prepared the evening before" : "Home-cooked day"}</span>
        </span>
      </label>

      <Card>
        <div className="grid grid-cols-4 gap-1.5">
          <Kpi value={T.k[type]} label="kcal" />
          <Kpi value={`${T.P}`} label="protein g" />
          <Kpi value={`${T.C[type]}`} label="carbs g" />
          <Kpi value={`${T.F}`} label="fat g" />
        </div>
        <Muted className="mt-3">
          This plan: {Math.round(P.tot.k)} kcal · P {Math.round(P.tot.p)} g · C {Math.round(P.tot.c)} g · F {Math.round(P.tot.f)} g. Water {T.water[type]} L. Carb portions (roti, rice, bread, fruit) are auto-scaled to the calorie target.
        </Muted>
      </Card>

      <Card className="p-0">
        {P.meals.map((m, i) => (
          <div key={i} className="border-b border-line-2 p-4 last:border-0">
            <div className="flex items-baseline gap-3">
              <span className="display w-14 shrink-0 text-[18px] text-accent">{m.t}</span>
              <b className="text-[15px]">{m.title}</b>
            </div>
            <ul className="mt-1.5 ml-[68px] list-disc space-y-0.5 text-[14px] marker:text-dim">
              {m.items.map(([id, q], j) => (
                <li key={j}>{qtyText(id, q)}</li>
              ))}
            </ul>
            {m.note ? <p className="mt-1.5 ml-[68px] text-[13px] text-muted">{m.note}</p> : null}
            <p className="mt-1 ml-[68px] text-[12px] text-dim">
              ≈ {Math.round(m.m.k)} kcal · P {Math.round(m.m.p)} · C {Math.round(m.m.c)} · F {Math.round(m.m.f)}
            </p>
          </div>
        ))}
        <div className="flex items-baseline gap-3 p-4">
          <span className="display w-14 shrink-0 text-[18px] text-accent">Any</span>
          <b className="text-[15px]">Creatine {creatine} g with a meal, every day including rest days</b>
        </div>
      </Card>

      {short > 8 ? (
        <Callout tone="warn">
          <b>Protein short by ~{Math.round(short)} g:</b> add half to one extra scoop of whey or 200 g curd.
        </Callout>
      ) : null}

      {office ? (
        <Disclosure summary="Night-before prep for office days (15 min)" open>
          <ol className="list-decimal space-y-1.5 pl-5 text-[14px] marker:text-muted">
            <li>Boil 6 eggs: 3 for the 11:00 snack, 3 for the sandwich.</li>
            <li>Every 2–3 days, cook about 400 g raw chicken breast (curd, ginger-garlic, masala; pan, oven or air fryer) and refrigerate.</li>
            <li>Pack the lunch box: chicken + rice (or rotis) + salad, curd in a separate cup.</li>
            <li>Assemble the egg sandwich and wrap it.</li>
            <li>Optional: blend the cold coffee and refrigerate it in a bottle.</li>
          </ol>
        </Disclosure>
      ) : null}
      <Disclosure summary="Weekly shopping list">
        <Muted className="mb-2">For this week’s planned days and office days. Raw weights are estimated from cooked portions.</Muted>
        <Table rows={shop.map((r) => [r.name, r.qty])} />
        <Muted className="mt-2">Plus pantry items: ginger-garlic, spices, mint chutney, instant coffee, lemon.</Muted>
      </Disclosure>
      <Disclosure summary="Dinner rotation">
        <Table numeric={false} rows={ORDER.map((w) => [<b key={w}>{WD[w]}</b>, DINNERS[w][0]])} />
      </Disclosure>
      <Disclosure summary="Supplements">
        <ul className="list-disc space-y-1.5 pl-5 text-[14px] marker:text-muted">
          <li>
            <b>Creatine monohydrate:</b> {creatine} g daily, any time, with water or a meal. Typical use is 3–5 g a day; no loading needed. Keep taking it on rest days.
          </li>
          <li>
            <b>Whey:</b> 1 scoop ({wheyG} g protein) is built into the plan to close the protein gap. Add a second scoop only on days you fall short.
          </li>
          <li>Full-cream milk bloats you, so the plan uses toned milk. If the whey itself bloats you, a whey isolate has less lactose.</li>
        </ul>
      </Disclosure>
      <Disclosure summary="Hydration">
        <p className="text-[14px]">
          About 35 ml per kg: <b>{T.water.rest} L</b> on rest days, <b>{T.water.gym} L</b> on gym days, <b>{T.water.football} L</b> on football days. Add 500 ml for every hour of sweaty play in heat. Pale-yellow urine is a simple check.
        </p>
      </Disclosure>
      <Disclosure summary="Swap rules">
        <Table
          numeric={false}
          rows={[
            ["1 roti (30 g atta)", "≈ 75 g cooked rice ≈ 1½ slices brown bread ≈ 30 g oats (about 20 g carbs)"],
            ["2 roti", "≈ 1 katori (150 g) cooked rice"],
            ["100 g cooked chicken (31 g protein)", "≈ 1 scoop whey + 200 g curd ≈ 60 g soya chunks (dry) ≈ 5 whole eggs (but +25 g fat)"],
            ["100 g paneer", "18 g protein but 20 g fat: count it as protein and fat"],
            ["1 tsp oil or ghee", "45 kcal. Use a measuring spoon; extra oil is the most common hidden calorie"],
            ["Eating out", "Tandoori chicken or tikka + 2 roti + salad; skip the creamy gravy and naan"],
          ].map(([a, b]) => [<b key={a}>{a}</b>, b])}
        />
      </Disclosure>
      <Muted>All macro values are approximate: expect ±10–20% from portion size, oil and recipe. Check with a kitchen scale for a week and read your product labels.</Muted>
    </>
  );
}
