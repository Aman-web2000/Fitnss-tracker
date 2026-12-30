import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RestoreForm } from "@/components/client/RestoreForm";
import { ThemeSwitcher } from "@/components/client/ThemeSwitcher";
import { Card, CardTitle, Disclosure, Muted, PageHeader, PageSkeleton, Table } from "@/components/ui";
import { INJ_LABEL } from "@/domain/plan";
import { EXP_LABEL, GOAL_LABEL } from "@/domain/profile";
import { friType } from "@/domain/schedule";
import { fmtRate, targets } from "@/domain/targets";
import type { InjuryKey } from "@/domain/types";
import { LogoutButton } from "@/components/client/LogoutButton";
import { requireAppContext } from "@/server/dal";
import { ResetForm, SettingsForm } from "./MoreClient";

export const metadata: Metadata = { title: "More" };

export default function MorePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <More />
    </Suspense>
  );
}

async function More() {
  const { user, profile: p, settings, today } = await requireAppContext();
  const T = targets(p, settings.calAdj);
  const injs = (Object.keys(INJ_LABEL) as InjuryKey[]).filter((k) => p.inj[k]).map((k) => INJ_LABEL[k]);

  return (
    <>
      <PageHeader over={<span className="normal-case">{user.email}</span>} title="Profile" />

      <Card>
        <CardTitle aside={<Link href="/onboarding" className="text-[14px] font-semibold text-accent">Edit</Link>}>What you told me</CardTitle>
        <ul className="list-disc space-y-1.5 pl-5 text-[14px] marker:text-dim">
          <li>
            {p.name}, {p.age}, {p.sex}, {p.height} cm, {p.weight} kg{p.waist ? `, waist ${p.waist} in` : ""}
          </li>
          <li>
            Goal: {GOAL_LABEL[p.goal]} · experience: {EXP_LABEL[p.exp]} · gym {p.gymDays} days, {p.session} min · football {p.footballPerWeek}×/week, {p.footballLen} min
          </li>
          <li>
            Steps {p.steps} · sleep {p.sleep} h · pain/posture: {injs.join(", ") || "none"} · medical: {p.medical}
          </li>
          <li>
            {p.eggs} eggs a day · whey {p.wheyG} g protein per scoop × {p.scoops} · creatine {p.creatine} g daily
          </li>
          {p.avoid ? <li>Avoid: {p.avoid}</li> : null}
        </ul>
      </Card>

      <Card>
        <CardTitle>Calculated targets</CardTitle>
        <Table
          rows={[
            ["BMR (Mifflin-St Jeor)", `${Math.round(T.bmr)} kcal`],
            [`Maintenance (× ${p.af})`, `${Math.round(T.tdee)} kcal`],
            ["Goal adjustment", `${Math.round(T.adj * 100)}%${settings.calAdj ? ` ${settings.calAdj > 0 ? "+" : ""}${settings.calAdj} kcal` : ""}`],
            ["Gym / football / rest day", `${T.k.gym} / ${T.k.football} / ${T.k.rest} kcal`],
            ["Protein · fat (every day)", `${T.P} g · ${T.F} g`],
            ["Carbs gym / football / rest", `${T.C.gym} / ${T.C.football} / ${T.C.rest} g`],
            ["Water gym / football / rest", `${T.water.gym} / ${T.water.football} / ${T.water.rest} L`],
            ["Safe calorie floor", `${T.floor} kcal`],
            ["Target rate", `${fmtRate(T.rate[0])} to ${fmtRate(T.rate[1])}`],
          ]}
        />
        <Link href="/onboarding" className="mt-3 grid h-12 place-items-center rounded-field border border-line font-bold">
          Redo the interview
        </Link>
      </Card>

      <Card>
        <CardTitle>Coach’s notes</CardTitle>
        <ul className="list-disc space-y-1.5 pl-5 text-[14px] marker:text-dim">
          <li>Sleep is your biggest lever: moving from {p.sleep} to 7+ hours helps recovery and appetite control more than any diet tweak.</li>
          {p.inj.apt ? <li>Pelvic tilt: keep the hip-flexor stretch, glute bridge and dead bug in every warm-up. If it ever becomes painful, see a physiotherapist.</li> : null}
          <li>Fat on the thighs and glutes can’t be targeted; it comes off with overall fat loss.</li>
        </ul>
      </Card>

      <Card>
        <CardTitle>Appearance</CardTitle>
        <p className="mb-2 text-[14px] text-muted">Pick a theme. Frosted Bio-Ceramic is the default; Obsidian and Aurora are readymade alternates.</p>
        <ThemeSwitcher />
      </Card>

      <Disclosure summary="Settings">
        <SettingsForm settings={settings} gymDays={p.gymDays} fridayThisWeek={friType(today, settings.friFlip)} />
      </Disclosure>

      <Disclosure summary="How the numbers are calculated">
        <ol className="list-decimal space-y-2 pl-5 text-[14px] marker:text-muted">
          <li>
            <b>BMR</b> (Mifflin-St Jeor): 10 × weight kg + 6.25 × height cm − 5 × age + 5 (men) or −161 (women). You: {Math.round(T.bmr)} kcal.
          </li>
          <li>
            <b>Maintenance</b> = BMR × activity factor ({p.af}) = {Math.round(T.tdee)} kcal.
          </li>
          <li>
            <b>Gym-day calories</b> = maintenance × (1 + goal adjustment), rounded to 50. Recomposition uses −15% when BMI is 27+ (yours {T.bmi.toFixed(1)}), otherwise −8%. Fat loss −20%, muscle gain +8%, football −5%. Football days +200 kcal, rest days −250 kcal. Never below the floor: your BMR rounded up, at least 1,500 kcal.
          </li>
          <li>
            <b>Protein</b> = 1.8 g per kg, rounded to 5, capped at 2.2 g per kg of your weight at BMI 25. <b>Fat</b> = 0.8 g per kg. <b>Carbs</b> = remaining calories ÷ 4.
          </li>
          <li>
            <b>Water</b> = 35 ml per kg, +0.5 L on gym days, +0.8 L on football days.
          </li>
          <li>
            <b>Double progression:</b> stay at a weight until every set reaches the top of the rep range with reps to spare, then add the smallest jump. Below the range two sessions running → drop about 10%. After a break, the first target is about 10% under your old lifts.
          </li>
          <li>
            <b>Estimated 1RM</b> (Epley) = weight × (1 + reps ÷ 30). Less accurate above about 10 reps.
          </li>
          <li>
            <b>Calorie rule:</b> trend = slope of your last 3–4 weekly check-ins (2+ weeks). Above target range → −150 kcal; below → +150 kcal; wait 2 weeks between changes; never below the floor.
          </li>
          <li>
            <b>Deload:</b> suggested after about 6 weeks in a row with 3+ gym sessions.
          </li>
        </ol>
      </Disclosure>

      <div id="backup" />
      <Disclosure summary="Backup and restore">
        <Muted className="mb-3">
          Your data lives in the app’s database and follows your account to every device. Download a backup now and then anyway. The file is the same format as the single-page v1 app, so it works in both.
        </Muted>
        <a href="/api/export" download className="mb-5 grid h-12 place-items-center rounded-field bg-accent font-extrabold text-base">
          Download backup (.json)
        </a>
        <a href="/api/export/ml" download className="mb-1 grid h-12 place-items-center rounded-field border border-line font-bold">
          Download ML training data (.json)
        </a>
        <Muted className="mb-5">Every logged day with food, activity, steps, weigh-ins, calorie estimates and your diary messages.</Muted>
        <RestoreForm />
      </Disclosure>

      <Disclosure summary="Medical disclaimer">
        <p className="text-[14px] text-muted">
          This is general fitness guidance, not medical advice. Targets are estimates from standard formulas. If you develop a medical condition (for example cholesterol, kidney, diabetes or heart issues), check the plan with a doctor or registered dietitian. Stop training and see a doctor if you feel pain beyond normal soreness, dizziness, chest pain or unusual shortness of breath.
        </p>
      </Disclosure>

      <Disclosure summary="Reset all data">
        <ResetForm />
      </Disclosure>

      <LogoutButton className="h-12 w-full rounded-field border border-line font-bold text-ink-2" />
    </>
  );
}
