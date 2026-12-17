// Shop listing logic shared by the server (to build the page) and the browser (to filter it).
// Listing pages are prerendered with every product of their category / goal / brand; filters,
// sort and paging are then applied in the browser from the URL, so the page itself stays
// cacheable. Must stay free of server-only imports (lib/catalog bundles the whole catalogue).
import { FILTER_KEYS, matches, sortProducts, type FilterKey, type Filterable, type Filters } from "./filters";
import { GOAL_BY_SLUG } from "./taxonomy";
import type { CardProduct, GoalSlug } from "./types";

/** One product as the listing needs it: what its card shows, what filters test, and its rank. */
export type ShopItem = CardProduct & Filterable & { brandName: string | null; rank: number };

export interface Facet {
  value: string;
  label: string;
  count: number;
}

export function listShop(items: ShopItem[], f: Filters) {
  const results = sortProducts(
    items.filter((p) => matches(p, f)),
    f.sort,
    (p) => p.rank,
  );

  const brandName = new Map(items.filter((p) => p.brandSlug && p.brandName).map((p) => [p.brandSlug!, p.brandName!]));
  const label = (key: FilterKey, v: string) => (key === "goal" ? (GOAL_BY_SLUG[v as GoalSlug]?.name ?? v) : key === "brand" ? (brandName.get(v) ?? v) : v);

  // Facet counts respect every other active filter, so numbers stay honest.
  const values: Record<FilterKey, (p: ShopItem) => (string | null)[]> = {
    goal: (p) => p.goals,
    brand: (p) => [p.brandSlug],
    form: (p) => [p.form],
    diet: (p) => p.dietary,
    format: (p) => [p.format],
  };
  const byCount = (a: Facet, b: Facet) => b.count - a.count || a.label.localeCompare(b.label);
  const facet = (key: FilterKey): Facet[] => {
    const counts = new Map<string, number>();
    for (const p of items) if (matches(p, f, key)) for (const v of values[key](p)) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    // keep selected values visible even at zero
    for (const v of f[key]) if (!counts.has(v)) counts.set(v, 0);
    return [...counts.entries()].map(([value, count]) => ({ value, label: label(key, value), count })).sort(byCount);
  };
  const facets = Object.fromEntries(FILTER_KEYS.map((k) => [k, facet(k)])) as Record<FilterKey, Facet[]>;

  const labels: Record<string, string> = {};
  for (const k of FILTER_KEYS) for (const v of f[k]) labels[`${k}:${v}`] = label(k, v);

  return { results, facets, labels };
}
