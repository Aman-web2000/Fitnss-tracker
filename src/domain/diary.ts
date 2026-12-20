import { ACTIVITIES, NUTRI, UNIT_WORDS, type Unit } from "./nutrition";

/**
 * Rule-based reader for a free-text day diary ("2 roti, dal, 5pm samosa,
 * walked 8k steps, 20 min cycling"). Pure and deterministic, so it runs on
 * the client for instant review and again on the server for the ML log.
 * Bump PARSER_VERSION whenever the rules or catalogs change behaviour.
 */
export const PARSER_VERSION = 3;

export interface ParsedFood {
  f: string;
  q: number;
  u: Unit | null;
  ml: string;
  /** The words it was read from. */
  text: string;
  /** "check": read through a spelling fix, so the user confirms it before saving. */
  conf: "ok" | "check";
}

export interface ParsedAct {
  a: string;
  min: number | null;
  reps: number | null;
  /** Minutes were not written, so the activity's default was used. */
  assumed: boolean;
  text: string;
}

export interface ParsedDiary {
  foods: ParsedFood[];
  acts: ParsedAct[];
  steps: number | null;
  unknown: string[];
}

type Hit = { kind: "food" | "act"; id: string } | { kind: "meal"; label: string };

export const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const PHRASES = new Map<string, Hit>();
const add = (phrase: string, hit: Hit) => {
  const p = words(phrase);
  if (p && !PHRASES.has(p)) PHRASES.set(p, hit);
};
for (const [id, f] of Object.entries(NUTRI)) for (const p of [f.n, ...f.a, id]) add(p, { kind: "food", id });
for (const [id, a] of Object.entries(ACTIVITIES)) for (const p of [a.n, ...a.a, id]) add(p, { kind: "act", id });
const MEALS: Record<string, string> = {
  breakfast: "Breakfast", brekkie: "Breakfast", nashta: "Breakfast", nashte: "Breakfast", brunch: "Brunch",
  lunch: "Lunch", dinner: "Dinner", supper: "Dinner", snack: "Snack", snacks: "Snack",
  "morning snack": "Morning snack", "evening snack": "Evening snack", "evening snacks": "Evening snack",
  raat: "Dinner", night: "Dinner", subah: "Breakfast", morning: "Breakfast", dopahar: "Lunch", afternoon: "Lunch",
  shaam: "Evening snack", evening: "Evening snack",
  "pre workout": "Pre-workout", preworkout: "Pre-workout", "post workout": "Post-workout", postworkout: "Post-workout",
};
for (const [p, label] of Object.entries(MEALS)) PHRASES.set(p, { kind: "meal", label });
// A clock time ("5pm") starts a new meal unless a meal word already did.
PHRASES.set("mealbreak", { kind: "meal", label: "" });
/** "bhindi sabzi", "aloo ki sabzi": one dish, not a dish plus generic sabzi. */
const DISH_SUFFIX = new Set(["sabzi", "sabji", "subzi", "sabjee", "sabzee", "subji", "curry", "masala", "fry", "gravy", "bhaji"]);
const TAKES_SUFFIX = new Set(["sabzi", "lightveg", "bhindi", "baingan", "aloo", "aloogobi", "aloomatar", "saag", "mushroom", "soyacurry"]);
const MAX_WORDS = Math.max(...[...PHRASES.keys()].map((p) => p.split(" ").length));

