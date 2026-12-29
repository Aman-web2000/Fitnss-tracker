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
  "Ramp-up sets on the first press: 50% ×10, 75% ×5": ["bench press warm up sets", "Take about half your working weight for 10 smooth reps.", "Rest a minute, then three quarters of it for 5 reps.", "Rest, then start your working sets."],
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
  "Lat stretch on bench or rack": ["bench lat stretch", "Hold a rack or rest your elbows on a bench.", "Sit your hips back and let your chest drop.", "Lean to one side to feel the lat."],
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
  "Incline dumbbell press (30°)": ["incline dumbbell press", "Set the bench to ~30° (usually the 1st–2nd notch) and start with dumbbells over your chest.", "Lower to the sides of the upper chest, elbows about 45° out.", "Press up without clanging the weights."],
  "Smith machine incline press": ["smith machine incline press", "Set a 30° bench; on angled Smith rails, orient it so the bar travels slightly up-and-back toward your eyes.", "Unhook, lower to the upper chest under control.", "Press up and re-hook after the set."],
  "Barbell bench press": ["barbell bench press form", "Eyes under the bar, grip about 1.5× shoulder width, forearms vertical at the bottom.", "Lower to the lower sternum / nipple line with elbows 45–70° from your body.", "Press up and slightly back. Use a spotter near failure."],
  "Seated dumbbell shoulder press": ["seated dumbbell shoulder press", "Sit against a 75–85° bench with dumbbells at shoulder height, elbows ~30° forward in the scapular plane.", "Press up until arms are nearly straight.", "Lower to ear level."],
  "Smith machine seated press": ["smith machine shoulder press", "Set the bench at 75–85° so the bar passes just in front of your face, elbows ~30° forward.", "Lower to chin level, then press up."],
  "Standing barbell overhead press": ["standing barbell overhead press", "Bar on the front of your shoulders, glutes and abs tight.", "Press up, moving your head back then through.", "Lower under control."],
  "Pec deck": ["pec deck fly", "Set the seat so handles are at chest height.", "Bring your arms together, pause, open slowly."],
  "Cable fly (mid height)": ["mid cable fly", "Set pulleys at chest height and step forward.", "Sweep your hands together with soft elbows.", "Return slowly."],
  "Flat dumbbell fly": ["dumbbell fly", "Lie flat, dumbbells above your chest, elbows soft.", "Open wide until a comfortable stretch.", "Bring them back in an arc."],
  "Cable lateral raise": ["cable lateral raise", "Set the pulley low (or mid-thigh / wrist height so peak tension sits near the bottom without dragging on the legs) and hold it with the far hand.", "Raise out to shoulder height, lead with the elbow.", "Lower slowly."],
  "Dumbbell lateral raise": ["dumbbell lateral raise", "Stand with dumbbells at your sides.", "Raise to shoulder height without swinging.", "Lower slowly."],
  "Wide-grip cable upright row (to lower chest)": ["wide grip cable upright row", "Hold a low-pulley bar wider than shoulders.", "Pull elbows out and up to lower-chest height only."],
  "Cable rope pushdown": ["rope triceps pushdown", "High pulley, elbows at your sides.", "Straighten the arms and spread the rope.", "Allow a full controlled elbow bend at the top instead of stopping above 90°."],
  "Overhead cable triceps extension": ["overhead cable triceps extension", "Face away from the pulley, rope behind your head.", "Straighten your arms, upper arms still."],
  "Dumbbell skull crusher": ["dumbbell skull crusher", "Lie flat, dumbbells above your shoulders.", "Bend only the elbows to bring weights beside your head.", "Extend back up."],

  // ---- pull
  "Lat pulldown": ["lat pulldown form", "Thighs under the pad, grip just wider than shoulders.", "Pull the bar to your upper chest.", "Return to straight arms slowly."],
  "Pull-ups (band-assisted if needed)": ["band assisted pull up", "Loop a band over the bar and put a knee or foot in it.", "Pull until your chin clears the bar.", "Lower fully under control."],
  "Single-arm cable pulldown (kneeling)": ["single arm kneeling lat pulldown", "Kneel facing a high pulley.", "Drive one elbow down to your side.", "Let the arm stretch fully overhead."],
  "Chest-supported dumbbell row (incline bench)": ["chest supported dumbbell row", "Lie chest down on a 30–45° incline bench (30° + neutral/tucked elbows for lats, 45° + wider flared elbows for mid-back).", "Row the dumbbells toward your hips (neutral, low elbow) or mid-chest (wider elbow).", "Lower to a full stretch."],
  "Seated cable row": ["seated cable row", "Sit tall, knees slightly bent.", "Pull tucked to the belly button / waist for lats, or flared 45–60° to the lower ribs / sternum for mid-back (rhomboids, mid-traps).", "Reach forward without rocking the torso."],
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
  "Barbell back squat (high bar)": ["high bar back squat", "Bar on your upper traps, set the safety pins.", "Brace and sit down between your heels.", "Drive up with chest and hips rising together."],
  "Smith machine squat": ["smith machine squat", "Feet slightly in front of the bar.", "Squat to a depth you control, then stand and re-hook at the end."],
  "Goblet squat (dumbbell)": ["goblet squat", "Hold a dumbbell against your chest.", "Squat with elbows inside your knees, chest up."],
  "Romanian deadlift (barbell)": ["barbell romanian deadlift", "Stand holding the bar, knees soft.", "Push your hips back, bar sliding down your thighs.", "Stop at the hamstring stretch and drive hips forward."],
  "Dumbbell Romanian deadlift": ["dumbbell romanian deadlift", "Dumbbells in front of your thighs.", "Hips back with a flat back, then stand tall."],
  "Conventional deadlift": ["conventional deadlift form", "Bar over mid-foot, grip just outside your legs.", "Flatten your back and brace.", "Push the floor away, keeping the bar close."],
  "Leg press": ["leg press form", "Feet shoulder width on the platform.", "Lower until your hips would start to lift.", "Press without locking the knees hard."],
  "Bulgarian split squat (dumbbells)": ["bulgarian split squat", "Rest your back foot on a bench.", "Drop the back knee straight down.", "Drive up through the front foot."],
  "Leg extension": ["leg extension machine", "Line your knees up with the machine pivot.", "Straighten, squeeze, lower slowly."],
  "Seated leg curl": ["seated leg curl", "Lock the thigh pad, knees at the pivot; hinge slightly forward at the hips with a flat back to lengthen the hamstrings.", "Curl fully, return over 2–3 s."],
  "Nordic curl (feet anchored)": ["nordic hamstring curl", "Kneel on a pad with ankles anchored.", "Lean forward slowly, hips straight.", "Catch yourself with your hands and push back up."],
  "Swiss-ball or towel slider leg curl": ["swiss ball leg curl", "Lie on your back, heels on the ball or towels.", "Lift your hips and pull your heels in.", "Extend slowly."],
  "Standing calf raise (Smith or step)": ["standing calf raise", "Balls of your feet on a step, knees straight but not locked.", "Lower the heels fully for a deep stretch, pause 1–2 s, rise high onto the big toe."],
  "Leg press calf press": ["leg press calf raise", "Balls of your feet on the lower platform edge, safeties on.", "Press through the toes with soft knees."],
  "Single-leg dumbbell calf raise": ["single leg calf raise", "One foot on a step, dumbbell in the same-side hand.", "Lower fully, rise high. Switch legs."],

  // ---- football resilience
  "Nordic curl (partner holds ankles)": ["partner nordic hamstring curl", "Kneel on something soft while a partner holds your ankles.", "Lean forward slowly with hips straight.", "Catch yourself with your hands and push back up."],
  "Single-leg RDL (bodyweight)": ["bodyweight single leg romanian deadlift", "Stand on one leg, knee soft.", "Hinge forward as the free leg goes back.", "Return to standing."],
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
export const VIDEO_RULES = "v4";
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
const ALIAS: [RegExp, string][] = [
  [/\bdbs?\b/g, "dumbbell"],
  [/\bbb\b/g, "barbell"],
  [/\bkbs?\b/g, "kettlebell"],
  [/\brdls?\b/g, "romanian deadlift"],
  [/\bohp\b/g, "overhead press"],
  [/\bbw\b/g, "bodyweight"],
  [/\bbody weight\b/g, "bodyweight"],
  [/\be z bar\b/g, "ez bar"],
  [/\btspine\b/g, "t spine"],
  [/\bscap\b/g, "scapular"],
  [/\bscapula\b/g, "scapular"],
  [/\bpush\s*ups?\b/g, "push up"],
  [/\bpull\s*ups?\b/g, "pull up"],
  [/\bsit\s*ups?\b/g, "sit up"],
  [/\bchin\s*ups?\b/g, "chin up"],
  [/\bpull\s*downs?\b/g, "pulldown"],
  [/\bpush\s*downs?\b/g, "pushdown"],
  [/\bface\s*pulls?\b/g, "face pull"],
  [/\bpull\s*aparts?\b/g, "pull apart"],
  [/\bpull\s*throughs?\b/g, "pull through"],
  [/\bpulls\b/g, "pull"],
  [/\bwarm\s*ups?\b/g, "warm up"],
  [/\bcool\s*downs?\b/g, "cool down"],
  [/\bramp\s*ups?\b/g, "ramp up"],
  [/\bbuild\s*ups?\b/g, "build up"],
  [/\bdead\s*bugs?\b/g, "dead bug"],
  [/\bgood\s*mornings?\b/g, "good morning"],
  [/\bskull\s*crushers?\b/g, "skull crusher"],
  [/\bchild\s*s\s*pose\b/g, "child pose"],
  [/\bchilds\s*pose\b/g, "child pose"],
  [/\b(?:one|1)\s+leg(?:ged)?\b/g, "single leg"],
  [/\b(?:one|1)\s+arm(?:ed)?\b/g, "single arm"],
  [/\bsingle\s+legged\b/g, "single leg"],
  [/\bsingle\s+armed\b/g, "single arm"],
  [/\bflys\b|\bflyes\b|\bflies\b/g, "fly"],
  [/\bcalves\b/g, "calf"],
  [/\bfour\b/g, "4"],
  [/\bbiceps\b/g, "bicep"],
  [/\btriceps\b/g, "tricep"],
  [/\bhamstrings\b/g, "hamstring"],
  [/\bquads\b/g, "quad"],
  [/\bglutes\b/g, "glute"],
  [/\blats\b/g, "lat"],
  [/\bdelts\b/g, "delt"],
  [/\badductors\b/g, "adductor"],
  [/\bhips\b/g, "hip"],
  [/\bhip flexors\b/g, "hip flexor"],
  [/\blegs\b/g, "leg"],
  [/\barms\b/g, "arm"],
  [/\bknees\b/g, "knee"],
  [/\bcircles\b/g, "circle"],
  [/\bswings\b/g, "swing"],
  [/\blunges\b/g, "lunge"],
  [/\bsquats\b/g, "squat"],
  [/\bpresses\b/g, "press"],
  [/\brows\b/g, "row"],
  [/\bcurls\b/g, "curl"],
  [/\braises\b/g, "raise"],
  [/\bplanks\b/g, "plank"],
  [/\bshuffles\b/g, "shuffle"],
  [/\bkicks\b/g, "kick"],
  [/\bbounds\b/g, "bound"],
  [/\bjumps\b/g, "jump"],
  [/\btwists\b/g, "twist"],
  [/\bstretches\b/g, "stretch"],
  [/\bdeadlifts\b/g, "deadlift"],
  [/\bthrusts\b/g, "thrust"],
  [/\bbridges\b/g, "bridge"],
  [/\bextensions\b/g, "extension"],
  [/\brotations\b/g, "rotation"],
  [/\bbreathing\b|\bbreaths\b/g, "breath"],
  [/\bruns\b/g, "run"],
  [/\bjogs\b/g, "jog"],
  [/\bwalks\b/g, "walk"],
  [/\bsets\b/g, "set"],
  [/\bbutt kickers\b/g, "butt kick"],
  [/\bglute bridges\b/g, "glute bridge"],
  [/\bopen the gates\b/g, "open the gate"],
  [/\bclose the gates\b/g, "close the gate"],
];

