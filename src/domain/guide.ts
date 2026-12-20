import { FORM, type Form } from "./form";

/**
 * How-to guides, keyed by the exact item text or exercise name in plan.ts.
 * Kept apart from PLAN so the v1 parity suite and stored checklist indexes are unaffected.
 */

export interface Guide {
  /** Do this one even when short on time (coaching judgment). */
  must: boolean;
  /** Search words for a demonstration video. */
  video: string;
  steps: string[];
  /** Exercises only: muscles, setup, grip and mind-muscle cue. */
  form?: Form;
}

type Entry = [video: string, ...steps: string[]];

const ENTRIES: Record<string, Entry> = {
  // ---- warm-ups
  "5 min easy bike or incline walk": ["incline walk warm up", "Set a light resistance or a gentle incline.", "Keep a pace where you can talk in full sentences.", "Finish feeling warm, not tired."],
  "Arm circles ×10 each way": ["arm circles warm up", "Stand tall with arms straight out to the sides.", "Draw 10 circles forward, growing from small to large.", "Repeat 10 backward without shrugging."],
  "Band or light cable pull-aparts ×15": ["band pull apart", "Hold a light band at chest height, arms straight.", "Pull your hands apart until the band touches your chest.", "Squeeze the shoulder blades, then return slowly."],
  "Scapular push-ups ×10": ["scapular push up", "Start in a push-up position, elbows locked.", "Let your chest sink as the shoulder blades come together.", "Push the floor away to spread them apart."],
  "Dead bug ×8 per side, ribs down": ["dead bug exercise", "Lie on your back, arms up, knees bent over hips.", "Press your lower back into the floor.", "Lower the opposite arm and leg slowly, return, switch sides."],
  "Ramp-up sets on the first press: 50% ×10, 75% ×5": ["warm up ramp up sets bench press", "Take about half your working weight for 10 smooth reps.", "Rest a minute, then three quarters of it for 5 reps.", "Rest, then start your working sets."],
  "5 min rower or bike": ["rowing machine technique beginner", "Use light resistance.", "On the rower, push with the legs, then lean back, then pull.", "Keep the effort conversational."],
  "Cat-cow ×8": ["cat cow stretch", "Get on hands and knees.", "Breathe in, drop your belly and lift your chest.", "Breathe out, round your back and tuck your chin."],
  "Thoracic rotations ×8 per side": ["quadruped thoracic rotation", "On hands and knees, put one hand behind your head.", "Turn that elbow down toward the other arm.", "Open it up toward the ceiling, hips still."],
  "Scapular pull-ups or dead hangs 2 × 8": ["scapular pull up", "Hang from a bar with straight arms.", "Pull your shoulders down so your body rises a little.", "Relax slowly. For a dead hang, hold for 8 slow breaths."],
  "Glute bridge ×12 with 2 s squeeze": ["glute bridge", "Lie on your back, knees bent, feet flat.", "Drive through your heels to lift the hips.", "Squeeze the glutes 2 s, ribs down, then lower."],
  "Ramp-up on pulldown: 50% ×10, 75% ×5": ["lat pulldown warm up sets", "Take about half your working weight for 10 reps.", "Rest a minute, then three quarters of it for 5 reps.", "Rest, then start your working sets."],
  "5 min easy bike": ["exercise bike warm up", "Set the seat so your knee stays slightly bent at the bottom.", "Pedal lightly for 5 minutes."],
  "Leg swings front-back and side ×10 each": ["leg swings warm up", "Hold a wall or rack for balance.", "Swing one leg forward and back 10 times.", "Swing it side to side 10 times, then change legs."],
  "Glute bridge ×15 with 2 s squeeze": ["glute bridge", "Lie on your back, knees bent, feet flat.", "Drive through your heels to lift the hips.", "Squeeze the glutes 2 s, ribs down, then lower."],
  "Bodyweight squat ×10": ["bodyweight squat form", "Stand with feet about shoulder width, toes slightly out.", "Sit down between your heels, chest up.", "Stand up, knees tracking over toes."],
  "Half-kneeling hip-flexor stretch 30 s per side": ["half kneeling hip flexor stretch", "Kneel on one knee, other foot in front.", "Squeeze the back-leg glute and tuck your pelvis.", "Shift forward slightly and hold. No lower-back arch."],
  "Ramp-up on squat: bar ×10, 50% ×8, 75% ×4": ["squat warm up sets", "Do 10 reps with the empty bar.", "Then half your working weight for 8, three quarters for 4.", "Rest briefly between sets."],
  "Easy jog 5 min": ["easy jog football warm up", "Jog slowly around the pitch.", "Breathe comfortably and let the pace build only slightly."],
  "Hip in / hip out walking ×10 each": ["open the gate close the gate warm up", "Walk forward, lifting one knee to hip height.", "Hip out: rotate the knee from the middle out to the side.", "Hip in: bring it from the side across to the middle. 10 each."],
  "Side shuffles and carioca 2 × 15 m": ["side shuffle and carioca drill", "Shuffle sideways, hips low, feet never crossing.", "Carioca: move sideways, crossing the trailing leg in front, then behind.", "Do 15 m each way, twice."],
  "High knees and butt kicks 2 × 15 m": ["high knees and butt kicks drill", "High knees: run forward lifting knees to hip height.", "Butt kicks: run bringing heels up toward your glutes.", "Stay on the balls of your feet."],
  "Walking lunge with twist ×6 per side": ["walking lunge with twist", "Step into a long lunge.", "Turn your chest toward the front leg.", "Face forward again and step into the next lunge."],
  "Progressive runs 3 × 30 m at 60 → 80 → 90%": ["progressive sprint build up drill", "Run 30 m at about 60% effort and walk back.", "Repeat at 80%, then at 90%.", "Build speed smoothly and slow down gradually."],

  // ---- cool-downs
  "Doorway chest stretch": ["doorway chest stretch", "Put your forearm on the door frame, elbow at shoulder height.", "Step through until the chest stretches.", "Hold, breathing slowly."],
  "Cross-body shoulder stretch": ["cross body shoulder stretch", "Bring one straight arm across your chest.", "Hug it closer with the other arm, shoulder down."],
  "Overhead triceps stretch": ["overhead triceps stretch", "Reach one hand down your upper back, elbow up.", "Gently push the elbow with the other hand."],
  "Half-kneeling hip-flexor stretch, glute squeezed": ["half kneeling hip flexor stretch", "Kneel on one knee, other foot in front.", "Squeeze the back-leg glute and tuck your pelvis.", "Shift forward slightly and hold."],
  "Child’s pose": ["child's pose", "Kneel and sit back toward your heels.", "Reach your arms forward and rest your forehead.", "Breathe slowly."],
  "Lat stretch on bench or rack": ["lat stretch on bench", "Hold a rack or rest your elbows on a bench.", "Sit your hips back and let your chest drop.", "Lean to one side to feel the lat."],
  "Biceps wall stretch": ["biceps wall stretch", "Place your palm on a wall behind you, arm straight.", "Turn your body away until the front of the arm stretches."],
  "Thread the needle": ["thread the needle stretch", "On hands and knees, slide one arm under your body.", "Rest the shoulder and side of the head on the floor.", "Hold, then switch."],
  "Half-kneeling hip-flexor stretch": ["half kneeling hip flexor stretch", "Kneel on one knee, other foot in front.", "Tuck your pelvis and squeeze the back-leg glute.", "Shift forward slightly and hold."],
  "Couch stretch or half-kneeling quad and hip-flexor": ["couch stretch", "Kneel with the back shin up against a bench or wall.", "Step the other foot forward.", "Squeeze the glute and raise your chest only as far as comfortable."],
  "Lying hamstring stretch with a strap": ["lying hamstring stretch with strap", "Lie on your back with a strap around one foot.", "Raise the straight leg until the back of the thigh stretches."],
  "Figure-4 glute stretch": ["figure 4 stretch", "Lie on your back, cross one ankle over the other knee.", "Pull the bottom thigh toward your chest."],
  "Calf wall stretch": ["calf stretch against wall", "Hands on a wall, one leg stepped back.", "Keep the back heel down and knee straight.", "Lean in until the calf stretches."],
  "90/90 breathing, back flat, ribs down": ["90 90 breathing", "Lie on your back, calves on a bench, hips and knees at 90°.", "Flatten your lower back gently.", "Breathe in through the nose, out slowly and fully."],
  "Easy walk": ["cool down walk after football", "Walk slowly until your breathing settles."],
  "Standing quad stretch": ["standing quad stretch", "Hold your ankle behind you, knees together.", "Tuck your pelvis. Hold a wall if needed."],
  "Hamstring stretch": ["standing hamstring stretch", "Put one heel out in front, leg straight.", "Hinge at the hips with a flat back until you feel a stretch."],
  "Adductor side-lunge stretch": ["adductor side lunge stretch", "Take a wide stance.", "Bend one knee and sit to that side, other leg straight.", "Feel the inner thigh stretch."],

  // ---- rest day
  "Walk 8–10k steps": ["walking posture", "Spread walks through the day.", "Count steps with your phone or watch."],
  "Half-kneeling hip-flexor stretch 45 s per side": ["half kneeling hip flexor stretch", "Kneel on one knee, other foot in front.", "Squeeze the back-leg glute and tuck your pelvis.", "Shift forward slightly and hold."],
  "Glute bridge 2 × 15": ["glute bridge", "Lie on your back, knees bent, feet flat.", "Lift the hips through your heels, squeeze, lower."],
  "Dead bug 2 × 8 per side": ["dead bug exercise", "Lie on your back, arms up, knees over hips.", "Keep your lower back down.", "Lower the opposite arm and leg, return, switch."],
  "90/90 breathing, 5 slow breaths": ["90 90 breathing", "Lie with calves on a bench, hips and knees at 90°.", "Breathe in through the nose, out slowly and fully."],
  "Lights out 30 min earlier than usual": ["sleep hygiene athletes", "Set an alarm to start winding down.", "Put screens away and keep the room dark and cool."],

  // ---- push
  "Incline dumbbell press (30°)": ["incline dumbbell press", "Set the bench to 30° and start with dumbbells over your chest.", "Lower to the sides of the upper chest, elbows about 45° out.", "Press up without clanging the weights."],
  "Smith machine incline press": ["smith machine incline press", "Place a 30° bench so the bar meets your upper chest.", "Unhook, lower under control.", "Press up and re-hook after the set."],
  "Barbell bench press": ["barbell bench press form", "Eyes under the bar, grip slightly wider than shoulders.", "Lower to mid-chest.", "Press up and slightly back. Use a spotter."],
  "Seated dumbbell shoulder press": ["seated dumbbell shoulder press", "Sit against a high bench, dumbbells at shoulder height.", "Press up until arms are nearly straight.", "Lower to ear level."],
  "Smith machine seated press": ["smith machine shoulder press", "Set the bench so the bar passes just in front of your face.", "Lower to chin level, then press up."],
  "Standing barbell overhead press": ["standing overhead press form", "Bar on the front of your shoulders, glutes and abs tight.", "Press up, moving your head back then through.", "Lower under control."],
  "Pec deck": ["pec deck fly", "Set the seat so handles are at chest height.", "Bring your arms together, pause, open slowly."],
  "Cable fly (mid height)": ["mid cable fly", "Set pulleys at chest height and step forward.", "Sweep your hands together with soft elbows.", "Return slowly."],
  "Flat dumbbell fly": ["dumbbell fly", "Lie flat, dumbbells above your chest, elbows soft.", "Open wide until a comfortable stretch.", "Bring them back in an arc."],
  "Cable lateral raise": ["cable lateral raise", "Set the pulley low and hold it with the far hand.", "Raise out to shoulder height, lead with the elbow.", "Lower slowly."],
  "Dumbbell lateral raise": ["dumbbell lateral raise", "Stand with dumbbells at your sides.", "Raise to shoulder height without swinging.", "Lower slowly."],
  "Wide-grip cable upright row (to lower chest)": ["wide grip cable upright row", "Hold a low-pulley bar wider than shoulders.", "Pull elbows out and up to lower-chest height only."],
  "Cable rope pushdown": ["rope triceps pushdown", "High pulley, elbows at your sides.", "Straighten the arms and spread the rope.", "Return to just above 90°."],
  "Overhead cable triceps extension": ["overhead cable triceps extension", "Face away from the pulley, rope behind your head.", "Straighten your arms, upper arms still."],
  "Dumbbell skull crusher": ["dumbbell skull crusher", "Lie flat, dumbbells above your shoulders.", "Bend only the elbows to bring weights beside your head.", "Extend back up."],

  // ---- pull
  "Lat pulldown": ["lat pulldown form", "Thighs under the pad, grip just wider than shoulders.", "Pull the bar to your upper chest.", "Return to straight arms slowly."],
  "Pull-ups (band-assisted if needed)": ["band assisted pull up", "Loop a band over the bar and put a knee or foot in it.", "Pull until your chin clears the bar.", "Lower fully under control."],
  "Single-arm cable pulldown (kneeling)": ["single arm kneeling lat pulldown", "Kneel facing a high pulley.", "Drive one elbow down to your side.", "Let the arm stretch fully overhead."],
  "Chest-supported dumbbell row (incline bench)": ["chest supported dumbbell row", "Lie chest down on an incline bench.", "Row the dumbbells toward your hips.", "Lower to a full stretch."],
  "Seated cable row": ["seated cable row", "Sit tall, knees slightly bent.", "Pull the handle to your lower ribs.", "Reach forward without rocking the torso."],
  "Barbell bent-over row": ["barbell bent over row", "Hinge forward with a flat back and braced abs.", "Row the bar to your lower ribs.", "Lower under control."],
  "Reverse pec deck": ["reverse pec deck", "Face the pad, handles at shoulder height.", "Sweep your arms out and back.", "Return slowly."],
  "Cable face pull (rope)": ["cable face pull", "Set the rope at face height.", "Pull toward your forehead, hands apart, elbows high."],
  "Bent-over dumbbell reverse fly": ["bent over reverse fly", "Hinge forward, flat back.", "Raise the dumbbells out to the sides with soft elbows."],
  "Dumbbell curl (supinating)": ["supinating dumbbell curl", "Start with palms facing your sides.", "Curl and turn the palms up.", "Lower fully."],
  "Cable curl (straight or EZ bar)": ["cable curl", "Stand at a low pulley, elbows at your sides.", "Curl up, lower slowly."],
  "Incline dumbbell curl": ["incline dumbbell curl", "Sit back on a 45–60° bench, arms hanging.", "Curl without moving the elbows forward."],
  "Dumbbell hammer curl": ["hammer curl", "Palms facing each other.", "Curl up, elbows still, lower slowly."],
  "Cable rope hammer curl": ["rope hammer curl", "Hold the rope at a low pulley, palms facing.", "Curl up, lower slowly."],
  "EZ-bar reverse curl": ["ez bar reverse curl", "Hold the bar palms down.", "Curl with straight wrists, lower slowly."],

  // ---- legs
  "Barbell back squat (high bar)": ["high bar back squat form", "Bar on your upper traps, set the safety pins.", "Brace and sit down between your heels.", "Drive up with chest and hips rising together."],
  "Smith machine squat": ["smith machine squat", "Feet slightly in front of the bar.", "Squat to a depth you control, then stand and re-hook at the end."],
  "Goblet squat (dumbbell)": ["goblet squat", "Hold a dumbbell against your chest.", "Squat with elbows inside your knees, chest up."],
  "Romanian deadlift (barbell)": ["barbell romanian deadlift form", "Stand holding the bar, knees soft.", "Push your hips back, bar sliding down your thighs.", "Stop at the hamstring stretch and drive hips forward."],
  "Dumbbell Romanian deadlift": ["dumbbell romanian deadlift", "Dumbbells in front of your thighs.", "Hips back with a flat back, then stand tall."],
  "Conventional deadlift": ["conventional deadlift form", "Bar over mid-foot, grip just outside your legs.", "Flatten your back and brace.", "Push the floor away, keeping the bar close."],
  "Leg press": ["leg press form", "Feet shoulder width on the platform.", "Lower until your hips would start to lift.", "Press without locking the knees hard."],
  "Bulgarian split squat (dumbbells)": ["bulgarian split squat", "Rest your back foot on a bench.", "Drop the back knee straight down.", "Drive up through the front foot."],
  "Leg extension": ["leg extension machine", "Line your knees up with the machine pivot.", "Straighten, squeeze, lower slowly."],
  "Seated leg curl": ["seated leg curl", "Lock the thigh pad, knees at the pivot.", "Curl fully, return over 2 s."],
  "Nordic curl (feet anchored)": ["nordic hamstring curl", "Kneel on a pad with ankles anchored.", "Lean forward slowly, hips straight.", "Catch yourself with your hands and push back up."],
  "Swiss-ball or towel slider leg curl": ["swiss ball leg curl", "Lie on your back, heels on the ball or towels.", "Lift your hips and pull your heels in.", "Extend slowly."],
  "Barbell hip thrust": ["barbell hip thrust", "Upper back on a bench, padded bar over hips.", "Drive up until torso is level, chin tucked.", "Squeeze 1 s and lower."],
  "Smith machine hip thrust": ["smith machine hip thrust", "Place the bench so the bar sits over your hips.", "Thrust up, squeeze, lower."],
  "Cable pull-through": ["cable pull through", "Face away from a low pulley, rope between your legs.", "Hinge back, then drive the hips forward."],
  "Standing calf raise (Smith or step)": ["standing calf raise", "Balls of your feet on a step.", "Lower the heels fully, pause, rise high."],
  "Leg press calf press": ["leg press calf raise", "Balls of your feet on the lower platform edge, safeties on.", "Press through the toes with soft knees."],
  "Single-leg dumbbell calf raise": ["single leg calf raise", "One foot on a step, dumbbell in the same-side hand.", "Lower fully, rise high. Switch legs."],

  // ---- football resilience
  "Nordic curl (partner holds ankles)": ["nordic hamstring curl partner", "Kneel on something soft while a partner holds your ankles.", "Lean forward slowly with hips straight.", "Catch yourself with your hands and push back up."],
  "Single-leg RDL (bodyweight)": ["single leg romanian deadlift bodyweight", "Stand on one leg, knee soft.", "Hinge forward as the free leg goes back.", "Return to standing."],
  "Bodyweight good morning": ["bodyweight good morning", "Hands behind your head, knees soft.", "Push hips back with a flat back, then stand."],
  "Copenhagen plank (short lever, knee on bench)": ["short lever copenhagen plank", "Side plank with your top knee on a bench or held by a partner.", "Lift the hips into a straight line.", "Hold, then switch sides."],
  "Side-lying adductor raise": ["side lying adductor raise", "Lie on your side, top foot crossed over in front.", "Lift the straight bottom leg, lower slowly."],
  "Adductor squeeze (ball between knees)": ["adductor ball squeeze", "Lie on your back, knees bent, ball between them.", "Squeeze firmly and hold."],
  "Side plank": ["side plank", "Elbow under shoulder, feet stacked.", "Lift hips into a straight line and hold."],
  "Front plank with glute squeeze": ["front plank", "Forearms under shoulders.", "Squeeze glutes, ribs down, hold."],
  "Dead bug": ["dead bug exercise", "Lie on your back, arms up, knees over hips.", "Lower back down, move opposite arm and leg slowly."],
  "Lateral bound and stick": ["lateral bound and stick", "Stand on one leg.", "Jump sideways onto the other.", "Land softly and hold 2 s."],
  "Squat jump, soft landing": ["squat jump soft landing", "Dip into a quarter squat and jump.", "Land quietly, knees over toes."],
  "Single-leg balance with ball pass": ["single leg balance ball pass", "Stand on one leg, knee soft.", "Pass a ball with a partner or against a wall."],
};

