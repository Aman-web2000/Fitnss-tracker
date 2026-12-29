import { describe, expect, it } from "vitest";
import { GUIDES, MATCH_RULE_KEYS, MUST_NAMES, isoSeconds, onTopic, pickShort, topicWords, type VideoStats } from "@/domain/guide";
import { PLAN, REST_MOB } from "@/domain/plan";

const names = [...REST_MOB, ...Object.values(PLAN).flatMap((p) => [...p.warm, ...p.cool.map(([n]) => n), ...p.slots.flatMap((s) => s.opts.map((o) => o.n))])];

describe("how-to guides", () => {
  it("cover every warm-up, stretch and exercise, with no stale keys", () => {
    expect(Object.keys(GUIDES).sort()).toEqual([...new Set(names)].sort());
    for (const g of Object.values(GUIDES)) expect(g.steps.length).toBeGreaterThan(0);
  });

  it("only marks items that exist as must-do", () => {
    for (const n of MUST_NAMES) expect(names).toContain(n);
  });

  it("have a strict video match rule for every unique guide phrase, with no stale rules", () => {
    const phrases = [...new Set(Object.values(GUIDES).map((g) => g.video))].sort();
    expect([...MATCH_RULE_KEYS].sort()).toEqual(phrases);
  });
});

it("every exercise option has form details", () => {
  for (const o of Object.values(PLAN).flatMap((p) => p.slots.flatMap((s) => s.opts))) expect(GUIDES[o.n].form, o.n).toBeDefined();
});

describe("pickShort", () => {
  const phrase = "barbell hip thrust";
  const v = (id: string, o: Partial<VideoStats> = {}): VideoStats => ({
    id,
    title: "How to do a barbell hip thrust",
    views: 200_000,
    likes: 10,
    subs: 500_000,
    seconds: 40,
    embeddable: true,
    published: "2026-01-01T00:00:00Z",
    ...o,
  });
  const A = "aaaaaaaaaaa";
  const B = "bbbbbbbbbbb";

  it("prefers likes, then views, then newest", () => {
    expect(pickShort([v(A), v(B, { likes: 20 })], phrase)).toBe(B);
    expect(pickShort([v(A), v(B, { views: 300_000 })], phrase)).toBe(B);
    expect(pickShort([v(A), v(B, { published: "2026-06-01T00:00:00Z" })], phrase)).toBe(B);
  });

  it("ranks a closer title match and direct tutorials above comparisons or more likes", () => {
    const p = "half kneeling hip flexor stretch";
    expect(pickShort([v(A, { title: "Kneeling hip flexor stretch", likes: 99 }), v(B, { title: "Half kneeling hip flexor stretch" })], p)).toBe(B);
    expect(pickShort([v(A, { title: "Rope hammer curl vs Faceaway hammer curl", likes: 99 }), v(B, { title: "Cable rope hammer curl form" })], "rope hammer curl")).toBe(B);
  });

  it("rejects sibling exercises, wrong variants, warm-up mismatches and different equipment", () => {
    expect(pickShort([v(A, { title: "Reverse pec deck for rear delts", likes: 99 }), v(B, { title: "Pec deck fly form" })], "pec deck fly")).toBe(B);
    expect(pickShort([v(A, { title: "Split squat tips" })], "bulgarian split squat")).toBeNull();
    expect(pickShort([v(A, { title: "Pec fly machine" })], "pec deck fly")).toBe(A);
    expect(pickShort([v(A, { title: "Incline dumbbell press", likes: 99 }), v(B, { title: "Smith incline press" })], "smith machine incline press")).toBe(B);
    expect(pickShort([v(A, { title: "The PERFECT Lat Pulldown (DO THIS!)" })], "lat pulldown warm up sets")).toBeNull();
    expect(pickShort([v(A, { title: "Leg Press Calf Raise" })], "leg press form")).toBeNull();
    expect(pickShort([v(A, { title: "How to do Leg Curls" })], "cable curl")).toBeNull();
    expect(pickShort([v(A, { title: "How to do Hammer Curls" })], "cable curl")).toBeNull();
    expect(pickShort([v(A, { title: "Rope Hammer Curl" })], "hammer curl")).toBeNull();
    expect(pickShort([v(A, { title: "Incline Barbell Bench Press" })], "barbell bench press form")).toBeNull();
    expect(pickShort([v(A, { title: "Seated Overhead Press" })], "standing barbell overhead press")).toBeNull();
    expect(pickShort([v(A, { title: "Standing Shoulder Press" })], "seated dumbbell shoulder press")).toBeNull();
    expect(pickShort([v(A, { title: "Low Bar Back Squat" })], "high bar back squat")).toBeNull();
    expect(pickShort([v(A, { title: "Hack Squat Tutorial" })], "smith machine squat")).toBeNull();
    expect(pickShort([v(A, { title: "Goblet Squat Form" })], "bodyweight squat form")).toBeNull();
    expect(pickShort([v(A, { title: "Standing Single Leg Calf Raise" })], "standing calf raise")).toBeNull();
    expect(pickShort([v(A, { title: "Chest Supported Machine Row" })], "chest supported dumbbell row")).toBeNull();
    expect(pickShort([v(A, { title: "Seated Machine Row" })], "seated cable row")).toBeNull();
    expect(pickShort([v(A, { title: "4 Best Lower Back Stretches" })], "figure 4 stretch")).toBeNull();
    expect(pickShort([v(A, { title: "10 Running Warmup Drills" })], "easy jog football warm up")).toBeNull();
    expect(pickShort([v(A, { title: "How to Get Model Posture & a Better Walk" })], "walking posture")).toBeNull();
    expect(pickShort([v(A, { title: "Goblet Squat vs Sumo Dumbbell Squat" })], "goblet squat")).toBeNull();
  });

  it("needs 100k views and a 100k-subscriber channel", () => {
    expect(pickShort([v(A, { views: 99_999, likes: 99 }), v(B)], phrase)).toBe(B);
    expect(pickShort([v(A, { subs: 99_999, likes: 99 }), v(B)], phrase)).toBe(B);
    expect(pickShort([v(A, { subs: 0 })], phrase)).toBeNull();
  });

  it("skips off-topic, long, non-embeddable or malformed videos", () => {
    expect(
      pickShort([v(A, { title: "My morning routine 🔥", likes: 99 }), v("bad id"), v(B, { seconds: 181 }), v("ccccccccccc", { embeddable: false })], phrase),
    ).toBeNull();
  });

  it("parses ISO durations", () => {
    expect([isoSeconds("PT1M5S"), isoSeconds("PT45S"), isoSeconds("PT1H"), isoSeconds("P1D")]).toEqual([65, 45, 3600, Infinity]);
  });
});

