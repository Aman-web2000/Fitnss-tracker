import type { ActItem, FoodItem } from "./nutrition";

/**
 * Core domain types. Pure data: no framework or database imports, so the
 * domain layer can be unit-tested in isolation and reused on client and server.
 */

export type Sex = "male" | "female";
export type Goal = "recomp" | "fatloss" | "gain" | "football";
export type Experience = "lt6" | "6to24" | "gt24";
export type DayType = "push" | "pull" | "legs" | "football" | "rest";
export type GymType = "push" | "pull" | "legs";
export type DietType = "gym" | "football" | "rest";
export type Rir = "0" | "1-2" | "3+";

/** Equipment codes, used for the smallest weight jump per equipment. */
export type Equipment = "bb" | "sm" | "db" | "mc" | "cb" | "bw";

export type InjuryKey = "apt" | "shoulder" | "lowback" | "knee" | "elbow";
export type Injuries = Record<InjuryKey, boolean>;

/** Baseline lifts entered in the interview, keyed by exercise name. */
export type BaselineLifts = Record<string, { w: number; r: number }>;

export type Increments = Record<Equipment, number>;

export interface Profile {
  name: string;
  age: number;
  sex: Sex;
  height: number; // cm
  weight: number; // kg
  waist: number | null; // inches, at navel
  goal: Goal;
  exp: Experience;
  gymDays: 3 | 4 | 5;
  session: string;
  footballPerWeek: string;
  footballLen: number;
  af: number; // activity factor
  steps: string;
  sleep: number;
  eggs: number;
  wheyG: number; // protein per scoop
  scoops: number;
  creatine: number;
  inj: Injuries;
  injNote: string;
  medical: string;
  avoid: string;
  lifts: BaselineLifts;
}

export interface Settings {
  /** Default option index per slot id (Workouts tab choice). */
  choice: Record<string, number>;
  calAdj: number;
  lastAdj: string | null; // ISO date
  office: number[]; // weekdays, 0 = Sunday
  friFlip: boolean;
  inc: Increments;
}

export interface CheckIn {
  wk: string; // Monday of the week, ISO date
  date: string; // recorded on
  weight: number;
  waist: number | null;
  sleep: number | null;
  energy: number | null;
  notes: string;
  deload: boolean;
}

export interface Habits {
  eggs?: number | null;
  whey?: number | null;
  creatine?: boolean;
  water?: number | null;
  sleep?: number | null;
  kcal?: number | null;
  energy?: number | null;
  other?: number | null; // protein from other food, g
  steps?: number | null;
}

export type ChecklistGroup = "wu" | "cd" | "rs";
export type Checklists = Partial<Record<ChecklistGroup, Record<string, boolean>>>;

export interface SetEntry {
  w: number | null;
  r: number | null;
  d: boolean;
}

export interface ExerciseEntry {
  n: string; // exercise name
  opt: number; // option index within the slot
  sets: (SetEntry | null)[]; // index = set number, may have gaps
  rir: Rir;
}

export interface DayLog {
  date: string;
  type: DayType;
  ex: Record<string, ExerciseEntry>; // keyed by slot id
  hab: Habits;
  fb: { min?: number | null; int?: number | null };
  checks: Checklists;
  /** Diary food lines, in the order they were saved. */
  food?: FoodItem[];
  act?: ActItem[];
}

/** One logged session of one exercise, used for progression and charts. */
export interface Session {
  d: string;
  sets: { w: number | null; r: number }[];
  rir: Rir;
  sid: string;
}