/** Items to do even when short on time. Football: both options of the hamstring and groin slots. */
const MUST = new Set([
  "5 min easy bike or incline walk",
  "Band or light cable pull-aparts ×15",
  "Ramp-up sets on the first press: 50% ×10, 75% ×5",
  "5 min rower or bike",
  "Scapular pull-ups or dead hangs 2 × 8",
  "Ramp-up on pulldown: 50% ×10, 75% ×5",
  "5 min easy bike",
  "Glute bridge ×15 with 2 s squeeze",
  "Ramp-up on squat: bar ×10, 50% ×8, 75% ×4",
  "Easy jog 5 min",
  "Hip in / hip out walking ×10 each",
  "Side shuffles and carioca 2 × 15 m",
  "Progressive runs 3 × 30 m at 60 → 80 → 90%",
  "Half-kneeling hip-flexor stretch, glute squeezed",
  "Half-kneeling hip-flexor stretch",
  "Couch stretch or half-kneeling quad and hip-flexor",
  "Easy walk",
  "Nordic curl (partner holds ankles)",
  "Single-leg RDL (bodyweight)",
  "Bodyweight good morning",
  "Copenhagen plank (short lever, knee on bench)",
  "Side-lying adductor raise",
  "Adductor squeeze (ball between knees)",
]);

