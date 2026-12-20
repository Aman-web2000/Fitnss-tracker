import "server-only";
import { verifyExternal, type ExtFood } from "@/domain/nutrition";
import { saveExternalFoods } from "./commands";

/*
 * Outside nutrition data from Open Food Facts (free, open, no key). Only the
 * search phrase is sent: no user id, email or other personal detail.
 */
const SEARCH = "https://search.openfoodfacts.org/search";
const FIELDS = "code,product_name,brands,serving_quantity,nutriments";

export interface ExtResult extends ExtFood {
  /** `x:<id>` ref of the cached row; the only thing the client sends back. */
  ref: string;
}

/** Search, keep only products that pass `verifyExternal`, cache them, return up to `n`. */
export async function searchExternalFoods(q: string, n = 5): Promise<ExtResult[]> {
  const url = `${SEARCH}?${new URLSearchParams({ q, page_size: "20", fields: FIELDS })}`;
  const res = await fetch(url, { headers: { "User-Agent": "PPLFitness/1.0" }, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`Open Food Facts search ${res.status}`);
  const body: unknown = await res.json();
  const hits = body && typeof body === "object" && Array.isArray((body as { hits?: unknown }).hits) ? (body as { hits: unknown[] }).hits : [];
  const seen = new Set<string>();
  const ok = hits
    .map(verifyExternal)
    .filter((x): x is NonNullable<typeof x> => !!x && !seen.has(x.code) && !!seen.add(x.code))
    .slice(0, n);
  const refs = await saveExternalFoods("off", ok);
  return ok.map(({ code: _code, ...x }, i) => ({ ...x, ref: refs[i] }));
}
