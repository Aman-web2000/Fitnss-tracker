"use client";

import { useId, useOptimistic, useTransition } from "react";
import { useFormAction } from "@/components/client/useFormAction";
import { useToast } from "@/components/client/Toast";
import { cx } from "@/components/ui";
import { WD } from "@/domain/dates";
import type { Equipment, Settings } from "@/domain/types";
import { resetAllAction, updateSettingsAction, type FormResult } from "@/server/actions/app";

const EQUIP: [Equipment, string][] = [
  ["bb", "Barbell"],
  ["sm", "Smith"],
  ["db", "Dumbbell (each)"],
  ["mc", "Machine stack"],
  ["cb", "Cable"],
];

export function SettingsForm({ settings, gymDays, fridayThisWeek }: { settings: Settings; gymDays: number; fridayThisWeek: "push" | "pull" }) {
  const [s, setS] = useOptimistic(settings, (cur, patch: Partial<Settings>) => ({ ...cur, ...patch }));
  const [, start] = useTransition();
  const toast = useToast();
  const id = useId();

  const apply = (patch: Partial<Settings>, server: Parameters<typeof updateSettingsAction>[0]) =>
    start(async () => {
      setS(patch);
      const r = await updateSettingsAction(server);
      if (!r.ok) toast(r.error, "error");
    });

  const toggleOffice = (w: number) => {
    const office = s.office.includes(w) ? s.office.filter((x) => x !== w) : [...s.office, w];
    apply({ office }, { office });
  };

  const fri = s.friFlip !== settings.friFlip ? (fridayThisWeek === "push" ? "pull" : "push") : fridayThisWeek;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="label">Office days (make-ahead meals)</div>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((w) => (
            <button
              key={w}
              aria-pressed={s.office.includes(w)}
              onClick={() => toggleOffice(w)}
              className={cx("h-11 flex-1 rounded-field text-[14px] font-bold", s.office.includes(w) ? "bg-accent text-base" : "border border-line text-ink-2")}
            >
              {WD[w]}
            </button>
          ))}
        </div>
      </div>
      {gymDays === 4 ? (
        <div>
          <div className="label">This Friday is</div>
          <div className="flex gap-1.5">
            {(["push", "pull"] as const).map((x) => (
              <button
                key={x}
                aria-pressed={fri === x}
                onClick={() => fri !== x && apply({ friFlip: !s.friFlip }, { friFlip: !s.friFlip })}
                className={cx("h-11 flex-1 rounded-field text-[14px] font-bold capitalize", fri === x ? "bg-accent text-base" : "border border-line text-ink-2")}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div>
        <div className="label">Smallest weight jump (kg)</div>
        <div className="grid grid-cols-2 gap-3">
          {EQUIP.map(([k, l]) => (
            <div key={k}>
              <label className="mb-1 block text-[12px] text-muted" htmlFor={id + k}>{l}</label>
              <input
                id={id + k}
                inputMode="decimal"
                defaultValue={s.inc[k]}
                onBlur={(e) => {
                  const v = Number(e.target.value.replace(",", "."));
                  if (Number.isFinite(v) && v >= 0 && v <= 20 && v !== settings.inc[k]) apply({ inc: { ...s.inc, [k]: v } }, { inc: { [k]: v } });
                }}
                className="field"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ResetForm() {
  const [state, onSubmit, pending] = useFormAction<FormResult>(resetAllAction, undefined);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <p className="text-[14px] text-muted">Deletes every log, check-in and setting in this account. Download a backup first. Type <b className="text-ink">DELETE</b> to confirm.</p>
      <input name="confirm" autoComplete="off" className="field" aria-label="Type DELETE to confirm" />
      {state?.error ? <p role="alert" className="text-[14px] text-danger">{state.error}</p> : null}
      <button disabled={pending} className="h-12 rounded-field border border-danger font-bold text-danger disabled:opacity-60">
        {pending ? "Deleting…" : "Delete all my data"}
      </button>
    </form>
  );
}