export const GUIDES: Record<string, Guide> = Object.fromEntries(
  Object.entries(ENTRIES).map(([name, [video, ...steps]]) => [name, { must: MUST.has(name), video, steps, form: FORM[name] }]),
);

export const MUST_NAMES: readonly string[] = [...MUST];

/** A YouTube search rather than a fixed video, so links never go dead. */
export const videoUrl = (g: Guide) => `https://www.youtube.com/results?search_query=${encodeURIComponent(g.video)}`;

/** Re-pick each video after this long, so new and more popular Shorts get a chance. */
export const VIDEO_MAX_AGE_DAYS = 182;

/** Bump when the picking rules change, so cached picks made under old rules are redone. */
export const VIDEO_RULES = "v3";
export const MIN_VIEWS = 100_000;
export const MIN_SUBSCRIBERS = 100_000;

export interface VideoStats {
  id: string;
  title: string;
  views: number;
  likes: number;
  /** Channel subscribers; 0 when the channel hides the count. */
  subs: number;
  seconds: number;
  embeddable: boolean;
  published: string;
}

/** "PT1M5S" → 65. Unknown formats count as too long. */
export function isoSeconds(d: string): number {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : Infinity;
}

/** What we send to YouTube: phrased like a tutorial request so it returns how-to clips. */
export const searchQuery = (phrase: string) => `how to do ${phrase} #shorts`;

