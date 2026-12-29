# Evidence-Based Audit: Exercises, Order & Form

Audit of [plan.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/plan.ts), [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts), [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts), [schedule.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/schedule.ts), and [HowTo.tsx](file:///Users/aman2000/Documents/code/Projects/Fitness/src/components/client/HowTo.tsx) against peer-reviewed resistance training, hypertrophy, fat-loss, and football injury-prevention research.

> [!IMPORTANT]
> **No source files were edited yet.** Changing [plan.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/plan.ts) affects [parity.test.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/tests/unit/parity.test.ts) (`plan data is identical`) and any stored exercise names/video cache keys. Review the findings below and confirm which option (A or B) to apply.

---

## Executive Summary: Highest-Impact Findings

1. **Wrong grip terminology (factual bug):** [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L112-L118) calls thumb-over-the-bar on `Lat pulldown` a **"hook grip"**. That is a **thumbless (false) grip**; a hook grip traps the thumb *under* the index and middle fingers.
2. **Triceps `#1` ranking contradicts MRI hypertrophy data:** `p5` ranks `Cable rope pushdown` #1 over `Overhead cable triceps extension` #2. Maeo et al. (2023) found overhead elbow extensions produced **+28.5% long head** (vs +19.6%), **+14.6% lateral+medial** (vs +10.5%), and **+19.9% whole triceps** (vs +13.9%)—even with 34–39% lighter loads.
3. **Rectus femoris is completely missed unless you swap `g3`:** `g3` ranks `Leg extension` #3 ("a good finisher, but no hip work"). Kubo et al. (2019) showed full and half squats did **not** significantly grow rectus femoris; Zabaleta-Korta et al. (2021) showed leg extensions grew **all three regions** (proximal, central, distal) of rectus femoris.
4. **Legs day is bloated (~65–75 min vs `45–60 min` target) & stacks heavy axial lifts:** 16 working sets including Squat → RDL → Leg press → Seated leg curl → Barbell hip thrust → Calves. Plotkin et al. (2023) showed back squats and hip thrusts produce **similar gluteus maximus growth**, while squats also build substantially more quads and adductors.
5. **Short rest intervals on isolations leave growth on the table:** `p4` side delts, `p5` triceps, `l3` rear delts, `l5` forearms, and `g6` calves prescribe `60 s`. Singer et al. (2024) found a small hypertrophy advantage for **>60 s**, plateauing past **~90 s**.
6. **Weekly volume imbalance (especially Legs at 1×/wk on ALL schedules):** 4-day and 5-day splits give Chest/Back 7.5–12 direct sets/week while Legs stay stuck at **5 quad, 6 hamstring, 3 calf** direct sets/week (and 0 rectus femoris sets by default).
7. **Fat-loss reality check:** There are no "fat-burning" exercises. Lopez et al. (2022) and Murphy & Koehler (2022) show **caloric deficit** drives fat loss while **hypertrophy-focused lifting** preserves lean mass (deficits above ~500 kcal/day prevent net lean mass gain).
8. **Bench-angle, muscle-target & internal contradictions:** Contradictions exist between `guide.ts` and `form.ts` on `Barbell bench press` touch point (`mid-chest` vs `lower chest`), `Seated cable row` pull target (`lower ribs` vs `belly button`), `Lat pulldown` grip name, missing bench angles in `guide.ts` steps, and incomplete muscle lists (`RDL`, `Leg press`, `Standing calf raise`, `Hammer curl`, `Reverse curl`, `Barbell row`).

---

## 1. Fat Loss, Volume, Intensity & Rest Fundamentals

| Programming lever | What the app does | What research shows | Verdict |
|---|---|---|---|
| **Fat-loss exercise choice** | Heavy/moderate hypertrophy lifts (`6–20` reps), no "circuit/burn" junk | **Lopez et al. (2022)** (*Obes Rev*): RT alone ≈ –1.6 kg fat / +0.8 kg lean; RT + caloric restriction ≈ –5.1 kg fat while preserving lean mass. **Murphy & Koehler (2022)** (*SJMSS*): strength is preserved in a deficit (ES = –0.31, *p* = 0.28), lean mass impaired (ES = –0.57); ~500 kcal/day deficit threshold prevents net lean-mass gain. | ✅ **Keep** hypertrophy-first lifting; let nutrition/steps/football drive deficit. |
| **Rep ranges** | `6–10` compounds, `8–12` secondary, `10–20` isolations | **Schoenfeld et al. (2017)** (*JSCR*, 21 studies): ≤60% vs >60% 1RM yield equal hypertrophy if taken near/to failure; heavier loads give superior 1RM strength. | ✅ **Solid.** |
| **Proximity to failure (RIR)** | `2` RIR squat/RDL, `1–2` RIR most lifts, `0–2` RIR side/rear delts | **Robinson et al. (2024)** (*Sports Med*): negative linear dose-response for hypertrophy (closer to 0 RIR → more growth); negligible for strength. | ✅ **Well calibrated** (`0–2` safe isolations, `1–2` compounds). |
| **Inter-set rest** | `150–180 s` big compounds, `90–120 s` secondary, `75 s` biceps, **`60 s`** side delts/triceps/rear delts/forearms/calves | **Singer et al. (2024)** (*Front Sports Act Living*, Bayesian meta-analysis): small hypertrophy edge for **>60 s**, plateauing past **~90 s** (regardless of training to failure or not). | ⚠️ **Change `60 s` → `75–90 s`** (or `60–90 s` when pressed for time). |
| **Exercise order** | Multi-joint → single-joint on all gym days | **Nunes et al. (2021)** (*J Sports Sci*): no overall hypertrophy difference between MJ→SJ and SJ→MJ; whichever comes **first** gains more strength. **Brandão et al. (2020)** (*JSCR*): pre-exhaustion does not boost pec growth and lowers compound load. | ✅ **Keep MJ-first** for strength/overload; adjust fatigue pairing inside Push & Legs (below). |
| **Pre-lift static stretching** | `Half-kneeling hip-flexor stretch 30 s per side` in Legs warm-up | **Behm et al. (2016)** (*APNM*): ≥60 s/muscle static stretching reduces strength/power (–4.6%), <60 s causes minimal change (–1.1%), and subsequent dynamic warm-up mitigates deficits. Dynamic drills (+1.3%). | ✅ **Safe** at 30 s before ramp-up squats; don't extend past 60 s pre-lift. |
| **Mind-muscle connection** | Mix of internal and external cues across all lifts | **Schoenfeld et al. (2018)** (*EJSS*): internal focus boosted **biceps** thickness (**+12.4% vs +6.9%**, significant), but gave **no advantage over external focus for quads**. | ⚠️ **Label clearly:** internal cues for upper-body isolations; external cues for heavy compounds & legs. |

### Weekly Set Volume & Frequency ([schedule.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/schedule.ts))

Using the fractional counting model validated by **Pelland et al. (2025/2026)** (*Sports Med*, 67 studies, *n* = 2,058; 0.5× weight per indirect multi-joint set):

| Muscle group | Per session (direct + 0.5× indirect) | 3-day (1×/wk each) | 4-day avg (1.5× P/L, 1× G) | 5-day (2× P/L, 1× G) |
|---|---|---|---|---|
| **Chest** | 5 direct | 5 | 7.5 | 10 |
| **Front delts** | 3 direct + 2.5 frac = 5.5 | 5.5 | 8.3 | 11 |
| **Side delts** | 3 direct | 3 | 4.5 | 6 |
| **Triceps** | 3 direct + 3 frac = 6 | 6 | 9 | 12 |
| **Lats / mid-back** | 6 direct | 6 | 9 | 12 |
| **Rear delts** | 2 direct + 1.5 frac = 3.5 | 3.5 | 5.3 | 7 |
| **Biceps** | 3 direct + 3 frac = 6 *(+ hammer curl)* | 6 | 9 | 12 |
| **Brachialis / forearms** | 2 direct *(+ grip/pulls)* | 2 | 3 | 4 |
| **Quads** | 5 direct (**0 rectus femoris** unless swapped) | **5** | **5** | **5** |
| **Hamstrings** | 6 direct | **6** | **6** | **6** |
| **Glutes** | 2 direct + 4 frac = 6 | **6** | **6** | **6** |
| **Calves** | 3 direct | **3** | **3** | **3** |
| **Adductors** | 0 direct (deep squat + Copenhagen) | — | — | — |

**Key takeaway:** Per **Schoenfeld et al. (2019)** (*J Sports Sci*) and **Pelland et al. (2025/2026)**, frequency has negligible *independent* effect on hypertrophy once volume is equated—**total weekly volume** drives growth (with diminishing returns). The flaw here is not "only 1×/week" per se; it's that on 4-day and 5-day plans, **Chest/Back scale up to 7.5–12 direct sets** while **Quads (5), Calves (3), Side delts (4.5–6), and Rear delts (3–4)** stay low (and **0 direct rectus femoris**). Adding 2–3 low-fatigue sets of **Leg extension** or **Standing calf raise** on a Friday upper session (minimal impact on Saturday football) or swapping options fixes this without violating the 48 h Legs-before-football rule.

---

## 2. Day-by-Day Exercise & Order Audit

### Push (currently 14 working sets · ~48–55 min)

| Current slot & order | Options (#1 → #3) | Data-backed verdict |
|---|---|---|
| 1. `p1` Main press · 3×6–10 · 2–3 min | Incline DB (30°) → Smith incline → BB bench | ✅ **Keep #1.** **Rodríguez-Ridao et al. (2020)** & **Chaves et al. (2020)**: `30°` peaks upper (clavicular) pec activation/growth; `>45°` shifts load to front delts and drops pec efficiency. Free DB path is shoulder-friendly. *(Add `(30°)` to Smith option name for clarity.)* |
| 2. `p2` Shoulder press · 3×8–12 · 2 min | Seated DB → Smith seated → Standing BB OHP | ⚠️ **Order & redundancy note.** Putting heavy `p2` immediately after `p1` compounds front-delt & triceps fatigue—and 30° incline already recruits anterior delts heavily (Rodríguez-Ridao 2020). Either **move `p3` Pec deck before `p2`** (gives triceps/front delts a breather with no pec-isolation interference) OR on Push A/B alternate **flat chest press** (0° peaks mid/lower pecs, Rodríguez-Ridao 2020) with **shoulder press** so you stop over-investing in front delts at the expense of mid/lower chest. |
| 3. `p3` Chest isolation · 2×10–15 · 90 s | Pec deck → Cable fly (mid) → Flat DB fly | ✅ **Good options.** Pec deck & mid-cable fly maintain tension throughout without shoulder-capsule risk at the bottom of heavy flat DB flies. Moving `p3` to slot #2 separates the two presses. |
| 4. `p4` Side delts · 3×12–20 · **60 s** | Cable lateral raise → DB lateral raise → Wide-grip cable upright row | ⚠️ **Two fixes:** (1) Rest `60 s` → **`75–90 s`** (Singer 2024). (2) Update `why` text: **Larsen et al. (2025)** (*Front Physiol*, *n*=24 trained, within-subject RCT) found **+3.3% to +4.6%** growth with **no meaningful difference** between cable and DB lateral raises when ROM & failure are matched. Cables are still great for small jumps and joint feel—just not magically superior for hypertrophy. Upright row caution aligns with **Schoenfeld, Kolber & Haimes (2011)** (wide grip, stop before 90° elbow elevation). |
| 5. `p5` Triceps · 3×10–15 · **60 s** | Cable rope pushdown → Overhead cable ext → DB skull crusher | ❌ **Re-rank + rest fix:** Promote **Overhead cable triceps extension to #1** and pushdown to #2. **Maeo et al. (2023)** (*EJSS*): overhead **+28.5% long head** vs +19.6%, **+14.6% lateral+medial** vs +10.5%, **+19.9% whole triceps** vs +13.9%. **Brandão et al. (2020)** confirms pressing already builds the lateral head while elbow extensions uniquely grow the long head. Rest `60 s` → **`75–90 s`** (Singer 2024). |

**Recommended Push order (time-efficient):**
1. `Incline DB press (30°)` — 3×6–10, 2–3 min
2. `Pec deck` (or `Mid cable fly`) — 2×10–15, 90 s *(separates pressing; zero triceps fatigue)*
3. `Seated DB shoulder press (75–85°)` — 3×8–12, 2 min *(or `Flat DB/BB press` on Push B for mid/lower chest)*
4. `Cable` or `DB lateral raise` — 3×12–20, 75–90 s
5. `Overhead cable triceps extension` — 3×10–15, 75–90 s *(#1; pushdown #2)*

---

### Pull (currently 13 working sets · ~45–52 min)

| Current slot & order | Options (#1 → #3) | Data-backed verdict |
|---|---|---|
| 1. `l1` Vertical pull · 3×6–10 · 2–3 min | Lat pulldown → Band-assisted pull-up → Single-arm kneeling cable pulldown | ✅ **Keep.** **Andersen et al. (2014)** (*JSCR*, *n*=15 trained): narrow (1×) & medium (1.5× biacromial) grips beat wide (2×) for 6RM load (~80 kg vs ~77 kg) with **no overall lat/trap/infraspinatus EMG difference**—medium grip (`~1.25×` shoulders) is well backed. |
| 2. `l2` Row · 3×8–12 · 2 min | Chest-supported DB row → Seated cable row → BB bent-over row | ✅ **Strong #1.** Zero spinal-erector loading protects lower back/APT and avoids fatigue carryover into Legs/football. |
| 3. `l3` Rear delts / upper back · 2×12–20 · **60 s** | Reverse pec deck → Cable face pull → Bent-over DB reverse fly | ⚠️ Bump rest `60 s` → **`75–90 s`** (Singer 2024). Reverse pec deck #1 is great (no lower-back fatigue). |
| 4. `l4` Biceps · 3×8–12 · 75 s | Supinating DB curl → Cable curl → Incline DB curl | ⚠️ **Stretch-position note:** `75 s` rest is good (Singer 2024). **Pedrosa et al. (2023)** & **Zabaleta-Korta et al. (2023)** show lengthened-position elbow-flexor work (initial ROM / preacher / incline) drives strong regional hypertrophy—preacher curl biases distal, incline biases proximal long head. Consider moving **Incline DB curl** (or adding **Preacher curl**) ahead of standing supinating DB curl if shoulders tolerate it. |
| 5. `l5` Forearms / brachialis · 2×10–15 · **60 s** | DB hammer curl → Cable rope hammer curl → EZ-bar reverse curl | ⚠️ **Time-efficiency note + rest:** Fine to place *after* `l4` (won't fatigue grip before back work or biceps before curls). Rest `60 s` → **`75–90 s`**. If pressed for time, **this is the first slot to drop** because `l1`, `l2`, and `l4` already provide indirect brachialis/forearm work (Pelland 2025/2026). |

---

### Legs (currently 16 working sets · ~65–75+ min — exceeds `45–60 min` target!)

| Current slot & order | Options (#1 → #3) | Data-backed verdict |
|---|---|---|
| 1. `g1` Squat · 3×6–10 · 2–3 min | High-bar BB squat → Smith squat → Goblet squat | ✅ **Keep #1.** **Kubo et al. (2019)** (*EJAP*): full squats (~140° knee flexion) vs half (90°) grew glutes **+6.7% vs +2.2%**, adductors **+6.2% vs +2.7%**, and quads **+4.9% vs +4.6%**—but **no significant growth in rectus femoris or hamstrings**. |
| 2. `g2` Hip hinge · 3×8–10 · 2–3 min | BB RDL → DB RDL → Conventional deadlift | ⚠️ **Move after a non-axial lift** (`g3` Leg extension or `g4` Seated leg curl). Squat → BB RDL back-to-back taxes spinal erectors and core bracing before the hinge. Option ranking (#1 BB RDL over #3 conventional deadlift) is solid for hypertrophy-to-fatigue ratio. |
| 3. `g3` Quads (higher reps) · 2×10–15 · 2 min | Leg press → Bulgarian split squat → **Leg extension** | ❌ **Re-rank `Leg extension` to #1 (or #2 ahead of BSS when squatting).** **Zabaleta-Korta et al. (2021)** (*JSS*): leg extension grew **all 3 regions** of the rectus femoris; squats barely grew it. Zero spinal load and fast setup—ideal alongside `g1` Squat! |
| 4. `g4` Hamstring curl · 3×10–15 · 90 s | Seated leg curl → Nordic curl → Swiss-ball/slider curl | ✅ **Keep #1.** **Maeo et al. (2021)** (*MSSE*): seated leg curl beat prone for whole hamstrings (**+14.1% vs +9.3%**), BF long head (**+14.4% vs +6.5%**), and semitendinosus (**+23.6% vs +19.3%**) due to hip-flexed long muscle length. `90 s` rest matches Singer (2024). |
| 5. `g5` Glutes · 2×8–12 · 90 s | BB hip thrust → Smith hip thrust → Cable pull-through | ⚠️ **Redundant / low time-ROI.** **Plotkin et al. (2023)** (*Front Physiol*, MRI): back squats and hip thrusts produce **similar gluteus maximus growth**, while squats build much more quads & adductors. After Squat + RDL, setting up a barbell hip thrust for 2 sets burns ~8 min with modest incremental payoff. Make **optional** (use when skipping squats or specifically prioritizing glutes). Also remove the overstatement `"directly targets pelvic tilt"` (APT management relies on pelvic-control drills + glute/hamstring strength + hip-flexor mobility overall, not one lift). |
| 6. `g6` Calves · 3×10–15 · **60 s** | Standing calf raise → Leg press calf press → Single-leg DB calf raise | ✅ **Exercise #1 is gold;** ⚠️ rest `60 s` → **`75–90 s`**. **Kinoshita et al. (2023)** (*Front Physiol*): standing (straight knee) grew lateral gastroc **+12.4%** (vs +1.7% seated NS), medial **+9.2%** (vs +0.6% NS), and soleus similarly (**+2.1% vs +2.9%**). **Kassiano et al. (2023)** (*JSCR*): lengthened bottom-half partials (`–25°` to `0°`) grew medial/lateral gastroc **+15.2% / +14.9%** vs **+6.7% / +7.3%** full ROM—so the bottom stretch pause is crucial! |

**Recommended Legs order (~48–55 min, 14 working sets, zero wasted setup):**
1. `High-bar back squat` — 3×6–10, 2–3 min
2. `Seated leg curl` — 3×10–15, 90 s *(gives spinal erectors a break after squats before RDL; zero quad interference)*
3. `Romanian deadlift (barbell)` — 3×8–10, 2–3 min
4. `Leg extension` — 3×10–15, 90 s *(fills the rectus femoris gap left by squats; zero back fatigue!)* — swap to Leg press/BSS if you drop squats
5. `Standing calf raise (straight knee, deep stretch pause)` — 3×10–15, 75–90 s
*(Optional slot only if glutes lag or skipping squats: `Hip thrust`, 2×8–12.)*

---

### Football Resilience Day (low-volume pre-game block)

| Slot | Current #1 | Evidence | Timing nuance |
|---|---|---|---|
| `f1` Hamstrings (1×5, easy) | Nordic curl (partner) | **van Dyk et al. (2019)** (*BJSM*, *n*=8,459): **up to 51% fewer** hamstring injuries. | **Lovell et al. (2018)** (*SJMSS*): eccentric strength gains are equal before (+11.9%) vs after (+11.6%) soccer training; **before** biases fascicle length, **after** biases thickness. Fine as 1×5 easy once adapted—move **after the game** if still getting DOMS/soreness pre-match. |
| `f2` Groin (1×15–20 s) | Copenhagen plank (short lever) | **Harøy et al. (2019)** (*BJSM*, cluster-RCT): **41% fewer** groin problems. | ✅ Short lever is a safe starting regression; progress to long lever once comfortable. |
| `f3` Core (2×20–30 s) | Side plank | Lateral trunk control / anti-extension (`Front plank`, `Dead bug`). | ✅ Low fatigue, solid. |
| `f4` Landing/agility (2×5) | Lateral bound & stick | Deceleration & knee alignment before sprint build-up. | ✅ Good order right before Step 3 sprint build-up. |

---

## 3. Line-by-Line Audit: Bench Angle, Grip, Form, Muscles Hit & Mind-Muscle

> [!NOTE]
> [HowTo.tsx](file:///Users/aman2000/Documents/code/Projects/Fitness/src/components/client/HowTo.tsx#L46-L55) only renders `Targets`, `Setup`, `Grip`, `Steps`, and `Mind-muscle`. Adding a dedicated **`Bench angle`** row (shown when applicable) makes angles scannable in the gym without reading paragraphs.

### Errors & contradictions to fix

| Exercise | File / Line | Issue | Correction |
|---|---|---|---|
| `Lat pulldown` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L112-L118) | Says `"Thumb over the bar (hook grip)"` | Change to **`"thumbless (false) grip"`** (or full wrap / straps if grip fails). True hook grip wraps fingers *over* the thumb. |
| `Barbell bench press` | [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts#L78) vs [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L28-L33) | `guide.ts`: `"mid-chest"` vs `form.ts`: `"lower chest"` | Reconcile both to **`"lower sternum / nipple line"`**. Add bench angle `0° (flat)`. |
| `Seated cable row` | [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts#L97) vs [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L137-L142) | `guide.ts`: `"lower ribs"` vs `form.ts`: `"belly button"` | Reconcile: **tucked elbows to belly button/waist = lats**; **flared 45–60° to lower ribs/sternum = mid-back (rhomboids/mid-traps)**. |
| `Chest-supported DB row` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L131-L135), [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts#L96) | `guide.ts` omits bench angle; `form.ts` mixes neutral/lat & wide/upper-back cues while only saying `"toward your hips"` | Split explicitly: **`30°` + neutral/tucked (`0–30°`) → hips = lats**; **`45°` + pronated/flared (`45–75°`) → mid-chest = mid-traps, rhomboids, rear delts**. |
| `Smith machine seated press` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L41-L45), [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts#L80) | `80–90°` in `form.ts`, omitted in `guide.ts` | Standardize to **`75–85°`** (reduces lumbar hyperextension vs strict 90°), elbows **~30° forward in scapular plane**. |
| `Seated DB shoulder press` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L35-L39), [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts#L79) | `guide.ts` says only `"high bench"`; `form.ts` omits exact scapular plane angle | Add **`75–85°` bench** in both files + **`elbows ~30° forward (scapular plane)`**. |
| `Incline DB press (30°)` & `Smith machine incline press` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L22-L26), [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts#L77) | `"usually the 2nd notch"` varies by bench; Smith omits `(30°)` in name; no note for angled Smith tracks | Note **"confirm ~30° (usually 1–2 notches up)"**; on angled Smith rails, orient bench so bar travels slightly up-and-back toward eyes. |
| `Incline DB curl` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L181-L185) | `45–60°` is right—missing nuance on angle tradeoff | Note: **`45°` = bigger long-head stretch**; **`60°` = easier on anterior shoulder**. |
| `Seated leg curl` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L265-L269), [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts#L119) | `guide.ts` omits forward lean; `form.ts` doesn't warn against rounding lower back | Both files: **"hinge slightly forward at the hips with a flat back"** (lengthens biarticular hamstrings, Maeo et al. 2021). |
| `Barbell / Smith hip thrust` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L284-L295) | Missing bench height | Add **bench/box height (~30–45 cm / 12–18 in so upper back fits comfortably without hyperextending)**. |
| `Reverse pec deck` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L150-L154) | Lists `"mid traps"` while cue says `"Keep the shoulder blades still"` | Clarify: **scapulae still = isolates rear delts**; **allow retraction = adds mid-traps & rhomboids**. |
| `Cable lateral raise` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L73-L77) | `"Pulley at the lowest point"` | Add alternative: **mid-thigh/wrist height** gives peak tension cleanly near the bottom without dragging against legs. |
| `Cable rope pushdown` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L92-L96), [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts#L88) | `"outer and inner heads"`; `guide.ts` stops `"just above 90°"` | Targets: **lateral & medial heads (+ some long head)**. Allow full controlled elbow bend at the top instead of cutting off early. |
| `Leg press` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L246-L250) | Stops at `"about 90°"`; omits adductors | **`Quads · glutes · adductors`**. Lower **past 90°** to full controlled depth just before hips/pelvis curl off the pad. |
| `Barbell bent-over row` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L144-L148) | Omits lower-back / erector demand | Add **`lower back / erectors (isometric)`** to targets (matches its `apt`/`lowback` flags). |
| `RDL (BB/DB)` & `Conventional deadlift` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L227-L244) | Omit **adductors** (and traps/forearms for deadlift); RDL omits **"keep knee angle fixed"** | Add **`adductors`** (adductor magnus assists deep hip extension), traps/forearms on deadlift; clarify RDL knees stay locked at ~15°. |
| `Dumbbell hammer curl` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L188-L192) | `"Brachialis · forearms"` | Change to **`Brachioradialis · brachialis · biceps`**. |
| `EZ-bar reverse curl` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L200-L204) | `"Forearms · brachialis"` | Change to **`Brachioradialis · wrist extensors · brachialis`**. |
| `Standing / leg press / SL calf raise` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L303-L320) | Just `"Calves"`; `guide.ts` drops `"1–2 s"` pause | Change to **`Gastrocnemius · soleus`** (Kinoshita 2023). Note **`deep bottom stretch + 1–2 s pause`** (Kassiano 2023) and **straight/soft knees** on leg-press calf press (don't bend knees). |
| `Dumbbell skull crusher` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L104-L108) | Just `"Triceps"` | Clarify **`Triceps (all 3 heads; upper arms angled back 15–30° emphasizes long head)`**. |
| `Leg extension` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L258-L262) | `"Quads"` only; no seat-back angle | Specify **`Quads (especially rectus femoris)`** + **"slight recline in backrest lengthens rectus femoris"**. |
| `Barbell back squat (high bar)` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L209-L213) | Doesn't specify depth target for glutes/adductors | Clarify **below parallel (full depth, ~120–140° if spine stays neutral)** for glutes & adductors (Kubo 2019); keep external cue. |
| `Flat dumbbell fly` | [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts#L66-L70) | `"Lower only until the dumbbells reach chest level"` | Slightly conservative; clarify **"controlled stretch to chest level or just below if shoulder-comfortable"**. |

---

## 4. Verified Research References

1. **Nunes, J. P., et al. (2021).** Exercise order on strength & hypertrophy (meta-analysis). *J Sports Sci.*
2. **Brandão, L., et al. (2020).** Order of single- & multi-joint exercises on pec & triceps head CSA. *JSCR.*
3. **Rodríguez-Ridao, D., et al. (2020).** Bench press EMG at 0°, 15°, 30°, 45°, 60°. *Int J Environ Res Public Health.*
4. **Chaves, S. F. N., et al. (2020).** Horizontal vs incline bench hypertrophy (ultrasound, *n*=47). *Int J Exerc Sci.*
5. **Maeo, S., et al. (2023).** Overhead vs neutral cable triceps extension hypertrophy (MRI). *Eur J Sport Sci.*
6. **Larsen, S., Wolf, M., Schoenfeld, B., et al. (2025).** Dumbbell vs cable lateral raise hypertrophy RCT (*n*=24). *Front Physiol.*
7. **Maeo, S., et al. (2021).** Seated vs prone leg curl hamstring hypertrophy (MRI). *Med Sci Sports Exerc.*
8. **Kubo, K., Ikebukuro, T., & Yata, H. (2019).** Full (140°) vs half (90°) squat muscle volumes (MRI). *Eur J Appl Physiol.*
9. **Zabaleta-Korta, A., et al. (2021).** Squat vs leg extension regional quad hypertrophy RCT. *J Sports Sci.*
10. **Plotkin, D. L., et al. (2023).** Hip thrust vs back squat glute hypertrophy RCT (MRI, *n*=34). *Front Physiol.*
11. **Kinoshita, M., et al. (2023).** Standing vs seated calf raise hypertrophy (MRI, *n*=14). *Front Physiol.*
12. **Kassiano, W., et al. (2023).** Partial lengthened vs full ROM standing calf raise gastrocnemius hypertrophy. *JSCR.*
13. **Pedrosa, G. F., et al. (2023).** Initial vs final ROM preacher curl hypertrophy & strength.
14. **Zabaleta-Korta, A., et al. (2023).** Preacher vs incline curl regional hypertrophy.
15. **Andersen, V., et al. (2014).** Lat pulldown grip width (1×, 1.5×, 2× biacromial) 6RM & EMG (*n*=15). *JSCR.*
16. **Schoenfeld, B., Kolber, M. J., & Haimes, J. E. (2011).** Upright row & subacromial impingement. *Strength Cond J.*
17. **Schoenfeld, B. J., et al. (2018).** Internal vs external attentional focus hypertrophy RCT (biceps vs quads). *Eur J Sport Sci.*
18. **Singer, A., Wolf, M., Schoenfeld, B., et al. (2024).** Inter-set rest intervals Bayesian meta-analysis. *Front Sports Act Living.*
19. **Schoenfeld, B. J., et al. (2017).** Low- vs high-load resistance training meta-analysis (21 studies). *JSCR.*
20. **Schoenfeld, B. J., Grgic, J., & Krieger, J. (2019).** Training frequency meta-analysis. *J Sports Sci.*
21. **Pelland, J. C., et al. (2025/2026).** Volume & frequency dose-response meta-regressions (67 studies, *n*=2,058). *Sports Med* 56.
22. **Robinson, Z. P., et al. (2024).** Proximity to failure (RIR) meta-regressions. *Sports Med.*
23. **Behm, D. G., et al. (2016).** Acute effects of stretching review (60 s threshold). *Appl Physiol Nutr Metab.*
24. **van Dyk, N., et al. (2019).** Nordic hamstring exercise meta-analysis (*n*=8,459). *BJSM.*
25. **Harøy, J., et al. (2019).** Copenhagen adductor cluster-RCT. *BJSM.*
26. **Lovell, R., et al. (2018).** Nordic hamstring before vs after soccer training (12 wk). *Scand J Med Sci Sports.*
27. **Lopez, P., et al. (2022).** Resistance training & body composition meta-analysis. *Obes Rev.*
28. **Murphy, C., & Koehler, K. (2022).** Energy deficit & RT adaptations meta-regression. *Scand J Med Sci Sports.*

*(Note: 28 verified peer-reviewed studies cited above. No claim relies on unverified anecdotes.)*

---

## 5. Proposed Options Before Editing Code

- **Option A — Form & Guide Fixes Only (keeps v1 parity intact):**
  Fix every factual error, inconsistency, missing bench angle, muscle list, and internal/external mind-muscle cue in [form.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/form.ts) and [guide.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/guide.ts), and add a dedicated `Bench angle` field in [HowTo.tsx](file:///Users/aman2000/Documents/code/Projects/Fitness/src/components/client/HowTo.tsx). Leaves [plan.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/plan.ts) and [parity.test.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/tests/unit/parity.test.ts) untouched.
- **Option B — Full Research Update (Option A + Plan Re-ranking & Order):**
  Also update [plan.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/src/domain/plan.ts) (Push: `p3` before `p2`, overhead triceps extension #1, rest `60 s → 75–90 s`, accurate cable lateral raise `why`; Legs: `Squat → Seated leg curl → RDL → Leg extension #1 → Standing calf raise`, Hip thrust made optional/removed to hit `45–60 min`; Pull: rest `60 s → 75–90 s`), note `VIDEO_RULES` untouched unless exercise names change, and intentionally update the `plan data is identical` assertion in [parity.test.ts](file:///Users/aman2000/Documents/code/Projects/Fitness/tests/unit/parity.test.ts). *(Optional sub-choice: also add 2–3 low-fatigue quad/calf sets to Friday upper day or keep Legs strictly Wed-only.)*
