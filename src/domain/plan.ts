import type { DayType, Equipment, GymType, InjuryKey } from "./types";

/**
 * Training plan: a Push / Pull / Legs split plus a football-day resilience
 * block. Each slot has three ranked exercise options. Rankings are coaching
 * judgment weighing stimulus per unit of fatigue and injury risk, ease of
 * progressive overload, and equipment availability.
 *
 * Order rationale (research-backed; see workout-research.md):
 * - Push: pec isolation before shoulder press keeps triceps/front-delt
 *   fatigue from bleeding into the press, and the overhead triceps extension
 *   is now #1 (Maeo 2023 MRI showed +28.5% long-head vs +19.6% pushdown).
 * - Legs: Squat → Seated leg curl → RDL → Leg extension → Calves. The seated
 *   leg curl after squats gives the spinal erectors a break before the hinge,
 *   and leg extension is the only lift that grows rectus femoris reliably
 *   (Zabaleta-Korta 2021). Hip thrust is dropped from the default because
 *   Plotkin 2023 showed squats already grow the glutes similarly well.
 * - Isolations on the short end use 75 s rest (Singer 2024 Bayesian
 *   meta-analysis: small hypertrophy edge for >60 s, plateauing past ~90 s).
 */

export interface ExerciseOption {
  n: string;
  eq: Equipment;
  why: string;
  flags: InjuryKey[];
}

export interface Slot {
  id: string;
  name: string;
  sets: number;
  lo: number;
  hi: number;
  restS: number;
  rest: string;
  rir: string;
  cue: string;
  opts: ExerciseOption[];
  unit: "reps" | "s";
}

export interface DayPlan {
  name: string;
  focus: string;
  warm: string[];
  slots: Slot[];
  cool: [string, string][];
}

const O = (n: string, eq: Equipment, why: string, flags: InjuryKey[] = []): ExerciseOption => ({ n, eq, why, flags });
const SL = (
  id: string,
  name: string,
  sets: number,
  lo: number,
  hi: number,
  restS: number,
  rest: string,
  rir: string,
  cue: string,
  opts: ExerciseOption[],
  unit: "reps" | "s" = "reps",
): Slot => ({ id, name, sets, lo, hi, restS, rest, rir, cue, opts, unit });

