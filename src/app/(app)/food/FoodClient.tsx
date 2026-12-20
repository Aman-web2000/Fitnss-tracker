"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/client/Toast";
import { SaveIndicator, usePersist } from "@/components/client/usePersist";
import { addD, fmtShort } from "@/domain/dates";
import type { Body } from "@/domain/energy";
import type { ExtFood } from "@/domain/nutrition";
import { dayProtein } from "@/domain/training";
import type { DayLog, DayType } from "@/domain/types";
import { deleteActivityAction, deleteFoodAction } from "@/server/actions/app";
import { DiaryCard } from "./DiaryCard";

interface Props {
  date: string;
  today: string;
  type: DayType;
  initialLog: DayLog | null;
  target: number;
  proteinTarget: number;
  wheyG: number;
  body: Body;
  aliases: [string, string][];
  frequent: string[];
  ext: Record<string, ExtFood>;
}

export function FoodClient(props: Props) {
  const { date, today, type } = props;
  const [log, setLog] = useState<DayLog>(() => props.initialLog ?? { date, type, ex: {}, hab: {}, fb: {}, checks: {} });
  const toast = useToast();
  const router = useRouter();
  const { save, flush, status } = usePersist((m) => toast(m, "error"));
  const protein = Math.round(dayProtein(log, props.wheyG));

  const update = (fn: (d: DayLog) => void) =>
    setLog((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

  return (
    <>
      <header className="flex items-end justify-between gap-3 pt-1">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold uppercase text-muted">{date === today ? "Today" : fmtShort(date)}</div>
          <h1 className="display truncate text-[44px] uppercase">Food</h1>
        </div>
        <div className="flex flex-col items-end">
          <span className="display text-[30px] text-accent">
            {protein}
            <span className="text-muted">/{props.proteinTarget}</span>
          </span>
          <span className="text-[12px] text-muted">protein (g)</span>
          <SaveIndicator status={status} />
        </div>
      </header>

      <div className="flex items-center gap-2">
        <Link href={`/food?date=${addD(date, -1)}`} aria-label="Previous day" className="grid size-11 place-items-center rounded-field border border-line bg-card text-[20px]">‹</Link>
        <input
          type="date"
          aria-label="Go to date"
          value={date}
          max={today}
          onChange={(e) => e.target.value && router.push(`/food?date=${e.target.value}`)}
          className="h-11 flex-1 rounded-field border border-line bg-card px-2 text-center text-[15px] font-semibold text-ink"
        />
        {date < today ? (
          <Link href={`/food?date=${addD(date, 1)}`} aria-label="Next day" className="grid size-11 place-items-center rounded-field border border-line bg-card text-[20px]">›</Link>
        ) : null}
      </div>

      <DiaryCard
        date={date}
        log={log}
        body={props.body}
        target={props.target}
        wheyG={props.wheyG}
        aliases={props.aliases}
        frequent={props.frequent}
        ext={props.ext}
        flush={flush}
        onDeleteFood={(id) => {
          update((d) => void (d.food = d.food?.filter((x) => x.id !== id)));
          save(`food:${id}`, () => deleteFoodAction(id), 0, "diary");
        }}
        onDeleteAct={(id) => {
          update((d) => void (d.act = d.act?.filter((x) => x.id !== id)));
          save(`act:${id}`, () => deleteActivityAction(id), 0, "diary");
        }}
      />
    </>
  );
}
