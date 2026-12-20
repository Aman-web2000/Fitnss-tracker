import type { Experience, Goal, Profile, Settings } from "./types";

/** Sample profile: interview defaults and test data. The numbers are pinned by the parity tests. */
export const DEFAULT_PROFILE: Profile = {
  name: "Alex",
  age: 26,
  sex: "male",
  height: 173,
  weight: 90,
  waist: 34,
  goal: "recomp",
  exp: "lt6",
  gymDays: 4,
  session: "45–60",
  footballPerWeek: "2–3",
  footballLen: 60,
  af: 1.55,
  steps: "7–8k",
  sleep: 6,
  eggs: 6,
  wheyG: 24,
  scoops: 1,
  creatine: 5,
  inj: { apt: true, shoulder: false, lowback: false, knee: false, elbow: false },
  injNote: "",
  medical: "none",
  avoid: "",
  lifts: {
    "Incline dumbbell press (30°)": { w: 25, r: 8 },
    "Lat pulldown": { w: 50, r: 8 },
    "Barbell back squat (high bar)": { w: 70, r: 8 },
  },
};

export const DEFAULT_SETTINGS: Settings = {
  choice: {},
  calAdj: 0,
  lastAdj: null,
  office: [2, 4, 3],
  friFlip: false,
  inc: { bb: 2.5, sm: 2.5, db: 2.5, mc: 5, cb: 2.5, bw: 0 },
};

export const GOAL_LABEL: Record<Goal, string> = {
  recomp: "recomposition",
  fatloss: "fat loss",
  gain: "muscle gain",
  football: "football fitness + physique",
};

export const GOAL_OPTIONS: [Goal, string][] = [
  ["recomp", "Recomposition"],
  ["fatloss", "Fat loss"],
  ["gain", "Muscle gain"],
  ["football", "Football fitness + physique"],
];

export const EXP_LABEL: Record<Experience, string> = {
  lt6: "under 6 months",
  "6to24": "6–24 months",
  gt24: "2+ years",
};

export const ACTIVITY_OPTIONS: [number, string][] = [
  [1.2, "Desk job, little exercise"],
  [1.375, "Desk job + 1–3 sessions a week"],
  [1.55, "Desk job + 4–7 sessions a week (gym + football)"],
  [1.725, "On your feet all day + hard training"],
];

/** The three lifts the interview asks about, with short labels. */
export const BASELINE_LIFTS: [string, string][] = [
  ["Incline dumbbell press (30°)", "Incline DB press (per hand)"],
  ["Lat pulldown", "Lat pulldown"],
  ["Barbell back squat (high bar)", "Back squat"],
];
