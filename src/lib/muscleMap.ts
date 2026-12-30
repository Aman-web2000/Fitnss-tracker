import type { InjuryKey } from "@/domain/types";

/**
 * UI-side metadata for the Target Muscle View. Pure data, no React or DB imports.
 * Kept outside src/domain/ so the parity test stays focused on the planning /
 * progression / nutrition rules.
 */

export type WorkoutMode = "push" | "pull" | "legs" | "sports" | "rest";
export type BodyView = "front" | "back";

/**
 * Anatomical regions highlighted on the SVG body.
 * Names match common lift terminology; keep them short for the callout chips.
 */
export type MuscleRegionId =
  | "chest"
  | "front_delts"
  | "side_delts"
  | "rear_delts"
  | "biceps"
  | "triceps"
  | "forearms"
  | "core"
  | "upper_back"
  | "lats"
  | "traps"
  | "lower_back"
  | "glutes"
  | "quads"
  | "hamstrings"
  | "adductors_groin"
  | "hip_flexors"
  | "calves";

export interface ModeMuscleMap {
  /** Which body view to open on when entering this mode. */
  defaultView: BodyView;
  /** Filled in warm coral — the mode's primary targets. */
  primary: MuscleRegionId[];
  /** Filled in soft peach — synergists loaded by the same slots. */
  secondary: MuscleRegionId[];
}

export const MODE_MUSCLE_MAP: Record<WorkoutMode, ModeMuscleMap> = {
  push: {
    defaultView: "front",
    primary: ["chest", "front_delts", "triceps"],
    secondary: ["side_delts", "core"],
  },
  pull: {
    defaultView: "back",
    primary: ["lats", "upper_back", "rear_delts", "biceps"],
    secondary: ["forearms", "traps"],
  },
  legs: {
    defaultView: "front",
    primary: ["quads", "hamstrings", "glutes", "calves"],
    secondary: ["lower_back", "core"],
  },
  sports: {
    defaultView: "back",
    primary: ["hamstrings", "glutes", "adductors_groin", "core"],
    secondary: ["quads", "calves", "hip_flexors"],
  },
  rest: {
    defaultView: "front",
    primary: [],
    secondary: ["hip_flexors", "upper_back", "calves"],
  },
};

/**
 * Injury flag → muscle regions where the injury creates strain.
 * The SVG renders these as a subtle amber dashed outline so the user can see
 * *why* certain exercises or muscle groups are flagged.
 */
export const INJURY_TO_REGIONS: Record<InjuryKey, MuscleRegionId[]> = {
  apt: ["hip_flexors", "lower_back"],
  shoulder: ["front_delts", "side_delts"],
  lowback: ["lower_back"],
  knee: ["quads"],
  elbow: ["triceps", "forearms"],
};

export const REGION_LABEL: Record<MuscleRegionId, string> = {
  chest: "Chest",
  front_delts: "Front Delts",
  side_delts: "Side Delts",
  rear_delts: "Rear Delts",
  biceps: "Biceps",
  triceps: "Triceps",
  forearms: "Forearms",
  core: "Core",
  upper_back: "Upper Back",
  lats: "Lats",
  traps: "Traps",
  lower_back: "Lower Back",
  glutes: "Glutes",
  quads: "Quads",
  hamstrings: "Hamstrings",
  adductors_groin: "Adductors / Groin",
  hip_flexors: "Hip Flexors",
  calves: "Calves",
};

/** Subset of modes that have a real training plan attached. */
export const LAUNCHER_MODES: WorkoutMode[] = ["push", "pull", "legs", "sports"];

export function isLauncherMode(mode: WorkoutMode | string): mode is Exclude<WorkoutMode, "rest"> {
  return mode === "push" || mode === "pull" || mode === "legs" || mode === "sports";
}

export function modeToDayType(mode: WorkoutMode): "push" | "pull" | "legs" | "football" | "rest" {
  if (mode === "sports") return "football";
  return mode;
}

export function dayTypeToMode(dt: "push" | "pull" | "legs" | "football" | "rest"): WorkoutMode {
  if (dt === "football") return "sports";
  return dt;
}
