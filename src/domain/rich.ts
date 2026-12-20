/**
 * Tiny rich-text format for coaching messages: plain strings plus bold runs.
 * Keeps domain logic free of HTML/JSX while letting the UI emphasise numbers.
 */
export type Rich = (string | { b: string })[];

export const richToText = (r: Rich) => r.map((s) => (typeof s === "string" ? s : s.b)).join("");

/** v1 rendered messages as HTML strings; used by parity tests. */
export const richToHtml = (r: Rich) => r.map((s) => (typeof s === "string" ? s : "<b>" + s.b + "</b>")).join("");