const normalize = (s: string) => {
  let t = ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
  for (const [re, to] of ALIAS) t = t.replace(re, to);
  return t.replace(/\s+/g, " ");
};

const hasTerm = (normalized: string, term: string) => new RegExp(`\\b${term}\\b`).test(normalized);

interface MatchRule {
  /** Every group must match (a group is an array of OR-synonyms). */
  all?: string[][];
  /** For compound drills (e.g. "X and Y"): at least one alternative set of required groups must match. */
  any?: string[][][];
  /** None of these normalized terms or phrases may appear in the title. */
  ban?: string[];
  /** Optional bonus terms that raise ranking when present. */
  prefer?: string[];
}

const MATCH_RULES: Record<string, MatchRule> = {
  // ---- warm-ups
  "incline walk warm up": {
    all: [["incline"], ["walk", "treadmill"]],
    ban: ["run", "running", "sprint", "jog", "jogging", "press", "curl", "fly", "row", "bench", "dumbbell", "barbell"],
    prefer: ["warm up", "walk", "treadmill"],
  },
  "arm circles warm up": {
    all: [["arm circle"]],
    ban: ["leg", "hip", "ankle", "wrist", "neck", "shoulder press", "dumbbell", "barbell", "cable"],
    prefer: ["warm up"],
  },
  "band pull apart": {
    all: [["pull apart"]],
    ban: ["pulldown", "pull up", "face pull", "pull through", "barbell", "dumbbell", "smith"],
    prefer: ["band", "cable"],
  },
  "scapular push up": {
    all: [["scapular"], ["push up"]],
    ban: ["pull up", "pulldown", "dip", "shrug", "row", "pushdown"],
  },
  "dead bug exercise": {
    all: [["dead bug"]],
    ban: ["deadlift", "dead hang"],
  },
  "bench press warm up sets": {
    all: [["warm up", "ramp up", "feeder"], ["bench press"]],
    ban: ["incline", "decline", "close grip", "narrow grip", "dumbbell", "smith", "machine", "cable"],
    prefer: ["warm up", "ramp up", "set", "barbell"],
  },
  "rowing machine technique beginner": {
    all: [["row", "rowing", "rower"], ["machine", "rower", "erg", "concept2", "concept 2", "indoor"]],
    ban: ["barbell", "dumbbell", "cable row", "seated row", "chest supported", "bent over", "upright row", "t bar", "pendlay", "lat pulldown"],
    prefer: ["rowing machine", "technique", "beginner", "form"],
  },
  "cat cow stretch": {
    all: [["cat"], ["cow"]],
  },
  "quadruped thoracic rotation": {
    all: [["thoracic", "t spine"], ["rotation", "rotate", "mobility"]],
    ban: ["seated", "standing", "side lying", "open book", "foam roller", "cable", "band"],
    prefer: ["quadruped", "all fours", "hands and knees", "rotation"],
  },
  "scapular pull up": {
    all: [["scapular"], ["pull up"]],
    ban: ["push up", "pulldown", "shrug", "row"],
  },
  "glute bridge": {
    all: [["glute bridge"]],
    ban: ["hip thrust", "single leg", "frog", "march", "marching", "walk", "walking", "barbell", "smith", "kas"],
  },
  "lat pulldown warm up sets": {
    all: [["warm up", "ramp up", "feeder"], ["lat pulldown", "pulldown"]],
    ban: ["single arm", "straight arm", "bench press", "squat"],
    prefer: ["warm up", "ramp up", "set"],
  },
  "exercise bike warm up": {
    all: [["bike", "cycling", "stationary"], ["warm up", "easy", "beginner", "setup", "seat", "light"]],
    ban: ["hiit", "sprint", "tabata", "bicycle crunch", "dead bug"],
    prefer: ["exercise bike", "stationary", "warm up"],
  },
  "leg swings warm up": {
    all: [["leg swing"]],
    ban: ["kettlebell", "arm", "hip thrust", "dumbbell"],
    prefer: ["warm up", "front", "side"],
  },
  "bodyweight squat form": {
    all: [["squat"]],
    ban: ["barbell", "dumbbell", "kettlebell", "goblet", "bulgarian", "split squat", "hack squat", "front squat", "smith", "sumo squat", "pistol squat", "overhead squat", "jump squat", "squat jump", "box squat", "zercher", "sissy", "belt squat", "pendulum", "leg press", "wall sit", "pause squat", "tempo squat", "warm up", "ramp up", "high bar", "low bar", "back squat"],
    prefer: ["bodyweight", "air squat", "form"],
  },
  "half kneeling hip flexor stretch": {
    all: [["half kneeling", "kneeling"], ["hip flexor"], ["stretch"]],
    ban: ["couch", "pigeon", "standing", "lying", "seated", "90 90", "bridge"],
    prefer: ["half kneeling"],
  },
  "squat warm up sets": {
    all: [["warm up", "ramp up", "feeder"], ["squat"]],
    ban: ["bulgarian", "split squat", "goblet", "hack squat", "pistol", "jump", "bodyweight"],
    prefer: ["warm up", "ramp up", "set", "barbell"],
  },
  "easy jog football warm up": {
    all: [["jog", "jogging", "run", "running"], ["easy", "light", "warm up", "football", "soccer", "pitch"]],
    ban: ["sprint", "hiit", "interval", "race", "marathon", "tempo", "drills"],
    prefer: ["easy", "jog", "warm up", "football", "soccer"],
  },
  "open the gate close the gate warm up": {
    any: [[["open the gate"]], [["close the gate"]], [["hip in", "hip out"], ["warm up", "drill", "mobility"]]],
    ban: ["gatekeeper", "tailgate"],
    prefer: ["open the gate", "close the gate", "warm up"],
  },
  "side shuffle and carioca drill": {
    any: [[["side shuffle", "lateral shuffle"]], [["carioca", "karaoke"]]],
    ban: ["dance", "shuffle dance", "cutting shapes", "footwork dance"],
    prefer: ["drill", "warm up", "football", "soccer"],
  },
  "high knees and butt kicks drill": {
    any: [[["high knee"]], [["butt kick"]]],
    ban: ["tuck", "hang", "hanging", "cable", "dumbbell", "machine"],
    prefer: ["drill", "warm up"],
  },
  "walking lunge with twist": {
    all: [["lunge"], ["twist", "rotation", "rotate"]],
    ban: ["dumbbell", "barbell", "kettlebell", "reverse lunge", "bulgarian", "side lunge", "jumping"],
    prefer: ["walking"],
  },
  "progressive sprint build up drill": {
    all: [["sprint", "run", "running"], ["build up", "progressive", "acceleration"]],
    ban: ["jog", "jogging", "walk", "walking", "bench", "muscle", "weight"],
    prefer: ["progressive", "build up", "drill"],
  },

  // ---- cool-downs & rest day
  "doorway chest stretch": {
    all: [["door", "doorway"], ["chest", "pec"], ["stretch"]],
    ban: ["pec deck", "band", "floor", "foam", "dumbbell", "cable"],
  },
  "cross body shoulder stretch": {
    all: [["cross body"], ["shoulder"], ["stretch"]],
    ban: ["hammer curl", "cable", "dumbbell", "band", "press", "raise"],
  },
  "overhead triceps stretch": {
    all: [["overhead"], ["tricep"], ["stretch"]],
    ban: ["extension", "pushdown", "cable", "dumbbell", "barbell", "skull crusher", "kickback"],
  },
  "child's pose": {
    all: [["child pose"]],
  },
  "bench lat stretch": {
    all: [["lat"], ["stretch"], ["bench", "box", "rack", "chair", "bar"]],
    ban: ["doorway", "door", "standing", "floor", "band", "cable", "pulldown", "row"],
    prefer: ["bench"],
  },
  "biceps wall stretch": {
    all: [["bicep"], ["wall"], ["stretch"]],
    ban: ["curl", "dumbbell", "barbell", "cable", "band"],
  },
  "thread the needle stretch": {
    all: [["thread the needle"]],
    ban: ["sewing", "machine"],
  },
  "couch stretch": {
    all: [["couch"], ["stretch"]],
  },
  "lying hamstring stretch with strap": {
    all: [["lying", "supine", "floor", "on your back"], ["hamstring"], ["stretch"]],
    ban: ["standing", "seated", "nordic", "romanian deadlift", "deadlift", "curl", "good morning"],
    prefer: ["strap", "band", "belt", "towel"],
  },
  "figure 4 stretch": {
    all: [["figure 4"], ["stretch", "glute", "piriformis"]],
    ban: ["lower back workout", "ab workout"],
  },
  "calf stretch against wall": {
    all: [["calf"], ["stretch"], ["wall"]],
    ban: ["raise", "seated", "machine", "leg press", "dumbbell"],
  },
  "90 90 breathing": {
    all: [["90 90"], ["breath"]],
    ban: ["switch", "switches", "stretch", "hip mobility"],
  },
  "cool down walk after football": {
    all: [["cool down"], ["walk", "walking"]],
    ban: ["run", "running", "sprint", "jog"],
    prefer: ["football", "soccer"],
  },
  "standing quad stretch": {
    all: [["standing"], ["quad"], ["stretch"]],
    ban: ["couch", "lying", "kneeling", "seated", "extension", "squat"],
  },
  "standing hamstring stretch": {
    all: [["standing"], ["hamstring"], ["stretch"]],
    ban: ["lying", "seated", "nordic", "romanian deadlift", "deadlift", "curl"],
  },
  "adductor side lunge stretch": {
    all: [["side lunge", "adductor", "groin"], ["stretch"]],
    ban: ["copenhagen", "machine", "ball squeeze", "side lying", "raise", "dumbbell", "barbell"],
    prefer: ["adductor", "side lunge"],
  },
  "walking posture": {
    all: [["walk", "walking"], ["posture"]],
    ban: ["run", "running", "sprint", "incline", "treadmill", "model", "supermodel", "runway", "heel", "heels", "catwalk"],
  },
  "sleep hygiene athletes": {
    all: [["sleep"], ["hygiene", "routine", "tips", "recovery", "athlete", "athletes"]],
    ban: ["music", "rain", "asmr", "meditation", "story", "hypnosis", "baby", "toddler"],
  },

  // ---- push
  "incline dumbbell press": {
    all: [["incline"], ["dumbbell"], ["press"]],
    ban: ["barbell", "smith", "machine", "cable", "fly", "curl", "row", "decline", "flat", "shoulder press", "overhead press", "standing"],
    prefer: ["bench press", "chest", "30"],
  },
  "smith machine incline press": {
    all: [["smith"], ["incline"], ["press"]],
    ban: ["dumbbell", "barbell", "cable", "fly", "decline", "flat", "shoulder press", "overhead press"],
    prefer: ["machine", "bench press", "chest"],
  },
  "barbell bench press form": {
    all: [["bench press"]],
    ban: ["incline", "decline", "close grip", "narrow grip", "wide grip", "pause", "spoto", "board", "floor", "dumbbell", "smith", "machine", "cable", "fly", "overhead press", "shoulder press", "warm up", "ramp up", "reverse grip", "guillotine", "jm press"],
    prefer: ["barbell", "flat"],
  },
  "seated dumbbell shoulder press": {
    all: [["seated", "sitting"], ["dumbbell"], ["shoulder press", "overhead press"]],
    ban: ["standing", "barbell", "smith", "machine", "cable", "arnold", "behind", "lateral raise", "front raise", "incline"],
    prefer: ["shoulder press"],
  },
  "smith machine shoulder press": {
    all: [["smith"], ["shoulder press", "overhead press"]],
    ban: ["dumbbell", "barbell", "cable", "lateral raise", "incline", "bench press", "behind"],
    prefer: ["seated", "shoulder press", "machine"],
  },
  "standing barbell overhead press": {
    all: [["overhead press", "shoulder press", "military press"]],
    ban: ["seated", "sitting", "dumbbell", "smith", "machine", "cable", "bench press", "incline", "decline", "landmine", "push press", "arnold", "behind"],
    prefer: ["standing", "barbell"],
  },
  "pec deck fly": {
    any: [[["pec deck"]], [["machine", "fly"], ["chest", "pec"]], [["pec fly"], ["machine"]]],
    ban: ["reverse", "rear delt", "dumbbell", "cable", "incline", "decline", "bench press"],
    prefer: ["pec deck", "fly"],
  },
  "mid cable fly": {
    all: [["cable"], ["fly"]],
    ban: ["high to low", "low to high", "incline", "decline", "reverse", "rear delt", "pec deck", "dumbbell", "press"],
    prefer: ["mid", "middle", "chest"],
  },
  "dumbbell fly": {
    all: [["dumbbell"], ["fly"]],
    ban: ["incline", "decline", "reverse", "rear delt", "cable", "pec deck", "machine", "press", "pullover", "lateral"],
    prefer: ["flat", "chest", "bench"],
  },
  "cable lateral raise": {
    all: [["cable"], ["lateral raise"]],
    ban: ["dumbbell", "machine", "band", "rear delt", "bent over", "front raise", "upright row", "seated"],
    prefer: ["single arm", "side"],
  },
  "dumbbell lateral raise": {
    all: [["dumbbell"], ["lateral raise"]],
    ban: ["cable", "machine", "band", "rear delt", "bent over", "front raise", "upright row"],
    prefer: ["side"],
  },
  "wide grip cable upright row": {
    all: [["wide grip", "wide"], ["upright row"]],
    ban: ["close grip", "narrow grip", "barbell", "dumbbell", "smith", "band", "face pull", "lateral raise"],
    prefer: ["cable", "wide grip"],
  },
  "rope triceps pushdown": {
    all: [["rope"], ["pushdown"]],
    ban: ["overhead", "extension", "straight bar", "v bar", "reverse", "single arm", "pulldown", "pullover", "kickback", "skull crusher"],
    prefer: ["tricep", "cable"],
  },
  "overhead cable triceps extension": {
    all: [["overhead"], ["cable"], ["tricep"], ["extension"]],
    ban: ["pushdown", "dumbbell", "barbell", "ez bar", "skull crusher", "kickback", "single arm"],
    prefer: ["rope"],
  },
  "dumbbell skull crusher": {
    all: [["dumbbell"], ["skull crusher"]],
    ban: ["barbell", "ez bar", "cable", "band", "machine", "french press", "pushdown"],
    prefer: ["tricep"],
  },

  // ---- pull
  "lat pulldown form": {
    all: [["lat pulldown"]],
    ban: ["single arm", "unilateral", "kneeling", "straight arm", "reverse", "underhand", "close grip", "neutral grip", "behind", "warm up", "ramp up", "pullover", "band", "banded", "pull up"],
  },
  "band assisted pull up": {
    all: [["band", "banded", "assisted"], ["pull up"]],
    ban: ["pulldown", "chin up", "dip", "machine", "scapular", "muscle up", "weighted"],
    prefer: ["band", "assisted"],
  },
  "single arm kneeling lat pulldown": {
    all: [["single arm", "unilateral"], ["kneeling"], ["pulldown"]],
    ban: ["row", "straight arm", "two arm", "pull up", "band"],
    prefer: ["lat"],
  },
  "chest supported dumbbell row": {
    all: [["chest supported"], ["dumbbell"], ["row"]],
    ban: ["machine", "t bar", "barbell", "cable", "smith", "press", "fly", "shrug"],
    prefer: ["incline", "bench"],
  },
  "seated cable row": {
    all: [["seated"], ["cable"], ["row"]],
    ban: ["machine", "single arm", "chest supported", "t bar", "bent over", "barbell", "dumbbell", "upright row", "rowing machine"],
  },
  "barbell bent over row": {
    all: [["barbell"], ["bent over"], ["row"]],
    ban: ["dumbbell", "t bar", "cable", "machine", "smith", "pendlay", "yates", "underhand", "upright row", "single arm", "reverse fly"],
  },
  "reverse pec deck": {
    any: [[["reverse"], ["pec deck"]], [["rear delt"], ["machine"], ["fly"]]],
    ban: ["chest fly", "dumbbell", "cable", "bent over", "incline", "decline"],
    prefer: ["reverse pec deck", "rear delt"],
  },
  "cable face pull": {
    all: [["face pull"]],
    ban: ["dumbbell", "band", "banded", "pulldown", "pull up", "row", "barbell"],
    prefer: ["cable", "rope"],
  },
  "bent over reverse fly": {
    all: [["bent over"], ["reverse fly", "rear delt fly", "rear delt raise"]],
    ban: ["pec deck", "machine", "cable", "row", "chest fly", "barbell"],
    prefer: ["dumbbell"],
  },
  "supinating dumbbell curl": {
    all: [["dumbbell"], ["curl"]],
    ban: ["hammer", "incline", "preacher", "concentration", "spider", "barbell", "cable", "ez bar", "reverse", "leg curl", "wrist curl", "nordic"],
    prefer: ["supinating", "supinated", "supinate", "supination", "twist", "rotate", "bicep"],
  },
  "cable curl": {
    all: [["cable"], ["curl"]],
    ban: ["hammer", "reverse", "rope", "preacher", "overhead", "bayesian", "barbell", "dumbbell", "ez bar", "leg curl", "wrist curl", "nordic", "concentration", "incline", "spider"],
    prefer: ["bicep", "straight bar", "ez bar"],
  },
  "incline dumbbell curl": {
    all: [["incline"], ["dumbbell"], ["curl"]],
    ban: ["barbell", "cable", "preacher", "hammer", "reverse", "spider", "leg curl"],
    prefer: ["bicep"],
  },
  "hammer curl": {
    all: [["hammer curl"]],
    ban: ["rope", "cable", "cross body", "pinwheel", "incline", "preacher", "reverse", "barbell", "ez bar"],
    prefer: ["dumbbell"],
  },
  "rope hammer curl": {
    all: [["rope"], ["hammer curl"]],
    ban: ["dumbbell", "barbell", "ez bar", "pushdown", "cross body"],
    prefer: ["cable"],
  },
  "ez bar reverse curl": {
    all: [["ez"], ["reverse"], ["curl"]],
    ban: ["dumbbell", "cable", "hammer", "wrist curl", "leg curl", "preacher"],
  },

  // ---- legs
  "high bar back squat": {
    all: [["back squat", "high bar"]],
    ban: ["low bar", "front squat", "smith", "goblet", "hack squat", "split squat", "bulgarian", "sumo squat", "overhead squat", "zercher", "box squat", "pause squat", "bodyweight", "air squat", "jump squat", "squat jump", "pistol squat", "dumbbell", "warm up", "ramp up", "belt squat", "pendulum", "sissy"],
    prefer: ["high bar", "barbell"],
  },
  "smith machine squat": {
    all: [["smith"], ["squat"]],
    ban: ["split squat", "bulgarian", "hack squat", "front squat", "goblet", "sumo squat", "sissy", "calf", "barbell", "dumbbell", "bodyweight", "good morning", "rdl", "romanian deadlift"],
    prefer: ["machine"],
  },
  "goblet squat": {
    all: [["goblet"], ["squat"]],
    ban: ["bulgarian", "split squat", "barbell", "smith", "hack squat", "front squat", "sumo", "overhead squat", "jump", "pulse"],
    prefer: ["dumbbell"],
  },
  "barbell romanian deadlift": {
    all: [["barbell"], ["romanian deadlift"]],
    ban: ["dumbbell", "kettlebell", "cable", "smith", "band", "single leg", "b stance", "kickstand", "conventional", "sumo", "stiff"],
  },
  "dumbbell romanian deadlift": {
    all: [["dumbbell"], ["romanian deadlift"]],
    ban: ["barbell", "kettlebell", "cable", "smith", "band", "single leg", "b stance", "kickstand", "conventional", "sumo"],
  },
  "conventional deadlift form": {
    all: [["deadlift"]],
    ban: ["romanian deadlift", "sumo", "trap bar", "hex bar", "stiff", "single leg", "b stance", "dumbbell", "smith", "cable", "kettlebell", "rack pull", "deficit", "pause", "warm up", "ramp up"],
    prefer: ["conventional", "barbell"],
  },
  "leg press form": {
    all: [["leg press"]],
    ban: ["calf", "single leg", "hack squat", "squat", "leg extension", "leg curl"],
  },
  "bulgarian split squat": {
    all: [["bulgarian"], ["split squat"]],
    ban: ["smith", "cable", "jump", "pulse"],
    prefer: ["dumbbell"],
  },
  "leg extension machine": {
    all: [["leg extension"]],
    ban: ["leg curl", "leg press", "squat", "back extension", "tricep", "cable", "band"],
    prefer: ["machine"],
  },
  "seated leg curl": {
    all: [["seated"], ["leg curl", "hamstring curl"]],
    ban: ["lying", "standing", "nordic", "swiss ball", "stability ball", "slider", "bicep", "dumbbell"],
    prefer: ["machine"],
  },
  "nordic hamstring curl": {
    all: [["nordic"], ["curl"]],
    ban: ["seated", "lying", "standing", "machine", "bicep", "swiss ball", "stability ball"],
    prefer: ["hamstring"],
  },
  "swiss ball leg curl": {
    all: [["swiss ball", "stability ball", "exercise ball", "physio ball", "towel slider", "slider"], ["leg curl", "hamstring curl"]],
    ban: ["nordic", "seated", "machine", "crunch", "plank", "rollout"],
    prefer: ["swiss ball", "stability ball"],
  },
  "standing calf raise": {
    all: [["standing"], ["calf raise"]],
    ban: ["seated", "single leg", "leg press", "donkey"],
    prefer: ["smith", "machine", "step"],
  },
  "leg press calf raise": {
    all: [["leg press"], ["calf"]],
    ban: ["seated", "standing", "single leg", "donkey"],
    prefer: ["raise", "press"],
  },
  "single leg calf raise": {
    all: [["single leg"], ["calf raise"]],
    ban: ["seated", "leg press", "donkey"],
    prefer: ["dumbbell", "standing"],
  },

  // ---- football resilience
  "partner nordic hamstring curl": {
    all: [["nordic"], ["curl"]],
    ban: ["band", "machine", "seated", "lying", "standing", "swiss ball", "stability ball", "bicep"],
    prefer: ["partner", "pair", "ankles"],
  },
  "bodyweight single leg romanian deadlift": {
    all: [["single leg"], ["romanian deadlift"]],
    ban: ["barbell", "dumbbell", "kettlebell", "cable", "smith", "b stance"],
    prefer: ["bodyweight", "balance"],
  },
  "bodyweight good morning": {
    all: [["good morning"]],
    ban: ["barbell", "smith", "band", "dumbbell", "cable", "seated", "breakfast", "routine", "yoga"],
    prefer: ["bodyweight"],
  },
  "short lever copenhagen plank": {
    all: [["copenhagen"], ["plank"]],
    ban: ["long lever", "straight leg"],
    prefer: ["short lever", "short", "knee"],
  },
  "side lying adductor raise": {
    all: [["side lying"], ["adductor", "inner thigh"], ["raise", "lift", "adduction"]],
    ban: ["copenhagen", "machine", "ball squeeze", "side lunge", "abductor", "abduction"],
    prefer: ["adductor", "raise"],
  },
  "adductor ball squeeze": {
    all: [["adductor", "groin"], ["ball", "squeeze", "isometric"]],
    ban: ["machine", "copenhagen", "side lunge", "side lying"],
    prefer: ["ball", "squeeze"],
  },
  "side plank": {
    all: [["side plank"]],
    ban: ["copenhagen", "front plank", "reverse plank", "dip", "rotation", "twist", "leg lift", "raise"],
  },
  "front plank": {
    all: [["plank"]],
    ban: ["side plank", "copenhagen", "reverse plank", "walking", "saw", "jack", "shoulder tap", "up down", "push up", "reach", "twist", "dip", "knee to elbow"],
    prefer: ["front", "forearm", "glute"],
  },
  "lateral bound and stick": {
    all: [["lateral bound", "side bound"]],
    ban: ["lunge", "raise", "shuffle", "band"],
    prefer: ["stick", "landing", "hold"],
  },
  "squat jump soft landing": {
    all: [["squat jump", "jump squat"]],
    ban: ["box jump", "split", "tuck", "bulgarian", "barbell", "dumbbell", "band"],
    prefer: ["soft", "landing", "quiet"],
  },
  "single leg balance ball pass": {
    all: [["single leg"], ["balance"], ["ball", "pass", "toss", "catch"]],
    ban: ["romanian deadlift", "squat", "calf", "deadlift"],
    prefer: ["ball", "pass", "football", "soccer"],
  },
};