const STOP = new Set("how to do the a an and or with for of on in at up your my after before best form exercise drill technique beginner athletes easy sets".split(" "));
/** Equipment words: nice to match, but a title that skips them can still be the right movement. */
const EQUIP = new Set("barbell dumbbell cable band machine smith bodyweight".split(" "));
const ALIAS: [RegExp, string][] = [
  [/\bdbs?\b/g, "dumbbell"],
  [/\bbb\b/g, "barbell"],
  [/\brdls?\b/g, "romanian deadlift"],
  [/\bohp\b/g, "overhead press"],
  [/\b(push|pull|sit|chin)ups?\b/g, "$1 up"],
];
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const stem = (w: string) => (w.length > 5 && w.endsWith("ing") ? w.slice(0, -3) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);

/** Key words of a guide phrase that a matching video's title must contain. */
export function topicWords(phrase: string): string[] {
  return [...new Set(words(phrase).split(" ").filter((w) => w && !STOP.has(w) && !EQUIP.has(w)).map(stem))];
}

/**
 * How well a title names the movement, 0–1. A phrase like "side shuffle and carioca" is two moves; matching either counts.
 * A move matches when the title has all its key words (if 1–2) or at least 60% of them; otherwise 0.
 */
export function topicScore(title: string, phrase: string): number {
  return match(title, phrase).fit;
}