const NUM_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, dozen: 12, couple: 2, few: 3, half: 0.5, quarter: 0.25,
  ek: 1, teen: 3, chaar: 4, char: 4, paanch: 5, aadha: 0.5, adha: 0.5, dedh: 1.5, dhai: 2.5, dhaai: 2.5,
};
const TIME_WORDS: Record<string, number> = {
  min: 1, mins: 1, minute: 1, minutes: 1, m: 1, hr: 60, hrs: 60, hour: 60, hours: 60, h: 60, ghanta: 60, ghante: 60,
};
const KM_WORDS = new Set(["km", "kms", "kilometer", "kilometers", "kilometre", "kilometres"]);
const SEPARATORS = new Set(["and", "aur", "then", "also", "plus", "with", "saath", "along"]);
const NEGATIONS = new Set(["no", "without", "bina", "skipped", "skip", "didnt", "not", "zero", "avoided"]);
const MULTIPLY = new Set(["x", "sets", "set", "rounds", "round", "times"]);
const STOP = new Set([
  "i", "me", "my", "we", "had", "have", "has", "ate", "eat", "eaten", "eating", "drank", "did", "done", "do", "went", "go",
  "going", "to", "for", "of", "the", "some", "little", "bit", "around", "about", "approx", "approximately", "just", "only",
  "today", "yesterday", "noon", "in", "at", "on", "after", "before", "post",
  "pre", "time", "was", "were", "is", "it", "this", "that", "took", "take", "taken", "consumed", "having", "more", "extra",
  "small", "big", "large", "medium", "full", "homemade", "home", "made", "ghar", "ka", "ki", "ke", "ko", "se", "mein",
  "khaya", "khayi", "khaye", "liya", "liye", "li", "piya", "pi", "kiya", "kia", "cooked", "fresh", "hot", "warm", "total",
  "like", "each", "per", "day", "session", "reps", "rep", "meal", "also", "less", "very", "quick", "light", "heavy",
  "minimal", "same", "usual", "office", "canteen", "outside", "restaurant", "dhaba", "hotel", "cafe", "plain", "nothing",
  "else", "lot", "lots", "felt", "feel", "feeling", "better", "good", "well", "tired", "late", "early", "slept", "worked", "water", "paani", "much", "many", "bhi", "or", "but", "so", "up", "out", "off", "by", "from", "am", "pm",
  ...SEPARATORS, ...NEGATIONS, ...MULTIPLY,
]);

/** Words typos are corrected towards: everything in a food, activity or meal name. */
const VOCAB = new Set([...PHRASES.keys()].flatMap((p) => p.split(" ")));
// Plurals dropped so "omelette" and "omelettes" don't tie as typo targets.
const TARGETS = [...VOCAB].filter((w) => w.length >= 4 && !(w.endsWith("s") && VOCAB.has(w.slice(0, -1))) && !(w.endsWith("es") && VOCAB.has(w.slice(0, -2))));
const KNOWN = new Set([...TARGETS, ...[...PHRASES.keys()].flatMap((p) => p.split(" ")), ...Object.keys(UNIT_WORDS), ...Object.keys(NUM_WORDS), ...Object.keys(TIME_WORDS), ...KM_WORDS, ...STOP]);

/** Optimal string alignment distance (a swap of two letters counts as one edit). */
function osa(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/**
 * Sound-alike key for Hinglish spellings: doubled letters, ee/i, oo/u, a silent
 * h after a consonant, w/v, z/j and a trailing vowel don't matter. So
 * "omellettee" = "omelette", "panir" = "paneer", "bindi" = "bhindi".
 */
export const soundKey = (w: string) =>
  w
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/([bcdgjkpt])h/g, "$1")
    .replace(/ck/g, "k")
    .replace(/q/g, "k")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/(.)\1+/g, "$1")
    .replace(/(?<=..)[aeiouy]+$/, "");
/** Sound key → catalog word; null when two different words share a key. */
const SOUND = new Map<string, string | null>();
for (const w of TARGETS) {
  const k = soundKey(w);
  SOUND.set(k, SOUND.has(k) && SOUND.get(k) !== w ? null : w);
}

/** Plurals, Hinglish sound-alikes and one- or two-letter typos, towards the catalog vocabulary. */
function correct(t: string): string {
  if (KNOWN.has(t) || /^[\d./]+$/.test(t)) return t;
  if (t.endsWith("es") && KNOWN.has(t.slice(0, -2))) return t.slice(0, -2);
  if (t.endsWith("s") && KNOWN.has(t.slice(0, -1))) return t.slice(0, -1);
  if (t.length >= 5 && /^[a-z]+$/.test(t)) {
    const s = SOUND.get(soundKey(t));
    if (s) return s;
  }
  if (t.length < 5) return t;
  const max = t.length >= 8 ? 2 : 1;
  let best = "";
  let bestD = max + 1;
  let tie = false;
  for (const w of TARGETS) {
    const dist = osa(t, w, max);
    if (dist < bestD) [best, bestD, tie] = [w, dist, false];
    else if (dist === bestD && w !== best) tie = true;
  }
  return bestD <= max && !tie ? best : t;
}

function numOf(t: string): number | null {
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  const fr = /^(\d+)\/(\d+)$/.exec(t);
  if (fr && Number(fr[2])) return Number(fr[1]) / Number(fr[2]);
  return NUM_WORDS[t] ?? null;
}

/**
 * `t`: tokens after spelling fixes; `raw`: as written; `fixed`: positions a
 * typo or sound-alike fix changed. `joined`: the clause began with "with"
 * ("omelette with 3 eggs"), so it may describe the item before it.
 */
type Clause = { t: string[]; raw: string[]; fixed: Set<number>; joined: boolean };

