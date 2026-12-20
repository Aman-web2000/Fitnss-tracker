/**
 * Loads the original v1 single-file app's logic into an isolated VM so tests
 * can call its functions and compare outputs with the TypeScript port.
 * The DOM, storage and boot code are stubbed or skipped; the clock is fixed.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface V1 {
  setS(state: any): void;
  targets(): any;
  plannedType(ds: string): string;
  suggest(slot: any, opt: any, ds: string): any;
  dayPlan(wd: number, type: string, office: boolean): any;
  weightStats(): any;
  deloadWeeks(): number;
  shoppingList(): string;
  PLAN: any;
  DEF_SET: any;
  DEF_PROFILE: any;
}

export function loadV1(fixedNow: Date): V1 {
  const html = fs.readFileSync(path.join(__dirname, "../fixtures/v1-reference.html"), "utf8");
  const start = html.indexOf("<script>\n{") + "<script>\n{".length;
  const end = html.indexOf("/* ---------- boot ---------- */");
  if (start < 20 || end < start) throw new Error("v1 reference layout changed");
  const body = html.slice(start, end);

  const FIXED = fixedNow.getTime();
  const RealDate = Date;
  class FixedDate extends RealDate {
    constructor(...args: any[]) {
      if (args.length === 0) super(FIXED);
      else super(...(args as [any]));
    }
    static now() {
      return FIXED;
    }
  }
  const noop = () => {};
  const ctx = vm.createContext({
    Date: FixedDate,
    structuredClone,
    console,
    Intl,
    setTimeout: noop,
    clearTimeout: noop,
    setInterval: noop,
    clearInterval: noop,
    navigator: {},
    localStorage: { getItem: () => null, setItem: noop },
    location: { hash: "" },
    document: { addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    window: { addEventListener: noop },
    history: { replaceState: noop },
  });
  const harness = `
    globalThis.__v1 = {
      setS(x){ S = x; },
      targets, plannedType, suggest, dayPlan, weightStats, deloadWeeks, shoppingList,
      PLAN, DEF_SET, DEF_PROFILE,
    };`;
  vm.runInContext("{" + body + harness + "}", ctx, { filename: "v1-reference.js" });
  return (ctx as any).__v1 as V1;
}

/** Deep copy out of the VM realm so `toEqual` compares plain data. */
export const plain = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Deterministic PRNG (mulberry32) so failures are reproducible. */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)],
    chance: (p: number) => next() < p,
  };
}