/** fit = share of a move's key words in the title (0 if below the bar); hits = how many matched. */
function match(title: string, phrase: string): { fit: number; hits: number } {
  let t = ` ${words(title)} `;
  for (const [re, to] of ALIAS) t = t.replace(re, to);
  let best = { fit: 0, hits: 0 };
  for (const part of phrase.split(/\band\b/)) {
    const key = topicWords(part);
    const hits = key.filter((k) => new RegExp(`\\b${k}`).test(t)).length;
    const fit = key.length && hits >= (key.length <= 2 ? key.length : Math.ceil(key.length * 0.6)) ? hits / key.length : 0;
    if (fit > best.fit) best = { fit, hits };
  }
  return best;
}

export const onTopic = (title: string, phrase: string) => topicScore(title, phrase) > 0;

const equipIn = (s: string) => {
  let t = ` ${words(s)} `;
  for (const [re, to] of ALIAS) t = t.replace(re, to);
  return t.split(" ").filter((w) => EQUIP.has(w) && w !== "machine");
};

/** The phrase names equipment and the title names different equipment (e.g. Smith press vs dumbbell press). */
function wrongEquipment(title: string, phrase: string): boolean {
  const want = equipIn(phrase);
  return want.length > 0 && equipIn(title).some((e) => !want.includes(e));
}