export const PLAN: Record<GymType | "football", DayPlan> = {
  push: {
    name: "Push",
    focus: "Chest, shoulders, triceps",
    warm: [
      "5 min easy bike or incline walk",
      "Arm circles ×10 each way",
      "Band or light cable pull-aparts ×15",
      "Scapular push-ups ×10",
      "Dead bug ×8 per side, ribs down",
      "Ramp-up sets on the first press: 50% ×10, 75% ×5",
    ],
    slots: [
      SL("p1", "Main press", 3, 6, 10, 150, "2–3 min", "1–2 reps in reserve", "Shoulder blades pinned back and down, feet planted, ribs down: don’t over-arch.", [
        O("Incline dumbbell press (30°)", "db", "Strong chest stimulus; the free path is easy on shoulders, and you already train it."),
        O("Smith machine incline press", "sm", "Very stable and easy to load in small jumps, but less stabiliser work."),
        O("Barbell bench press", "bb", "Best overload potential, but needs more skill and a spotter near failure.", ["shoulder"]),
      ]),
      // p3 moved ahead of p2 so pec-isolation gets triceps/front-delt fatigue while it can still help, not after the press.
      SL("p3", "Chest isolation", 2, 10, 15, 90, "90 s", "1–2 reps in reserve", "Slight elbow bend, hug a big tree, pause 1 s squeezed.", [
        O("Pec deck", "mc", "Constant tension, no balance needed, very low injury risk."),
        O("Cable fly (mid height)", "cb", "Tension through the full range and an adjustable angle."),
        O("Flat dumbbell fly", "db", "Big stretch, but heavy loads stress the shoulder at the bottom.", ["shoulder"]),
      ]),
      SL("p2", "Shoulder press", 3, 8, 12, 120, "2 min", "1–2 reps in reserve", "Back on a high-incline pad, glutes squeezed, press slightly back over your head.", [
        O("Seated dumbbell shoulder press", "db", "Back support limits lower-back arching; natural pressing path."),
        O("Smith machine seated press", "sm", "Stable and easy to progress; the fixed bar path suits some shoulders less."),
        O("Standing barbell overhead press", "bb", "Great full-body strength, but invites lower-back arching with pelvic tilt.", ["apt", "lowback", "shoulder"]),
      ]),
      SL("p4", "Side delts", 3, 12, 20, 75, "75 s", "0–2 reps in reserve", "Lead with the elbows, raise to shoulder height, no swinging.", [
        // why updated per Larsen 2025: cable vs DB lateral raise produced ~equal hypertrophy when ROM and proximity to failure were matched.
        O("Cable lateral raise", "cb", "Even tension through the whole lift and easy small jumps; ~equal hypertrophy to DBs when ROM and proximity to failure match (Larsen 2025)."),
        O("Dumbbell lateral raise", "db", "Available everywhere; tension drops near the bottom, but matches cables for hypertrophy (Larsen 2025)."),
        O("Wide-grip cable upright row (to lower chest)", "cb", "Loads side delts heavily but can pinch the shoulder if pulled too high.", ["shoulder"]),
      ]),
      // p5 re-ranked: overhead cable triceps extension is now #1 (Maeo 2023 MRI hypertrophy data).
      SL("p5", "Triceps", 3, 10, 15, 75, "75 s", "1–2 reps in reserve", "Elbows pinned to your sides, full lockout, control the way up.", [
        O("Overhead cable triceps extension", "cb", "Top triceps builder per Maeo 2023 MRI: +28.5% long head, +19.9% whole triceps — and long head is what pressing alone misses."),
        O("Cable rope pushdown", "cb", "Elbow-friendly, easy to learn, simple to progress."),
        O("Dumbbell skull crusher", "db", "Good stimulus but harder on the elbows as weight climbs.", ["elbow"]),
      ]),
    ],
    cool: [
      ["Doorway chest stretch", "30 s ×2 per side"],
      ["Cross-body shoulder stretch", "30 s per side"],
      ["Overhead triceps stretch", "30 s per side"],
      ["Half-kneeling hip-flexor stretch, glute squeezed", "45 s per side"],
      ["Child’s pose", "45 s"],
    ],
  },
  pull: {
    name: "Pull",
    focus: "Back, rear delts, biceps",
    warm: [
      "5 min rower or bike",
      "Cat-cow ×8",
      "Thoracic rotations ×8 per side",
      "Scapular pull-ups or dead hangs 2 × 8",
      "Glute bridge ×12 with 2 s squeeze",
      "Ramp-up on pulldown: 50% ×10, 75% ×5",
    ],
    slots: [
      SL("l1", "Vertical pull", 3, 6, 10, 150, "2–3 min", "1–2 reps in reserve", "Chest up, drive elbows down to your back pockets, no leaning back.", [
        O("Lat pulldown", "mc", "Loads below bodyweight and progresses steadily; you already log it."),
        O("Pull-ups (band-assisted if needed)", "bw", "Top-tier lat builder, but hard at 90 kg. Progress by reps or by using less band."),
        O("Single-arm cable pulldown (kneeling)", "cb", "Great range and feel for the lat, but each set takes twice as long."),
      ]),
      SL("l2", "Row", 3, 8, 12, 120, "2 min", "1–2 reps in reserve", "Pull to the lower ribs, pause, let the shoulder blades stretch forward.", [
        O("Chest-supported dumbbell row (incline bench)", "db", "No lower-back load, so all the effort goes to the back. Good with pelvic tilt."),
        O("Seated cable row", "cb", "Stable and easy to progress; keep the torso still."),
        O("Barbell bent-over row", "bb", "Heavy overload, but the hinged position loads the lower back.", ["apt", "lowback"]),
      ]),
      // 60 s → 75 s per Singer 2024.
      SL("l3", "Rear delts / upper back", 2, 12, 20, 75, "75 s", "0–2 reps in reserve", 'Arms long, sweep wide, think "pull the handles apart".', [
        O("Reverse pec deck", "mc", "Isolates rear delts with no balance or back load."),
        O("Cable face pull (rope)", "cb", "Rear delts plus rotator cuff; good for posture."),
        O("Bent-over dumbbell reverse fly", "db", "Works anywhere, but the hinge position limits load.", ["lowback"]),
      ]),
      SL("l4", "Biceps", 3, 8, 12, 75, "75 s", "1–2 reps in reserve", "Elbows still, full stretch at the bottom, no swinging.", [
        O("Dumbbell curl (supinating)", "db", "Simple, in every gym, and each arm works equally."),
        O("Cable curl (straight or EZ bar)", "cb", "Constant tension and smooth small increments."),
        O("Incline dumbbell curl", "db", "Excellent stretch, but lighter loads and harder on the front of the shoulder.", ["shoulder"]),
      ]),
      // 60 s → 75 s per Singer 2024. Drop this slot first if short on time: l1/l2/l4 already cover brachialis/forearms.
      SL("l5", "Forearms / brachialis", 2, 10, 15, 75, "75 s", "1–2 reps in reserve", "Neutral grip, lower slowly.", [
        O("Dumbbell hammer curl", "db", "Hits brachialis and forearms; easy to progress."),
        O("Cable rope hammer curl", "cb", "Constant tension, joint-friendly."),
        O("EZ-bar reverse curl", "bb", "Strong forearm work but can irritate the elbows.", ["elbow"]),
      ]),
    ],
    cool: [
      ["Lat stretch on bench or rack", "45 s per side"],
      ["Biceps wall stretch", "30 s per side"],
      ["Thread the needle", "30 s per side"],
      ["Half-kneeling hip-flexor stretch", "45 s per side"],
      ["Child’s pose", "45 s"],
    ],
  },
  legs: {
    name: "Legs",
    focus: "Quads, hamstrings, calves (and glutes, built via Squat + RDL)",
    warm: [
      "5 min easy bike",
      "Leg swings front-back and side ×10 each",
      "Glute bridge ×15 with 2 s squeeze",
      "Bodyweight squat ×10",
      "Half-kneeling hip-flexor stretch 30 s per side",
      "Ramp-up on squat: bar ×10, 50% ×8, 75% ×4",
    ],
    // New order (research update): Squat → Seated leg curl → RDL → Leg extension → Calves.
    // Hip thrust (g5) is intentionally dropped: Plotkin 2023 showed squats grow the
    // glutes as well as hip thrusts while also building quads and adductors, and
    // removing it brings the session back into the 45–60 min target.
    slots: [
      SL("g1", "Squat", 3, 6, 10, 180, "2–3 min", "2 reps in reserve", "Brace, ribs stacked over hips, knees track over toes, only as deep as you control.", [
        O("Barbell back squat (high bar)", "bb", "Best overall overload; you already squat 70 kg. Technique first.", ["knee", "lowback"]),
        O("Smith machine squat", "sm", "Stable path and low skill, so it is safe to push close to failure.", ["knee"]),
        O("Goblet squat (dumbbell)", "db", "Teaches an upright torso, but your 40 kg heaviest dumbbell caps it."),
      ]),
      SL("g4", "Hamstring curl", 3, 10, 15, 90, "90 s", "1–2 reps in reserve", "Lean slightly forward, curl fully, take 2 s to lower.", [
        O("Seated leg curl", "mc", "Trains hamstrings at long length; easiest to progress."),
        O("Nordic curl (feet anchored)", "bw", "Excellent for sprint-related hamstring resilience, but hard to scale."),
        O("Swiss-ball or towel slider leg curl", "bw", "No machine needed, but tough to load progressively."),
      ]),
      SL("g2", "Hip hinge", 3, 8, 10, 150, "2–3 min", "2 reps in reserve", "Hips back, soft knees locked at ~15°, bar close to the legs, stop when hamstrings are tight. Spine neutral.", [
        O("Romanian deadlift (barbell)", "bb", "Top hamstring and glute builder; strengthens the muscles that counter pelvic tilt.", ["lowback"]),
        O("Dumbbell Romanian deadlift", "db", "Same pattern and easier to learn; capped at 40 kg per hand.", ["lowback"]),
        O("Conventional deadlift", "bb", "Big strength lift, but high fatigue and less hamstring focus than the RDL.", ["lowback", "apt"]),
      ]),
      // g3 re-ranked: Leg extension is now #1 — the only lift that grows rectus femoris reliably (Zabaleta-Korta 2021).
      SL("g3", "Quads (higher reps)", 3, 10, 15, 90, "90 s", "1–2 reps in reserve", "Lower back flat on the pad, full controlled depth.", [
        O("Leg extension", "mc", "Top pick: the only lift that grows rectus femoris reliably (Zabaleta-Korta 2021), zero spinal load, fast setup.", ["knee"]),
        O("Leg press", "mc", "Heavy quad work with little back load or skill."),
        O("Bulgarian split squat (dumbbells)", "db", "Huge stimulus and stretches the hip flexors, but very tiring.", ["knee"]),
      ]),
      // Sets bumped from 3 to 10–15 (kept), rest 60 s → 75 s per Singer 2024.
      SL("g6", "Calves", 3, 10, 15, 75, "75 s", "1–2 reps in reserve", "Full stretch at the bottom with a 1 s pause, rise high.", [
        O("Standing calf raise (Smith or step)", "sm", "Heavy loading through a full range; deep bottom-stretch pause is what grows the gastrocnemius (Kassiano 2023)."),
        O("Leg press calf press", "mc", "Easy to load; keep the knees soft and straight."),
        O("Single-leg dumbbell calf raise", "db", "Needs only a step and evens out left-right differences."),
      ]),
    ],
    cool: [
      ["Couch stretch or half-kneeling quad and hip-flexor", "60 s per side"],
      ["Lying hamstring stretch with a strap", "45 s per side"],
      ["Figure-4 glute stretch", "45 s per side"],
      ["Calf wall stretch", "30 s per side"],
      ["90/90 breathing, back flat, ribs down", "5 slow breaths"],
    ],
  },
  football: {
    name: "Football",
    focus: "Warm-up, resilience, recovery",
    warm: [
      "Easy jog 5 min",
      "Hip in / hip out walking ×10 each",
      "Side shuffles and carioca 2 × 15 m",
      "High knees and butt kicks 2 × 15 m",
      "Walking lunge with twist ×6 per side",
      "Progressive runs 3 × 30 m at 60 → 80 → 90%",
    ],
    slots: [
      SL("f1", "Hamstrings", 1, 5, 5, 60, "60 s", "Easy: 3+ in reserve", "Lower as slowly as you can, catch yourself with your hands. Keep it light before a game.", [
        O("Nordic curl (partner holds ankles)", "bw", "The most widely used hamstring-protection drill in football coaching; tiny volume pre-game."),
        O("Single-leg RDL (bodyweight)", "bw", "Hamstrings plus balance with low fatigue."),
        O("Bodyweight good morning", "bw", "Gentle hamstring prep when you have no partner."),
      ]),
      SL("f2", "Groin / adductors", 1, 15, 20, 45, "45 s", "Easy hold", "Body in a straight line, top leg on a partner or bench, hold.", [
        O("Copenhagen plank (short lever, knee on bench)", "bw", "Targets the adductors, a common strain site in football."),
        O("Side-lying adductor raise", "bw", "Easier regression, no partner needed."),
        O("Adductor squeeze (ball between knees)", "bw", "Isometric and very low risk; quick before a game."),
      ], "s"),
      SL("f3", "Core / hips", 2, 20, 30, 30, "30 s", "Steady hold", "Straight line, ribs down, glutes squeezed.", [
        O("Side plank", "bw", "Lateral core for cutting and contact."),
        O("Front plank with glute squeeze", "bw", "Counters pelvic tilt; simple."),
        O("Dead bug", "bw", "Anti-extension core control, but slower to do."),
      ], "s"),
      SL("f4", "Landing / agility", 2, 5, 5, 45, "45 s", "Crisp, not tiring", "Land softly, knee over toes, hold 2 s.", [
        O("Lateral bound and stick", "bw", "Trains change of direction and knee control."),
        O("Squat jump, soft landing", "bw", "Power plus landing mechanics."),
        O("Single-leg balance with ball pass", "bw", "Ankle stability at very low fatigue."),
      ]),
    ],
    cool: [
      ["Easy walk", "3–5 min"],
      ["Standing quad stretch", "30 s per side"],
      ["Hamstring stretch", "45 s per side"],
      ["Adductor side-lunge stretch", "45 s per side"],
      ["Half-kneeling hip-flexor stretch", "45 s per side"],
      ["Calf wall stretch", "30 s per side"],
    ],
  },
};

