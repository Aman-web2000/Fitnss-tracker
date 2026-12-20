"use client";

import Link from "next/link";
import { useId } from "react";
import { useFormAction } from "@/components/client/useFormAction";
import { ACTIVITY_OPTIONS, BASELINE_LIFTS, GOAL_OPTIONS } from "@/domain/profile";
import { INJ_LABEL } from "@/domain/plan";
import type { InjuryKey, Profile } from "@/domain/types";
import { saveProfileAction, type FormResult } from "@/server/actions/app";

function Field({ name, label, value, type = "number", step = "any", ...rest }: { name: string; label: string; value: string | number | null | undefined; type?: string; step?: string; required?: boolean; inputMode?: "decimal" | "numeric" | "text" }) {
  const id = useId();
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        step={type === "number" ? step : undefined}
        inputMode={type === "number" ? "decimal" : undefined}
        defaultValue={value ?? ""}
        className="field"
        {...rest}
      />
    </div>
  );
}

function Select({ name, label, value, options }: { name: string; label: string; value: string | number; options: [string | number, string][] }) {
  const id = useId();
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <select id={id} name={name} defaultValue={String(value)} className="field">
        {options.map(([v, t]) => (
          <option key={String(v)} value={String(v)}>{t}</option>
        ))}
      </select>
    </div>
  );
}

function Section({ title, children, note }: { title: string; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-card p-4">
      <h2 className="display mb-3 text-[22px] uppercase">{title}</h2>
      {children}
      {note ? <p className="mt-3 text-[13px] text-muted">{note}</p> : null}
    </section>
  );
}

export function InterviewForm({ profile, editing }: { profile: Profile; editing: boolean }) {
  const [state, onSubmit, pending] = useFormAction<FormResult>(saveProfileAction, undefined);
  const p = profile;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
      <Section title="Body">
        <div className="grid grid-cols-2 gap-3">
          <Field name="name" label="Name" value={p.name} type="text" />
          <Field name="age" label="Age" value={p.age} />
          <Select name="sex" label="Sex" value={p.sex} options={[["male", "Male"], ["female", "Female"]]} />
          <Field name="height" label="Height (cm)" value={p.height} />
          <Field name="weight" label="Weight (kg)" value={p.weight} />
          <Field name="waist" label="Waist at navel (in)" value={p.waist} />
        </div>
      </Section>

      <Section title="Goal and training" note="6 gym days is not offered: with 2–3 football games a week it leaves too little recovery.">
        <div className="grid grid-cols-2 gap-3">
          <Select name="goal" label="Main goal" value={p.goal} options={GOAL_OPTIONS} />
          <Select name="exp" label="Training experience" value={p.exp} options={[["lt6", "Under 6 months"], ["6to24", "6–24 months"], ["gt24", "2+ years"]]} />
          <Select name="gymDays" label="Gym days a week" value={p.gymDays} options={[[3, "3 days"], [4, "4 days"], [5, "5 days"]]} />
          <Select name="session" label="Session length" value={p.session} options={[["45", "45 min"], ["45–60", "45–60 min"], ["60–75", "60–75 min"], ["90", "90 min"]]} />
          <Select name="footballPerWeek" label="Football" value={p.footballPerWeek} options={[["0", "Rarely"], ["1", "1× a week"], ["2–3", "2–3× a week"], ["3+", "3+ a week"]]} />
          <Field name="footballLen" label="Minutes per game" value={p.footballLen} />
          <div className="col-span-2">
            <Select name="af" label="Daily activity (all-in)" value={p.af} options={ACTIVITY_OPTIONS} />
          </div>
          <Field name="steps" label="Daily steps" value={p.steps} type="text" />
          <Field name="sleep" label="Sleep (h a night)" value={p.sleep} />
        </div>
      </Section>

      <Section
        title="Pain, injuries, health"
        note="If you have any medical condition, check this plan with a doctor or registered dietitian. Stop and see a doctor for pain beyond normal soreness, dizziness or chest pain."
      >
        <fieldset>
          <legend className="label">Tap anything that applies</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(INJ_LABEL) as InjuryKey[]).map((k) => (
              <label key={k} className="cursor-pointer">
                <input type="checkbox" name={`inj.${k}`} defaultChecked={p.inj[k]} className="peer sr-only" />
                <span className="inline-flex h-11 items-center rounded-field border border-line bg-base px-3.5 text-[14px] font-semibold text-ink-2 peer-checked:border-accent peer-checked:bg-accent peer-checked:text-base peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                  {k === "apt" ? "Anterior pelvic tilt" : INJ_LABEL[k][0].toUpperCase() + INJ_LABEL[k].slice(1)}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 flex flex-col gap-3">
          <Field name="injNote" label="Notes on pain (where, which movement)" value={p.injNote} type="text" />
          <Field name="medical" label='Medical conditions, or "none"' value={p.medical} type="text" />
        </div>
      </Section>

      <Section title="Food and supplements">
        <div className="grid grid-cols-2 gap-3">
          <Field name="eggs" label="Eggs a day" value={p.eggs} />
          <Field name="wheyG" label="Whey protein / scoop (g)" value={p.wheyG} />
          <Field name="scoops" label="Scoops a day" value={p.scoops} />
          <Field name="creatine" label="Creatine (g a day)" value={p.creatine} />
          <div className="col-span-2">
            <Field name="avoid" label="Foods you avoid or dislike" value={p.avoid} type="text" />
          </div>
        </div>
      </Section>

      <Section title="Current lifts (optional)" note="Used to set your first targets about 10% lighter after a break.">
        <div className="flex flex-col gap-3">
          {BASELINE_LIFTS.map(([name, label]) => (
            <div key={name} className="grid grid-cols-2 gap-3">
              <Field name={`lift.${name}.w`} label={`${label} kg`} value={p.lifts[name]?.w} />
              <Field name={`lift.${name}.r`} label="reps" value={p.lifts[name]?.r} />
            </div>
          ))}
        </div>
      </Section>

      {state?.error ? (
        <p role="alert" className="rounded-field border border-[#4a2020] bg-[#2a1414] px-3 py-2.5 text-[14px] text-[#ffb4b4]">
          <b>Please check:</b> {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="h-13 rounded-field bg-accent text-[16px] font-extrabold text-base hover:bg-accent-hover disabled:opacity-60">
        {pending ? "Building…" : editing ? "Save and recalculate" : "Build my plan"}
      </button>
      {editing ? (
        <Link href="/more" className="grid h-12 place-items-center rounded-field border border-line text-[15px] font-semibold">
          Cancel
        </Link>
      ) : null}
    </form>
  );
}
