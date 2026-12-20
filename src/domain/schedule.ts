import { monday, parseD } from "./dates";
import type { DayType } from "./types";

/**
 * Weekly schedule by number of gym days (weekday 0 = Sunday).
 * Legs sit on Wednesday, 72 h before weekend football.
 * On 4 gym days, Friday alternates Push and Pull week to week ("alt").
 */
const SCHED: Record<3 | 4 | 5, Record<number, DayType | "alt">> = {
  3: { 0: "football", 1: "push", 2: "pull", 3: "legs", 4: "rest", 5: "rest", 6: "football" },
  4: { 0: "football", 1: "push", 2: "pull", 3: "legs", 4: "rest", 5: "alt", 6: "football" },
  5: { 0: "football", 1: "push", 2: "pull", 3: "legs", 4: "push", 5: "pull", 6: "football" },
};

/** Friday type on a 4-day schedule: alternates by ISO week, flippable. */
export function friType(ds: string, friFlip: boolean): "push" | "pull" {
  const wk = Math.round((parseD(monday(ds)).getTime() - new Date(2024, 0, 1).getTime()) / 6048e5);
  return (wk % 2 === 0) !== !!friFlip ? "push" : "pull";
}

export function plannedType(ds: string, gymDays: number, friFlip: boolean): DayType {
  const key = Math.min(5, Math.max(3, gymDays)) as 3 | 4 | 5;
  const sch = SCHED[key] ?? SCHED[4];
  const t = sch[parseD(ds).getDay()];
  return t === "alt" ? friType(ds, friFlip) : t;
}

export const isOffice = (ds: string, officeDays: number[]) => officeDays.includes(parseD(ds).getDay());