export const REST_MOB = [
  "Walk 8–10k steps",
  "Half-kneeling hip-flexor stretch 45 s per side",
  "Glute bridge 2 × 15",
  "Dead bug 2 × 8 per side",
  "90/90 breathing, 5 slow breaths",
  "Lights out 30 min earlier than usual",
];

export const ALL_SLOTS: Record<string, Slot> = Object.fromEntries(
  Object.values(PLAN).flatMap((p) => p.slots.map((s) => [s.id, s])),
);

export const INJ_LABEL: Record<InjuryKey, string> = {
  apt: "pelvic tilt",
  shoulder: "shoulder",
  lowback: "lower back",
  knee: "knee",
  elbow: "elbow",
};

export const DAY_LABEL: Record<DayType, string> = {
  push: "Push",
  pull: "Pull",
  legs: "Legs",
  football: "Football",
  rest: "Rest",
};

export const DAY_TYPES: DayType[] = ["push", "pull", "legs", "football", "rest"];
export const isGymType = (t: DayType): t is GymType => t === "push" || t === "pull" || t === "legs";

/** Option a slot uses: explicit per-day choice, else the user's default, else #1. */
export function optionFor(slot: Slot, dayChoice: number | undefined, defaultChoice: number | undefined) {
  const i = dayChoice ?? defaultChoice ?? 0;
  const o = slot.opts[i] ?? slot.opts[0];
  return { i: slot.opts[i] ? i : 0, o };
}

/** Injury flags on an option that clash with the user's reported injuries. */
export const clashes = (o: ExerciseOption, inj: Partial<Record<InjuryKey, boolean>>) =>
  o.flags.filter((f) => inj[f]);