/**
 * The title matches another guide more closely, e.g. "Reverse pec deck" for "pec deck fly".
 * Lazy so GUIDES is defined before first use.
 */
let phrases: string[] | undefined;
function fitsOtherBetter(title: string, phrase: string): boolean {
  phrases ??= [...new Set(Object.values(GUIDES).map((g) => g.video))];
  const mine = match(title, phrase);
  // More matched words AND a fuller match, so "Split squat" isn't lost to the one-word "squat" phrase.
  return phrases.some((p) => {
    const o = match(title, p);
    return o.hits > mine.hits && o.fit > mine.fit;
  });
}

/**
 * Best Short for a phrase: on topic, embeddable, ≤ 3 min, ≥ 100k views, from a channel with ≥ 100k subscribers.
 * Among those: closest title match, then most likes, then most views, then newest.
 */
export function pickShort(videos: VideoStats[], phrase: string): string | null {
  const ok = videos
    .filter((v) => v.embeddable && v.seconds <= 180 && v.views >= MIN_VIEWS && v.subs >= MIN_SUBSCRIBERS && /^[\w-]{11}$/.test(v.id))
    .map((v) => ({ v, fit: topicScore(v.title, phrase) }))
    .filter((x) => x.fit > 0 && !wrongEquipment(x.v.title, phrase) && !fitsOtherBetter(x.v.title, phrase));
  ok.sort((a, b) => b.fit - a.fit || b.v.likes - a.v.likes || b.v.views - a.v.views || b.v.published.localeCompare(a.v.published));
  return ok[0]?.v.id ?? null;
}