/** Exposed for unit tests: every guide phrase must have an explicit strict rule. */
export const MATCH_RULE_KEYS: readonly string[] = Object.keys(MATCH_RULES);

/** Key words of a guide phrase that a matching video's title must relate to. */
export function topicWords(phrase: string): string[] {
  return [...new Set(normalize(phrase).trim().split(" ").filter((w) => w && !STOP.has(w)))];
}

function matchesGroups(t: string, groups: string[][]): boolean {
  return groups.every((group) => group.some((term) => hasTerm(t, term)));
}

/**
 * How well a title matches the exact exercise / warm-up (0 = reject, up to 1 = best match).
 * Every phrase uses strict required terms + banned sibling/equipment terms so unrelated clips never slip through.
 */
export function topicScore(title: string, phrase: string): number {
  const t = normalize(title);
  const rule = MATCH_RULES[phrase];
  if (!rule) {
    // Fallback for unknown phrases: require every key word as a whole word.
    const key = topicWords(phrase);
    return key.length && key.every((k) => hasTerm(t, k)) ? 1 : 0;
  }
  if (rule.ban?.some((b) => hasTerm(t, b))) return 0;
  if (rule.all && !matchesGroups(t, rule.all)) return 0;
  if (rule.any && !rule.any.some((set) => matchesGroups(t, set))) return 0;
  if (!rule.prefer?.length) return 1;
  const bonus = rule.prefer.filter((p) => hasTerm(t, p)).length / rule.prefer.length;
  return 0.6 + 0.4 * bonus;
}

export const onTopic = (title: string, phrase: string) => topicScore(title, phrase) > 0;

const isComparison = (title: string) => /\b(vs|versus|variations|tier list|ranking|ranked)\b/.test(normalize(title));

/**
 * Best Short for a phrase: on topic, embeddable, ≤ 3 min, ≥ 100k views, from a channel with ≥ 100k subscribers.
 * Among those: closest title match, direct tutorials before comparisons, then most likes, then most views, then newest.
 */
export function pickShort(videos: VideoStats[], phrase: string): string | null {
  const ok = videos
    .filter((v) => v.embeddable && v.seconds <= 180 && v.views >= MIN_VIEWS && v.subs >= MIN_SUBSCRIBERS && /^[\w-]{11}$/.test(v.id))
    .map((v) => ({ v, fit: topicScore(v.title, phrase), cmp: isComparison(v.title) ? 1 : 0 }))
    .filter((x) => x.fit > 0);
  ok.sort((a, b) => b.fit - a.fit || a.cmp - b.cmp || b.v.likes - a.v.likes || b.v.views - a.v.views || b.v.published.localeCompare(a.v.published));
  return ok[0]?.v.id ?? null;
}