describe("onTopic", () => {
  it.each([
    ["Perfect Incline DB Press Form", "incline dumbbell press", true],
    ["Barbell RDL form check", "barbell romanian deadlift", true],
    ["Stop doing RDLs like this", "barbell romanian deadlift", false],
    ["Hip flexor stretch for tight hips", "half kneeling hip flexor stretch", false],
    ["Half-kneeling hip flexor stretch", "half kneeling hip flexor stretch", true],
    ["Face pulls done right", "cable face pull", true],
    ["Cable pulldown tips", "cable pull through", false],
    ["Leg day motivation", "leg press form", false],
    ["Dead hang for grip", "dead bug exercise", false],
    ["Scapular pullups explained", "scapular pull up", true],
    ["How to do the carioca drill", "side shuffle and carioca drill", true],
    ["Side shuffle footwork", "side shuffle and carioca drill", true],
    ["How to warm up for lat pulldowns", "lat pulldown warm up sets", true],
    ["Bench lat stretch for mobility", "bench lat stretch", true],
    ["Standing lat stretch", "bench lat stretch", false],
    ["90/90 breathing for core", "90 90 breathing", true],
    ["90/90 hip mobility switches", "90 90 breathing", false],
  ])("%s ↔ %s → %s", (title, phrase, want) => {
    expect(onTopic(title, phrase)).toBe(want);
  });

  it("every guide phrase has key words to check", () => {
    for (const g of Object.values(GUIDES)) expect(topicWords(g.video).length, g.video).toBeGreaterThan(0);
  });
});
