"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { useToast } from "@/components/client/Toast";
import { Bar, Card, Callout, cx } from "@/components/ui";
import { parseDiary, suggestFoods, type ParsedDiary, type ParsedFood } from "@/domain/diary";
import { actKcal, dayEnergy, signed, type Body } from "@/domain/energy";
import { ACTIVITIES, NUTRI, extFoodItem, foodItem, isExtRef, itemText, type ExtFood, type FoodItem } from "@/domain/nutrition";
import type { DayLog } from "@/domain/types";
import { saveDiaryAction, searchFoodsAction } from "@/server/actions/app";
import type { ExtResult } from "@/server/foodsearch";

const fmt = (x: number) => Math.round(x).toLocaleString("en-IN");

/** Group items by meal label, keeping the order meals first appear in. */
function byMeal<T extends { ml: string }>(items: T[]): [string, T[]][] {
  return [...Map.groupBy(items, (x) => x.ml)];
}

const totals = (items: FoodItem[]) =>
  items.reduce((a, x) => ({ k: a.k + x.k, p: a.p + x.p, c: a.c + x.c, fat: a.fat + x.fat, fb: a.fb + x.fb }), { k: 0, p: 0, c: 0, fat: 0, fb: 0 });

type Link = { phrase: string; f: string };

export function DiaryCard({
  date,
  log,
  body,
  target,
  wheyG,
  aliases,
  frequent,
  ext,
  flush,
  onDeleteFood,
  onDeleteAct,
}: {
  date: string;
  log: DayLog;
  body: Body;
  target: number;
  wheyG: number;
  /** The user's learned phrase → food links. */
  aliases: [string, string][];
  /** Foods the user logs most, catalog ids or outside refs. */
  frequent: string[];
  /** Outside foods the page already knows (learned or frequent). */
  ext: Record<string, ExtFood>;
  /** Start any debounced saves first, so they aren't overtaken by the refresh. */
  flush: () => void;
  onDeleteFood: (id: string) => void;
  onDeleteAct: (id: string) => void;
}) {
  const id = useId();
  const toast = useToast();
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<ParsedDiary | null>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const [matching, setMatching] = useState<string | null>(null);
  const [extFoods, setExtFoods] = useState(ext);
  const [empty, setEmpty] = useState(false);
  const [pending, start] = useTransition();
  const aliasMap = useMemo(() => new Map(aliases), [aliases]);
  const food = log.food ?? [];
  const act = log.act ?? [];
  const mealsSaved = new Set(food.map((x) => x.ml)).size;
  const e = dayEnergy(log, body, target, wheyG);

  const nameOf = (f: string) => (isExtRef(f) ? (extFoods[f]?.n ?? "food") : NUTRI[f].n);
  const itemOf = (x: Pick<ParsedFood, "f" | "q" | "u" | "ml">) =>
    isExtRef(x.f) ? extFoodItem(x.f, extFoods[x.f], x.q, x.u, x.ml) : foodItem(x.f, x.q, x.u, x.ml);
  // Your usual foods first in the "add" list.
  const addable = useMemo(() => {
    const ids = [...new Set([...frequent, ...Object.keys(NUTRI), ...Object.keys(extFoods)])];
    return ids.filter((f) => !isExtRef(f) || extFoods[f]).map((f) => [isExtRef(f) ? extFoods[f].n : NUTRI[f].n, f] as const);
  }, [frequent, extFoods]);

  const read = () => {
    const r = parseDiary(text, mealsSaved, aliasMap);
    r.foods = r.foods.filter((x) => !isExtRef(x.f) || extFoods[x.f]);
    const nothing = !r.foods.length && !r.acts.length && r.steps == null && !r.unknown.length;
    setEmpty(nothing);
    setDraft(nothing ? null : r);
    setLinks([]);
    setMatching(null);
  };

  const edit = (fn: (d: ParsedDiary) => void) =>
    setDraft((d) => {
      if (!d) return d;
      const next = structuredClone(d);
      fn(next);
      return next;
    });

  /** Add a food to the draft; with a phrase, it is also learned as "this phrase means this food". */
  const pick = (f: string, phrase?: string) => {
    const fd = NUTRI[f] as (typeof NUTRI)[string] | undefined;
    edit((d) => {
      const ml = d.foods.at(-1)?.ml ?? `Meal ${mealsSaved + 1}`;
      d.foods.push({ f, q: fd?.d ?? 1, u: fd?.d ? fd.s : null, ml, text: phrase ?? "", conf: "ok" });
      if (phrase) d.unknown = d.unknown.filter((u) => u !== phrase);
    });
    if (phrase) setLinks((l) => [...l.filter((x) => x.phrase !== phrase), { phrase, f }]);
    setMatching(null);
  };

  const addByName = (name: string) => {
    const f = addable.find(([n]) => n === name)?.[1];
    if (f) pick(f);
    return !!f;
  };

  /** "No, that's wrong": drop the guess and let the user match the words themselves. */
  const reject = (i: number) => {
    const phrase = draft!.foods[i].text;
    edit((d) => {
      d.foods.splice(i, 1);
      if (phrase && !d.unknown.includes(phrase)) d.unknown.push(phrase);
    });
    if (phrase) setMatching(phrase);
  };

  const remove = (i: number) => {
    const x = draft!.foods[i];
    edit((d) => void d.foods.splice(i, 1));
    setLinks((l) => l.filter((k) => !(k.phrase === x.text && k.f === x.f)));
  };

  const save = () =>
    start(async () => {
      if (!draft) return;
      flush();
      const r = await saveDiaryAction(date, {
        text,
        foods: draft.foods.filter((x) => x.q > 0).map(({ f, q, u, ml }) => ({ f, q, u, ml })),
        acts: draft.acts.map(({ a, min, reps }) => ({ a, min, reps })),
        steps: draft.steps,
        links,
      });
      if (r.ok) {
        toast(links.length ? "Added. I'll recognise those words next time." : "Added to your day");
        setDraft(null);
        setText("");
        setLinks([]);
      } else toast(r.error, "error");
    });

  const draftItems = draft?.foods.map(itemOf) ?? [];
  const dt = totals(draftItems);
  const toCheck = draft?.foods.filter((x) => x.conf === "check").length ?? 0;
  const nothingToSave = !draft || (!draft.foods.some((x) => x.q > 0) && !draft.acts.length && draft.steps == null);

  return (
    <Card aria-labelledby={id + "h"}>
      <h2 id={id + "h"} className="display mb-1 text-[22px] uppercase">
        What did you eat?
      </h2>

      {/* ---- composer */}
      <label className="label" htmlFor={id + "t"}>
        Describe your meals (and any activity)
      </label>
      <textarea
        id={id + "t"}
        value={text}
        maxLength={2000}
        onChange={(ev) => {
          setText(ev.target.value);
          setEmpty(false);
        }}
        placeholder="Breakfast 2 aloo paratha, dahi, chai. Lunch 3 roti, dal, bhindi sabzi. 5pm samosa. 20 min walk"
        className="field"
      />
      <div className="mt-2 flex items-center gap-2">
        <span className="text-[12px] text-muted">{text.length}/2000</span>
        <button
          type="button"
          onClick={read}
          disabled={!text.trim() || pending}
          className="ml-auto h-11 rounded-field bg-accent px-4 text-[14px] font-extrabold text-base disabled:opacity-40"
        >
          Read it
        </button>
      </div>
      {empty ? (
        <Callout tone="warn" className="mt-2">
          No food or activity found. Name each food with an amount, e.g. “2 roti, 1 katori dal, 30 min walk”.
        </Callout>
      ) : null}

      {/* ---- review: nothing is logged until the user checks it */}
      {draft ? (
        <div className="mt-3 rounded-field border border-line p-3" role="group" aria-label="Check before saving">
          <div className="eyebrow mb-1">Check before saving</div>
          {byMeal(draft.foods.map((x, i) => ({ ...x, i }))).map(([ml, items]) => (
            <div key={ml} className="mb-2">
              <div className="text-[13px] font-bold text-ink-2">{ml}</div>
              {items.map((x) => {
                const fd = NUTRI[x.f] as (typeof NUTRI)[string] | undefined;
                const xf = isExtRef(x.f) ? extFoods[x.f] : undefined;
                const n = nameOf(x.f);
                const it = draftItems[x.i];
                return (
                  <div key={x.i} className="border-t border-line-2 first:border-0">
                    <div className="flex min-h-11 items-center gap-2 text-[14px]">
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        aria-label={`Amount of ${n}`}
                        value={x.q || ""}
                        onChange={(ev) => edit((d) => void (d.foods[x.i].q = Math.max(0, Number(ev.target.value) || 0)))}
                        className="h-11 w-16 rounded-field bg-base text-center"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">
                          {xf
                            ? `${x.u ?? (xf.servingG ? `× ${fmt(xf.servingG)} g` : "× 100 g")} ${n}`
                            : `${x.u && x.u !== "piece" && x.u !== "egg" ? x.u + " " : fd!.pc || fd!.s === "piece" || fd!.s === "egg" ? "" : fd!.s + " "}${n.toLowerCase()}`}
                        </span>
                        {xf ? <span className="block truncate text-[12px] text-muted">{xf.brand ? `${xf.brand} · ` : ""}Open Food Facts</span> : null}
                      </span>
                      <span className="text-[13px] text-muted tabular-nums">{it.k} kcal</span>
                      <RemoveButton label={`Remove ${n}`} onClick={() => remove(x.i)} />
                    </div>
                    {x.conf === "check" ? (
                      <div className="mb-2 flex flex-wrap items-center gap-2 rounded-field bg-warn/10 px-2 py-1.5 text-[13px]">
                        <span className="flex-1">
                          You wrote “{x.text}”. Is it <b>{n}</b>?
                        </span>
                        <button type="button" onClick={() => edit((d) => void (d.foods[x.i].conf = "ok"))} className="h-11 rounded-field bg-accent px-3 font-extrabold text-base">
                          Yes
                        </button>
                        <button type="button" onClick={() => reject(x.i)} className="h-11 rounded-field border border-line px-3 font-bold">
                          No
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}

          {draft.unknown.length ? (
            <div className="mt-2">
              <div className="text-[13px] font-bold text-warn">Not recognised. Tap to match it to a food:</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {draft.unknown.map((u) => (
                  <button
                    key={u}
                    type="button"
                    aria-expanded={matching === u}
                    onClick={() => setMatching(matching === u ? null : u)}
                    className={cx("h-11 rounded-field border px-3 text-[14px] font-semibold", matching === u ? "border-accent text-accent" : "border-line")}
                  >
                    “{u}”
                  </button>
                ))}
              </div>
              {matching ? (
                <MatchPicker
                  key={matching}
                  phrase={matching}
                  frequent={frequent.filter((f) => !isExtRef(f) || extFoods[f])}
                  nameOf={nameOf}
                  onFound={(items) => setExtFoods((m) => ({ ...m, ...Object.fromEntries(items.map(({ ref, ...x }) => [ref, x])) }))}
                  onPick={(f) => pick(f, matching)}
                  onSkip={() => {
                    edit((d) => void (d.unknown = d.unknown.filter((u) => u !== matching)));
                    setMatching(null);
                  }}
                />
              ) : null}
            </div>
          ) : null}

          <label className="label mt-3" htmlFor={id + "add"}>
            Add a food it missed
          </label>
          <input
            id={id + "add"}
            list={id + "foods"}
            placeholder="Start typing: idli, paneer, banana…"
            className="field"
            onChange={(ev) => {
              if (addByName(ev.target.value)) ev.target.value = "";
            }}
          />
          <datalist id={id + "foods"}>
            {addable.map(([n, f]) => (
              <option key={f} value={n} />
            ))}
          </datalist>

          {draft.acts.length || draft.steps != null ? <div className="eyebrow mt-3 mb-1">Activity</div> : null}
          {draft.steps != null ? (
            <div className="flex min-h-11 items-center gap-2 text-[14px]">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                aria-label="Steps"
                value={draft.steps}
                onChange={(ev) => edit((d) => void (d.steps = Math.max(0, Math.round(Number(ev.target.value) || 0))))}
                className="h-11 w-24 rounded-field bg-base text-center"
              />
              <span className="flex-1">steps</span>
              <RemoveButton label="Remove steps" onClick={() => edit((d) => void (d.steps = null))} />
            </div>
          ) : null}
          {draft.acts.map((x, i) => {
            const a = ACTIVITIES[x.a];
            const reps = !!a.rep;
            return (
              <div key={i} className="flex min-h-11 items-center gap-2 border-t border-line-2 text-[14px] first:border-0">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  aria-label={reps ? `${a.n} reps` : `${a.n} minutes`}
                  value={(reps ? x.reps : x.min) ?? ""}
                  onChange={(ev) =>
                    edit((d) => {
                      const v = Math.max(0, Math.round(Number(ev.target.value) || 0));
                      if (reps) d.acts[i].reps = v;
                      else d.acts[i].min = v;
                      d.acts[i].assumed = false;
                    })
                  }
                  className="h-11 w-16 rounded-field bg-base text-center"
                />
                <span className="min-w-0 flex-1 truncate">
                  {reps ? "reps" : "min"} {a.n.toLowerCase()}
                  {x.assumed ? <span className="ml-1 text-[12px] text-warn">(guessed)</span> : null}
                </span>
                <span className="text-[13px] text-muted tabular-nums">{Math.round(actKcal(x, body.weight))} kcal</span>
                <RemoveButton label={`Remove ${a.n}`} onClick={() => edit((d) => void d.acts.splice(i, 1))} />
              </div>
            );
          })}

          {draftItems.length ? (
            <p className="mt-2 text-[13px] text-muted">
              This message: {fmt(dt.k)} kcal · protein {fmt(dt.p)} g · carbs {fmt(dt.c)} g · fat {fmt(dt.fat)} g
            </p>
          ) : null}
          {toCheck ? <p className="mt-1 text-[13px] font-semibold text-warn">Answer the {toCheck === 1 ? "question" : `${toCheck} questions`} above to save.</p> : null}
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setDraft(null)} className="h-11 flex-1 rounded-field border border-line text-[14px] font-bold">
              Discard
            </button>
            <button
              type="button"
              onClick={save}
              disabled={pending || nothingToSave || toCheck > 0}
              className="h-11 flex-1 rounded-field bg-accent text-[14px] font-extrabold text-base disabled:opacity-40"
            >
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : null}

      {/* ---- day summary */}
      <div className="mt-4 grid grid-cols-3 gap-1.5 text-center">
        <Stat value={e.intake ? fmt(e.intake.k) : "–"} label="kcal eaten" />
        <Stat value={fmt(e.burn.total)} label="kcal burned" />
        <Stat
          value={e.balance == null ? "–" : signed(e.balance)}
          label={e.balance == null ? "balance" : e.balance < 0 ? "deficit" : "surplus"}
          tone={e.balance == null ? undefined : e.balance < 0 ? "text-lime" : "text-warn"}
        />
      </div>
      {e.intake ? (
        <div className="mt-2">
          <Bar pct={(e.intake.k / target) * 100} color={e.gap! > 0 ? "bg-warn" : "bg-accent"} label="Calories against target" />
          <p className="mt-1 text-[13px] text-muted">
            {e.gap === 0 ? "Right on" : `${fmt(Math.abs(e.gap!))} kcal ${e.gap! < 0 ? "under" : "over"}`} your {fmt(target)} kcal target
          </p>
        </div>
      ) : null}

      {/* ---- saved entries */}
      {food.length || act.length ? (
        <div className="mt-3">
          <div className="eyebrow mb-1">Logged</div>
          {byMeal(food).map(([ml, items]) => {
            const t = totals(items);
            return (
              <div key={ml} className="mb-2">
                <div className="flex text-[13px] font-bold text-ink-2">
                  <span className="flex-1">{ml}</span>
                  <span className="tabular-nums">{fmt(t.k)} kcal</span>
                </div>
                {items.map((x) => (
                  <div key={x.id} className="flex min-h-11 items-center gap-2 text-[14px]">
                    <span className="min-w-0 flex-1 truncate">{itemText(x)}</span>
                    <span className="text-[13px] text-muted tabular-nums">
                      P {fmt(x.p)} · {x.k} kcal
                    </span>
                    {x.id ? <RemoveButton label={`Remove ${itemText(x)}`} onClick={() => onDeleteFood(x.id!)} /> : null}
                  </div>
                ))}
              </div>
            );
          })}
          {act.map((x) => {
            const a = ACTIVITIES[x.a];
            return (
              <div key={x.id} className="flex min-h-11 items-center gap-2 text-[14px]">
                <span className="min-w-0 flex-1 truncate">
                  {a?.rep ? `${x.reps ?? 0} ${a.n.toLowerCase()}` : `${a?.n ?? x.a}, ${x.min ?? 0} min`}
                </span>
                <span className="text-[13px] text-muted tabular-nums">{Math.round(actKcal(x, body.weight))} kcal</span>
                {x.id ? <RemoveButton label={`Remove ${a?.n ?? x.a}`} onClick={() => onDeleteAct(x.id!)} /> : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </Card>
  );
}

/** Match words the parser did not know: close catalog foods, your usual foods, or an online search. */
function MatchPicker({
  phrase,
  frequent,
  nameOf,
  onFound,
  onPick,
  onSkip,
}: {
  phrase: string;
  frequent: string[];
  nameOf: (f: string) => string;
  onFound: (items: ExtResult[]) => void;
  onPick: (f: string) => void;
  onSkip: () => void;
}) {
  const id = useId();
  const [q, setQ] = useState(phrase);
  const [results, setResults] = useState<ExtResult[] | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const close = useMemo(() => suggestFoods(q, 4), [q]);
  const usual = frequent.filter((f) => !close.includes(f)).slice(0, 4);

  const search = () =>
    start(async () => {
      setError("");
      const r = await searchFoodsAction(q);
      if (r.ok) {
        onFound(r.items);
        setResults(r.items);
      } else setError(r.error);
    });

  const chip = (f: string) => (
    <button key={f} type="button" onClick={() => onPick(f)} className="h-11 rounded-field border border-line bg-base px-3 text-[14px] font-semibold">
      {nameOf(f)}
    </button>
  );

  return (
    <div className="mt-2 rounded-field border border-line bg-base/40 p-2.5">
      <label className="label" htmlFor={id}>
        What was “{phrase}”?
      </label>
      <input id={id} value={q} onChange={(e) => setQ(e.target.value)} className="field" maxLength={60} />
      {close.length ? (
        <>
          <div className="mt-2 text-[13px] font-semibold text-muted">Did you mean</div>
          <div className="mt-1 flex flex-wrap gap-1.5">{close.map(chip)}</div>
        </>
      ) : null}
      {usual.length ? (
        <>
          <div className="mt-2 text-[13px] font-semibold text-muted">Your usual</div>
          <div className="mt-1 flex flex-wrap gap-1.5">{usual.map(chip)}</div>
        </>
      ) : null}

      <button
        type="button"
        onClick={search}
        disabled={pending || q.trim().length < 2}
        className="mt-3 h-11 w-full rounded-field border border-accent text-[14px] font-bold text-accent disabled:opacity-40"
      >
        {pending ? "Searching…" : "Search packaged foods online"}
      </button>
      {error ? <p className="mt-1 text-[13px] text-warn">{error}</p> : null}
      {results ? (
        results.length ? (
          <ul className="mt-2">
            {results.map((x) => (
              <li key={x.ref}>
                <button type="button" onClick={() => onPick(x.ref)} className="flex min-h-11 w-full items-center gap-2 border-t border-line-2 py-1.5 text-left text-[14px]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{x.n}</span>
                    <span className="block truncate text-[12px] text-muted">
                      {x.brand ? `${x.brand} · ` : ""}per 100 g: {fmt(x.k)} kcal, protein {x.p} g{x.servingG ? ` · serving ${fmt(x.servingG)} g` : ""}
                    </span>
                  </span>
                  <span className="text-[13px] font-bold text-accent">Use</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[13px] text-muted">No checked match found. Try a shorter name or the brand.</p>
        )
      ) : null}
      <p className="mt-2 text-[12px] text-muted">Online results come from Open Food Facts and are checked (calories must match protein, carbs and fat) before they are shown.</p>
      <button type="button" onClick={onSkip} className="mt-1 h-11 text-[14px] font-semibold text-muted">
        It wasn’t food, skip it
      </button>
    </div>
  );
}

function Stat({ value, label, tone }: { value: string; label: string; tone?: string }) {
  return (
    <div className="min-w-0 rounded-tile bg-base p-2.5">
      <div className={cx("display text-[24px]", tone)}>{value}</div>
      <div className="text-[12px] text-muted">{label}</div>
    </div>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-11 shrink-0 place-items-center rounded-field text-[18px] text-muted">
      ×
    </button>
  );
}