/** Text clean-up before splitting into clauses; also pulls out steps. */
function prepare(text: string): { clauses: Clause[]; steps: number | null } {
  let t = " " + text.toLowerCase().replace(/[’'`]/g, "").replace(/½/g, " 0.5").replace(/¼/g, " 0.25") + " ";
  t = t.replace(/(\d),(\d{3})\b/g, "$1$2").replace(/(\d),(\d{3})\b/g, "$1$2");
  let steps: number | null = null;
  const stepRes = [
    /(\d+(?:\.\d+)?)\s*(k)?\s*(?:steps?|kadam)\b/,
    /\bsteps?\s*(?:count|walked|done|today)?\s*(?:[:=-]|of|was|were|is)?\s*(\d+(?:\.\d+)?)\s*(k)?\b/,
  ];
  for (const re of stepRes) {
    const m = re.exec(t);
    if (m) {
      steps ??= Math.round(Number(m[1]) * (m[2] ? 1000 : 1));
      t = t.replace(m[0], " , ");
    }
  }
  t = t
    .replace(/\b(?:at|around|by|till|until)?\s*\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)\b/g, " | mealbreak | ") // clock times are not quantities
    .replace(/\b\d{1,2}:\d{2}\b/g, " | mealbreak | ")
    .replace(/\bhalf an hour\b|\bhalf hour\b|\badha ghanta\b/g, " 30 min ")
    .replace(/\b(?:one|1) and (?:a )?half hours?\b|\bdedh ghant[ae]\b/g, " 90 min ")
    .replace(/\ban hour\b/g, " 60 min ")
    .replace(/\b(\d+) and (?:a )?half\b/g, "$1.5")
    .replace(/\bone and (?:a )?half\b/g, "1.5")
    .replace(/(\d)\s*[x×*]\s*(\d)/g, "$1 x $2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/[,;:!?()\n&+]+|(?<!\d)\.|\.(?!\d)/g, " | ")
    .replace(/[^a-z0-9./| ]+/g, " ");
  const newClause = (joined: boolean): Clause => ({ t: [], raw: [], fixed: new Set(), joined });
  const clauses: Clause[] = [newClause(false)];
  for (const raw of t.split(/\s+/)) {
    if (!raw) continue;
    const w = correct(raw);
    const last = clauses[clauses.length - 1];
    if (w === "|" || SEPARATORS.has(w)) {
      const joined = w === "with" || w === "saath";
      if (last.t.length) clauses.push(newClause(joined));
      else last.joined ||= joined;
    } else {
      // A plural dropped is not a guess; any other change is.
      if (w !== raw && w !== raw.slice(0, -1) && w !== raw.slice(0, -2)) last.fixed.add(last.t.length);
      last.t.push(w);
      last.raw.push(raw);
    }
  }
  return { clauses: clauses.filter((c) => c.t.length), steps };
}

interface Match {
  hit: Hit;
  start: number;
  end: number;
  negated: boolean;
  /** Read through a spelling fix. */
  fixed: boolean;
}

/** The user's own phrase → food links (learned from their corrections), keyed by `phraseKey`. */
export type Aliases = ReadonlyMap<string, string>;

function matchesIn({ t: tokens, raw, fixed }: Clause, aliases: Aliases | undefined, aliasWords: number): Match[] {
  const out: Match[] = [];
  for (let i = 0; i < tokens.length; ) {
    let found: Match | null = null;
    if (tokens[i] === "meal" && numOf(tokens[i + 1] ?? "") != null) {
      found = { hit: { kind: "meal", label: `Meal ${numOf(tokens[i + 1])}` }, start: i, end: i + 2, negated: false, fixed: false };
    }
    for (let n = Math.min(Math.max(MAX_WORDS, aliasWords), tokens.length - i); n > 0 && !found; n--) {
      const negated = NEGATIONS.has(tokens[i - 1] ?? "");
      // Learned phrases win over the catalog, matched as written first.
      const learned = aliases?.get(raw.slice(i, i + n).join(" "));
      if (learned) {
        found = { hit: { kind: "food", id: learned }, start: i, end: i + n, negated, fixed: false };
        break;
      }
      const p = tokens.slice(i, i + n).join(" ");
      const hit = aliases?.get(p) ? ({ kind: "food", id: aliases.get(p)! } as const) : PHRASES.get(p);
      if (hit) {
        let f = false;
        for (let j = i; j < i + n; j++) f ||= fixed.has(j);
        found = { hit, start: i, end: i + n, negated, fixed: f };
      }
    }
    if (found?.hit.kind === "food" && TAKES_SUFFIX.has(found.hit.id)) {
      const j = found.end + (tokens[found.end] === "ki" || tokens[found.end] === "ka" ? 1 : 0);
      if (DISH_SUFFIX.has(tokens[j])) found.end = j + 1;
    }
    if (found) {
      out.push(found);
      i = found.end;
    } else i++;
  }
  return out;
}

/** Quantity and unit written in a run of tokens; marks the tokens it used. */
function qtyIn(tokens: string[], from: number, to: number, used: Set<number>): { q: number | null; u: Unit | null } {
  let q: number | null = null;
  let u: Unit | null = null;
  let product = 1;
  let numbers = 0;
  let multiply = false;
  for (let i = from; i < to; i++) {
    if (used.has(i)) continue;
    const t = tokens[i];
    const n = numOf(t);
    if (n != null) {
      const prev = tokens[i - 1];
      // "2 1/2" → 2.5, but "a half" → 0.5
      if (q != null && n < 1 && numOf(prev) != null && prev !== "a" && prev !== "an") q += n;
      else q = n;
      product *= n;
      numbers++;
      used.add(i);
    } else if (UNIT_WORDS[t]) {
      u = UNIT_WORDS[t];
      used.add(i);
    } else if (MULTIPLY.has(t)) multiply = true;
  }
  if (multiply && numbers >= 2) q = product;
  if (u && q == null) q = 1;
  return { q, u };
}

/** "4 eggs omelette", "omelette with 3 eggs", "ande ki bhurji": one egg dish sized by the egg count, not eggs + dish. */
function eggDish(a: ParsedFood, aWritten: boolean, b: ParsedFood, bWritten: boolean): ParsedFood | null {
  const merge = (egg: ParsedFood, eggWritten: boolean, dish: ParsedFood): ParsedFood => ({
    ...dish,
    ...(eggWritten ? { q: egg.q, u: "egg" as const } : {}),
    text: `${a.text} ${b.text}`,
    conf: a.conf === "check" || b.conf === "check" ? "check" : "ok",
  });
  if (a.f === "egg" && NUTRI[b.f]?.s === "egg") return merge(a, aWritten, b);
  if (b.f === "egg" && NUTRI[a.f]?.s === "egg") return merge(b, bWritten, a);
  return null;
}

/**
 * Read a diary message. `mealStart` is the number of meals already saved for
 * the day, so unlabelled meals continue the numbering ("Meal 3").
 */
export function parseDiary(text: string, mealStart = 0, aliases?: Aliases): ParsedDiary {
  const { clauses, steps } = prepare(text.slice(0, 2000));
  let aliasWords = 0;
  for (const k of aliases?.keys() ?? []) aliasWords = Math.max(aliasWords, k.split(" ").length);
  const foods: ParsedFood[] = [];
  const acts: ParsedAct[] = [];
  const unknown: string[] = [];
  const labels: string[] = [];
  let label: string | null = null;
  const mealLabel = () => {
    for (let n = mealStart + labels.length + 1; !label; n++) if (!labels.includes(`Meal ${n}`)) label = `Meal ${n}`;
    if (!labels.includes(label)) labels.push(label);
    return label;
  };

  let lastFood: { clause: number; written: boolean } | null = null;

  for (const [ci, clause] of clauses.entries()) {
    const { t: tokens, raw, joined } = clause;
    const used = new Set<number>();
    // Durations and distances belong to the clause's activity.
    let minutes = 0;
    let km = 0;
    for (let i = 0; i + 1 < tokens.length; i++) {
      const n = numOf(tokens[i]);
      const next = tokens[i + 1];
      if (n == null || tokens[i] === "a") continue;
      if (TIME_WORDS[next]) minutes += n * TIME_WORDS[next];
      else if (KM_WORDS.has(next)) km += n;
      else continue;
      used.add(i).add(i + 1);
    }
    const ms = matchesIn(clause, aliases, aliasWords);
    for (const m of ms) for (let i = m.start; i < m.end; i++) used.add(i);
    ms.forEach((m, k) => {
      if (m.hit.kind === "meal") {
        if (m.hit.label) label = m.hit.label;
        else if (label && labels.includes(label)) label = null;
        return;
      }
      if (m.negated) return;
      const prevEnd = k ? ms[k - 1].end : 0;
      let qty = qtyIn(tokens, prevEnd, m.start, used);
      // A number after the item counts only for the clause's last item ("roti 2", "oats 60 g").
      if (qty.q == null && k === ms.length - 1) qty = qtyIn(tokens, m.end, tokens.length, used);
      const words = tokens.slice(m.start, m.end).join(" ");
      if (m.hit.kind === "food") {
        const food = NUTRI[m.hit.id] as (typeof NUTRI)[string] | undefined; // undefined for a learned outside food
        const q = qty.q ?? food?.d ?? 1;
        // Nothing written: the usual amount, else one serving (not one piece of a dish like tikka).
        const u = qty.u ?? (qty.q != null || !food ? null : food.d ? food.s : food.pc ? "serving" : null);
        // The span as written, so a correction can be learned against the user's own words.
        const item: ParsedFood = { f: m.hit.id, q: Math.round(q * 100) / 100, u, ml: mealLabel(), text: raw.slice(m.start, m.end).join(" "), conf: m.fixed ? "check" : "ok" };
        const written = qty.q != null;
        const prev = foods.at(-1);
        if (prev && lastFood && prev.ml === item.ml && (lastFood.clause === ci || (lastFood.clause === ci - 1 && joined))) {
          const merged = eggDish(prev, lastFood.written, item, written);
          if (merged) {
            foods[foods.length - 1] = merged;
            return;
          }
        }
        foods.push(item);
        lastFood = { clause: ci, written };
        return;
      }
      const a = ACTIVITIES[m.hit.id];
      if (a.rep) {
        acts.push({ a: m.hit.id, min: null, reps: qty.q != null ? Math.round(qty.q) : null, assumed: qty.q == null, text: words });
        return;
      }
      let min = minutes || (km && a.kmh ? Math.round((km / a.kmh) * 60) : 0);
      if (!min && m.hit.id === "walk" && steps) return; // "walked 8000 steps" is counted as steps
      const assumed = !min;
      min ||= a.min ?? 30;
      acts.push({ a: m.hit.id, min: Math.round(min), reps: null, assumed, text: words });
      minutes = 0;
      km = 0;
    });
    // Leftover words, grouped into phrases, for the user to fix and for training data.
    let run: string[] = [];
    const flush = () => {
      if (run.length) unknown.push(run.join(" "));
      run = [];
    };
    tokens.forEach((t, i) => {
      if (used.has(i) || STOP.has(t) || numOf(t) != null || UNIT_WORDS[t] || TIME_WORDS[t] || KM_WORDS.has(t) || t.length < 2) flush();
      else run.push(raw[i]); // as written, so a learned link matches the user's own spelling
    });
    flush();
  }
  return { foods, acts, steps, unknown: [...new Set(unknown)] };
}

/** A phrase as the parser tokenises it before spelling fixes: the key for learned links. */
export const phraseKey = (s: string) =>
  prepare(s.slice(0, 2000))
    .clauses.flatMap((c) => c.raw)
    .join(" ");

/** Corrections worth learning: phrases that really occur in the message, keyed, last answer wins. */
export function learnableLinks(text: string, links: { phrase: string; f: string }[]): { phrase: string; f: string }[] {
  const said = ` ${phraseKey(text)} `;
  const out = new Map<string, string>();
  for (const l of links) {
    const phrase = phraseKey(l.phrase);
    if (phrase && said.includes(` ${phrase} `)) out.set(phrase, l.f);
  }
  return [...out].map(([phrase, f]) => ({ phrase, f }));
}

/** Catalog foods that look like a phrase the parser did not know, best first. */
export function suggestFoods(phrase: string, n = 5): string[] {
  const ts = words(phrase)
    .split(" ")
    .filter((t) => t.length >= 3 && !STOP.has(t) && numOf(t) == null && !UNIT_WORDS[t]);
  if (!ts.length) return [];
  const like = (t: string, w: string) =>
    t === w ||
    (w.length >= 4 && t.length >= 4 && (w.startsWith(t) || t.startsWith(w))) ||
    (t.length >= 4 && (soundKey(t) === soundKey(w) || osa(t, w, 2) <= (t.length >= 7 ? 2 : 1)));
  return Object.entries(NUTRI)
    .map(([id, f]) => {
      const vocab = [...new Set([f.n, ...f.a, id].flatMap((p) => words(p).split(" ")))];
      return [id, ts.filter((t) => vocab.some((w) => like(t, w))).length / ts.length] as const;
    })
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id]) => id);
}

/** What is kept of a parse for training: the items read and the words not understood, nothing derivable. */
export const leanParse = (p: ParsedDiary) => ({
  items: p.foods.map(({ f, q, u, text, conf }) => ({ f, q, u, span: text, conf })),
  acts: p.acts.map(({ a, min, reps, text }) => ({ a, min, reps, span: text })),
  steps: p.steps,
  unknown: p.unknown,
});
