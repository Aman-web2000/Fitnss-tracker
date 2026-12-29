/**
 * Form details for every exercise option in PLAN, keyed by exercise name.
 * muscles: what it trains (main first) · setup: posture, seat/bench angle · grip · feel: mind-muscle cue.
 */
export interface Form {
  muscles: string;
  setup: string;
  grip: string;
  feel: string;
  /** Bench or seat angle, shown as its own row when present. */
  bench?: string;
}

type Row = [muscles: string, setup: string, grip: string, feel: string, bench?: string];

const ROWS: Record<string, Row> = {
  // ---- push: main press
  "Incline dumbbell press (30°)": [
    "Upper chest · front delts · triceps",
    "Bench at 30° (confirm ~30°, usually the 1st–2nd notch). Feet flat, glutes on the seat, shoulder blades squeezed together and down, small arch in the upper back.",
    "Full grip, palms forward or turned in slightly. Wrists stacked over elbows; dumbbells in line with your upper chest.",
    "Think of driving your upper arms toward each other across your chest, not just pushing the weights up. Pause 1 s in the bottom stretch.",
    "30° (1st–2nd notch)",
  ],
  "Smith machine incline press": [
    "Upper chest · front delts · triceps",
    "Bench at 30°. On angled Smith rails, orient the bench so the bar travels slightly up-and-back toward your eyes.",
    "A little wider than shoulder width, so forearms are vertical at the bottom. Thumbs wrapped around the bar.",
    "Take 2–3 s to lower, touch the upper chest lightly, and imagine bending the bar into a U as you press.",
    "30°",
  ],
  "Barbell bench press": [
    "Mid and lower chest · front delts · triceps",
    "Flat bench (0°), eyes under the bar. Feet planted, shoulder blades back and down, slight arch, glutes stay on the bench.",
    "About 1.5× shoulder width, forearms vertical at the bottom. Bar low in the palm over the wrist, thumbs wrapped.",
    "Touch the lower sternum / nipple line with elbows about 45–70° from your body. Drive your feet into the floor and push yourself away from the bar.",
    "0° (flat)",
  ],
  // ---- push: shoulder press
  "Seated dumbbell shoulder press": [
    "Front and side delts · triceps",
    "Bench at 75–85° (one notch below upright). Back and head on the pad, feet wide, ribs down. Elbows ~30° forward in the scapular plane.",
    "Palms forward or turned in slightly, wrists over elbows.",
    "Lower until hands are at ear height, then press up and slightly in. Think “elbows to the ceiling”.",
    "75–85°",
  ],
  "Smith machine seated press": [
    "Front and side delts · triceps",
    "Bench at 75–85°, placed so the bar passes just in front of your face. Back and head on the pad. Elbows ~30° forward in the scapular plane.",
    "Just wider than shoulders, forearms vertical at the bottom.",
    "Lower to chin height with your head back on the pad; press while keeping your chest tall.",
    "75–85°",
  ],
  "Standing barbell overhead press": [
    "Front delts · triceps · upper chest · core",
    "Feet hip width. Squeeze glutes and abs hard (ribs down) so the lower back doesn’t arch.",
    "Just outside the shoulders, forearms vertical, bar on the heel of the palm, elbows slightly in front of the bar.",
    "Tip your head back, press straight up, then push your head “through the window” at the top. Keep glutes squeezed the whole rep.",
  ],
  // ---- push: chest isolation
  "Pec deck": [
    "Chest · front delts",
    "Seat height so the handles line up with mid-chest. Back flat on the pad, shoulder blades pinned back, chest up.",
    "Neutral grip on the vertical handles (or forearms on the pads). Elbows slightly bent and a bit below shoulder height.",
    "Think of squeezing your biceps together, not your hands. Hold the squeeze 1 s, then resist on the way back to a full stretch.",
  ],
  "Cable fly (mid height)": [
    "Chest · front delts",
    "Pulleys at chest height. Staggered stance one step in front of the cables, slight forward lean, chest up.",
    "D-handles, palms facing forward or in. Lock a soft bend in the elbows and keep it.",
    "“Hug a big tree”: bring hands together in front of your breastbone and squeeze. Feel the stretch across the chest on the way back.",
  ],
  "Flat dumbbell fly": [
    "Chest · front delts",
    "Flat bench, feet planted, shoulder blades pinned back.",
    "Palms facing each other, elbows slightly bent and fixed.",
    "Lower with a controlled stretch to chest level, or just below if your shoulders stay comfortable. Think of pulling your upper arms together, not lifting the weights.",
    "0° (flat)",
  ],
  // ---- push: side delts
  "Cable lateral raise": [
    "Side delts",
    "Pulley at the lowest point (or mid-thigh / wrist height so peak tension sits near the bottom without dragging against the legs). Stand side-on, cable crossing in front of your body, lean slightly away from the machine.",
    "D-handle or cable ball in the far hand, light grip.",
    "Lead with the elbow and push your hand out to the wall. Stop at shoulder height; keep the shoulder down, away from the ear.",
  ],
  "Dumbbell lateral raise": [
    "Side delts",
    "Stand tall, slight forward lean, dumbbells by your sides and a little in front.",
    "Neutral grip, light hold so the forearms don’t take over.",
    "Raise out to the sides, elbows slightly bent and leading. Stop at shoulder height; imagine the arms are long and pushing outward.",
  ],
  "Wide-grip cable upright row (to lower chest)": [
    "Side delts · upper traps",
    "Low pulley, stand tall close to the cable.",
    "Overhand on a straight bar, about 1.5–2× shoulder width.",
    "Pull elbows out and up, elbows above hands. Stop at lower-chest height to protect the shoulders (keep elbows below 90° of elevation).",
  ],
  // ---- push: triceps
  "Cable rope pushdown": [
    "Triceps (lateral and medial heads, some long head)",
    "High pulley. Stand close, slight forward lean, elbows pinned to your sides.",
    "Rope, thumbs up (neutral grip).",
    "Only the forearms move. Spread the rope apart at the bottom and squeeze the back of the arm for 1 s. Allow a full controlled elbow bend at the top instead of cutting off early.",
  ],
  "Overhead cable triceps extension": [
    "Triceps (long head, in a stretch; medial and lateral heads too)",
    "Pulley at about head height. Face away, staggered stance, lean forward, core tight.",
    "Rope, neutral grip, hands behind your head.",
    "Elbows point forward and stay narrow. Let the hands go deep behind your head for the stretch, then straighten fully.",
  ],
  "Dumbbell skull crusher": [
    "Triceps (all 3 heads; upper arms angled back 15–30° emphasizes the long head)",
    "Flat bench, feet planted. Upper arms angled slightly back toward your head.",
    "Neutral grip (palms facing).",
    "Bend only at the elbows; lower the dumbbells beside your head and feel the stretch, then straighten without moving the upper arms.",
  ],

  // ---- pull: vertical
  "Lat pulldown": [
    "Lats · biceps · rear delts",
    "Thigh pad snug. Sit tall with a slight lean back (10–15°), chest up.",
    "Overhand, about 1.25× shoulder width. Thumbless (false) grip so the biceps and forearms do less. If grip fails, use straps or a full wrap.",
    "Start by pulling the shoulders down, then drive elbows to your back pockets. Treat the hands as hooks; bar to the upper chest.",
  ],
  "Pull-ups (band-assisted if needed)": [
    "Lats · biceps · rear delts",
    "Dead hang, legs together, slight hollow body.",
    "Overhand, a little wider than shoulders, thumbs around the bar.",
    "Pull the shoulders down first, then elbows to your ribs; chest toward the bar. Lower all the way to a full hang.",
  ],
  "Single-arm cable pulldown (kneeling)": [
    "Lats",
    "Kneel facing a high pulley, slightly to one side, torso tall.",
    "D-handle, neutral grip.",
    "Drive the elbow down toward your hip in an arc. Let the arm stretch fully overhead each rep.",
  ],
  // ---- pull: row
  "Chest-supported dumbbell row (incline bench)": [
    "Mid back · lats · rear delts",
    "Bench at 30–45°. Chest on the pad, chin just over the top, feet braced on the floor. 30° + neutral/tucked elbows (0–30°) bias the lats; 45° + pronated/flared elbows (45–75°) bias mid-traps, rhomboids and rear delts.",
    "Palms in (neutral) for lats; palms back with elbows wide for upper back.",
    "Pull elbows back toward your hips (neutral, low elbow) for lats, or to mid-chest with wider elbows for upper back. Squeeze the shoulder blades 1 s. Let them spread forward at the bottom.",
    "30–45°",
  ],
  "Seated cable row": [
    "Mid back · lats",
    "Feet on the platform, knees soft, torso upright and still.",
    "V-handle, neutral close grip.",
    "Tucked elbows to belly button / waist = lats; flared 45–60° to lower ribs / sternum = mid-back (rhomboids, mid-traps). Squeeze the shoulder blades together. No rocking.",
  ],
  "Barbell bent-over row": [
    "Mid back · lats · rear delts · lower back / erectors (isometric)",
    "Hinge to about 45°, back flat, knees soft, abs braced.",
    "Overhand, just outside the knees.",
    "Row the bar to the lower ribs; think elbows back, not hands up. Lower under control.",
  ],
  // ---- pull: rear delts
  "Reverse pec deck": [
    "Rear delts · (mid traps and rhomboids if you let the shoulder blades retract)",
    "Face the machine, chest on the pad, seat so the handles are at shoulder height.",
    "Neutral or overhand, arms long with a slight elbow bend.",
    "Push your hands out to the walls. Keep the shoulder blades still to isolate the rear delts; let them retract to add mid-traps and rhomboids.",
  ],
  "Cable face pull (rope)": [
    "Rear delts · rotator cuff · mid traps",
    "Rope at face height, step back, stand tall.",
    "Overhand on the rope, thumbs toward you.",
    "Pull toward your forehead, hands apart, elbows high; finish like a double-biceps pose.",
  ],
  "Bent-over dumbbell reverse fly": [
    "Rear delts",
    "Hinge until your torso is close to parallel, back flat (or lie chest-down on an incline bench).",
    "Neutral grip, light weights.",
    "Raise out to the sides with soft elbows; think “arms wide”, not “squeeze shoulder blades”.",
  ],
  // ---- pull: biceps
  "Dumbbell curl (supinating)": [
    "Biceps",
    "Stand tall, elbows by your sides and slightly forward.",
    "Start neutral (palms in), rotate palms up as you curl.",
    "Lift the pinky side up at the top and squeeze. Take 2–3 s to lower to a full stretch.",
  ],
  "Cable curl (straight or EZ bar)": [
    "Biceps",
    "Low pulley, step back slightly, elbows at your sides.",
    "Underhand, shoulder width.",
    "Curl up, squeeze at the top, lower slowly without letting the elbows drift forward.",
  ],
  "Incline dumbbell curl": [
    "Biceps (long head, in a stretch)",
    "Bench at 45–60° (45° = bigger long-head stretch, 60° = easier on the front of the shoulder). Arms hanging straight down behind your torso.",
    "Underhand (palms forward).",
    "Keep the elbows back. Feel the stretch at the bottom, then curl without swinging.",
    "45–60°",
  ],
  // ---- pull: forearms
  "Dumbbell hammer curl": [
    "Brachioradialis · brachialis · biceps",
    "Stand tall, elbows by your sides.",
    "Neutral (palms facing each other), like holding a hammer.",
    "Curl straight up, elbows still; lower slowly. Feel the outer forearm and the side of the upper arm.",
  ],
  "Cable rope hammer curl": [
    "Brachialis · forearms · brachioradialis",
    "Low pulley with a rope, elbows at your sides.",
    "Neutral grip on the rope.",
    "Curl up, squeeze, lower slowly with constant tension.",
  ],
  "EZ-bar reverse curl": [
    "Brachioradialis · wrist extensors · brachialis",
    "Stand tall, elbows by your sides.",
    "Overhand on the angled part of the bar, wrists straight.",
    "Curl with straight wrists; lower slowly. Stop if the elbows complain.",
  ],

  // ---- legs: squat
  "Barbell back squat (high bar)": [
    "Quads · glutes · adductors",
    "Bar on the upper traps, not the neck. Feet shoulder width, toes out 15–30°. Safety pins just below your bottom position.",
    "Hands just outside the shoulders, squeeze the bar, elbows pointing down under it.",
    "Breathe into your belly and brace. Go below parallel for full depth (~120–140° knee flexion if the spine stays neutral) to grow glutes and adductors. Spread the floor with your feet, knees track over toes; drive up through the mid-foot.",
  ],
  "Smith machine squat": [
    "Quads · glutes · adductors",
    "Feet half a step in front of the bar, shoulder width, toes slightly out.",
    "Hands outside the shoulders.",
    "Sit down between your heels, then push the floor away. Keep the whole foot on the floor.",
  ],
  "Goblet squat (dumbbell)": [
    "Quads · glutes · core",
    "Feet slightly wider than shoulders, toes out.",
    "Hold one dumbbell upright against your chest, cupping the top end.",
    "Elbows go inside the knees at the bottom. Chest up, push knees out.",
  ],
  // ---- legs: hinge
  "Romanian deadlift (barbell)": [
    "Hamstrings · glutes · adductors · lower back",
    "Feet hip width, knees soft and locked at about 15° (do not squat). Bar against your thighs.",
    "Overhand, just outside the thighs (straps are fine).",
    "Push your hips back toward a wall behind you while the bar slides down your thighs. Stop when the hamstrings are tight, then squeeze your glutes to stand.",
  ],
  "Dumbbell Romanian deadlift": [
    "Hamstrings · glutes · adductors",
    "Feet hip width, knees soft and locked at about 15°. Dumbbells in front of your thighs.",
    "Neutral grip (palms facing you or each other).",
    "Hips back, flat back, dumbbells close to the legs. Feel the stretch in the hamstrings, then drive hips forward.",
  ],
  "Conventional deadlift": [
    "Glutes · hamstrings · adductors · back · quads · traps · forearms (grip)",
    "Feet hip width, bar over the middle of your foot, shins touching the bar.",
    "Double overhand (or mixed when heavy), just outside the legs.",
    "Chest up, lats tight (“bend the bar around your shins”), then push the floor away. Bar stays in contact with your legs.",
  ],
  // ---- legs: quads
  "Leg press": [
    "Quads · glutes · adductors",
    "Back and hips flat on the pad. Feet shoulder width, mid-platform (higher = more glutes, lower = more quads).",
    "Hold the side handles to keep your hips down.",
    "Lower past 90° to a full controlled depth just before the hips/pelvis curl off the pad. Push through the whole foot; don’t lock the knees hard.",
  ],
  "Bulgarian split squat (dumbbells)": [
    "Quads · glutes",
    "Back foot laces-down on a knee-height bench, front foot a long stride ahead.",
    "Dumbbells at your sides, neutral grip.",
    "Drop the back knee straight down. Upright torso = more quads; slight forward lean = more glutes.",
  ],
  "Leg extension": [
    "Quads (especially rectus femoris, in a lengthened position)",
    "Back pad set so your knee lines up with the machine pivot; ankle pad just above the ankle. Slight recline in the backrest lengthens rectus femoris.",
    "Hold the side handles and pull yourself down into the seat.",
    "Straighten fully and squeeze the quads 1 s at the top, then lower slowly.",
  ],
  // ---- legs: hamstrings
  "Seated leg curl": [
    "Hamstrings",
    "Knee lined up with the pivot, thigh pad tight just above the knees, ankle pad above the heels. Hinge slightly forward at the hips with a flat back (lengthens the biarticular hamstrings).",
    "Hold the side handles.",
    "Curl your heels under the seat, then take 2–3 s to return.",
  ],
  "Nordic curl (feet anchored)": [
    "Hamstrings",
    "Kneel on a pad with ankles anchored, body straight from knees to head.",
    "Hands ready in front of your chest to catch yourself.",
    "Resist the fall as long as you can with the hamstrings; keep hips straight, don’t bend at the waist.",
  ],
  "Swiss-ball or towel slider leg curl": [
    "Hamstrings · glutes",
    "Lie on your back, heels on the ball or sliders, arms on the floor.",
    "Palms down on the floor for balance.",
    "Keep hips lifted the whole set; pull heels toward your glutes, extend slowly.",
  ],
  // ---- legs: calves
  "Standing calf raise (Smith or step)": [
    "Gastrocnemius · soleus",
    "Balls of the feet on the edge of a step, knees straight but not locked.",
    "Hold the bar or a rail for balance.",
    "Deep bottom stretch, pause 1–2 s in the lengthened position, then rise as high as possible onto the big toe.",
  ],
  "Leg press calf press": [
    "Gastrocnemius · soleus",
    "Balls of the feet on the bottom edge of the platform, safeties on, knees soft and straight (do not bend them).",
    "Hold the side handles.",
    "Stretch fully at the bottom, press through the toes, pause at the top.",
  ],
  "Single-leg dumbbell calf raise": [
    "Gastrocnemius · soleus",
    "One foot on a step, the other hooked behind.",
    "Dumbbell in the same-side hand, other hand on a wall.",
    "Deep stretch, pause 1–2 s, rise high. Switch legs.",
  ],

  // ---- football resilience
  "Nordic curl (partner holds ankles)": [
    "Hamstrings",
    "Kneel on something soft, partner holding your ankles. Body straight from knees to head.",
    "Hands ready in front of your chest.",
    "Lower as slowly as you can using the hamstrings; catch yourself and push back up.",
  ],
  "Single-leg RDL (bodyweight)": [
    "Hamstrings · glutes · balance",
    "Stand on one leg, knee soft, hips level.",
    "Arms reaching forward or hands on hips.",
    "Hinge forward as the free leg goes back in a straight line. Feel the standing hamstring stretch.",
  ],
  "Bodyweight good morning": [
    "Hamstrings · lower back",
    "Feet hip width, knees soft.",
    "Hands behind your head or crossed on the chest.",
    "Push hips back with a flat back until the hamstrings are tight, then stand.",
  ],
  "Copenhagen plank (short lever, knee on bench)": [
    "Adductors (inner thigh) · core",
    "Side plank on your elbow with the top knee on a bench, bottom leg free.",
    "Forearm flat on the floor, elbow under the shoulder.",
    "Press the top knee down into the bench to lift your hips; body in a straight line.",
  ],
  "Side-lying adductor raise": [
    "Adductors",
    "Lie on your side, top foot crossed over in front of the bottom knee.",
    "Head on your arm, top hand on the floor.",
    "Lift the straight bottom leg, squeeze the inner thigh, lower slowly.",
  ],
  "Adductor squeeze (ball between knees)": [
    "Adductors",
    "Lie on your back, knees bent, feet flat, ball between the knees.",
    "Arms by your sides.",
    "Squeeze the ball firmly and hold; feel the inner thighs.",
  ],
  "Side plank": [
    "Obliques · glute medius",
    "On your side, elbow under the shoulder, feet stacked.",
    "Forearm flat on the floor.",
    "Lift hips into a straight line; push the floor away and squeeze the top glute.",
  ],
  "Front plank with glute squeeze": [
    "Abs · glutes",
    "Forearms under the shoulders, feet hip width.",
    "Forearms flat or fists loosely together.",
    "Squeeze glutes, tuck the pelvis, ribs down; your lower back stays flat.",
  ],
  "Dead bug": [
    "Deep abs",
    "Lie on your back, arms up, knees over hips at 90°.",
    "Arms straight toward the ceiling.",
    "Press the lower back into the floor and keep it there as the opposite arm and leg lower.",
  ],
  "Lateral bound and stick": [
    "Glutes · ankles · knee control",
    "Stand on one leg, slight knee bend.",
    "Arms free for balance.",
    "Jump sideways, land softly on the other leg, knee over toes, hold 2 s.",
  ],
  "Squat jump, soft landing": [
    "Quads · glutes · power",
    "Feet shoulder width, quarter squat.",
    "Arms swing for momentum.",
    "Jump, then land quietly with knees over toes and hips back.",
  ],
  "Single-leg balance with ball pass": [
    "Ankle stability · balance",
    "Stand on one leg, knee soft.",
    "Hands ready to catch.",
    "Keep the standing foot gripping the ground while you pass and catch.",
  ],
};

export const FORM: Record<string, Form> = Object.fromEntries(
  Object.entries(ROWS).map(([n, [muscles, setup, grip, feel, bench]]) => [n, { muscles, setup, grip, feel, ...(bench ? { bench } : {}) }]),
);
