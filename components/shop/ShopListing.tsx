"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { emptyFilters, parseFilters, type Filters } from "@/lib/filters";
import { listShop, type ShopItem } from "@/lib/shopListing";
import { GOAL_BY_SLUG } from "@/lib/taxonomy";
import type { GoalSlug } from "@/lib/types";
import { ShopShell } from "./ShopShell";

interface Props {
  /** Every product of this listing. */
  items: ShopItem[];
  showForms: boolean;
}

const useUrlFilters = (): Filters => {
  const sp = useSearchParams();
  return useMemo(() => parseFilters(Object.fromEntries(sp.entries())), [sp]);
};

function Listing({ items, showForms, filters }: Props & { filters: Filters }) {
  const { results, facets, labels } = useMemo(() => listShop(items, filters), [items, filters]);
  const pageCount = Math.max(1, Math.ceil(results.length / filters.per));
  const page = Math.min(filters.page, pageCount);
  return (
    <ShopShell
      filters={{ ...filters, page }}
      facets={facets}
      results={results.slice((page - 1) * filters.per, page * filters.per)}
      total={results.length}
      pageCount={pageCount}
      labels={labels}
      showForms={showForms}
    />
  );
}

/**
 * The listing as the URL asks for it. Reads the URL, so it must sit inside <Suspense> with
 * <ShopListingDefault> as the fallback: the prerendered (cacheable) HTML then holds the
 * unfiltered first page, and the browser swaps in the filtered view on load.
 */
export function ShopListing(props: Props) {
  return <Listing {...props} filters={useUrlFilters()} />;
}

/** The unfiltered listing: what the prerendered page shows before the URL is read. */
export function ShopListingDefault(props: Props) {
  return <Listing {...props} filters={emptyFilters()} />;
}

/** /shop?goal=sleep keeps the goal's name as its heading, as when it was rendered on the server. */
export function ShopHeading({ title, intro }: { title: string; intro: string }) {
  const f = useUrlFilters();
  const goal = f.goal.length === 1 ? GOAL_BY_SLUG[f.goal[0] as GoalSlug] : null;
  return goal ? (
    <ShopHeadingView title={goal.name} intro={`${goal.ingredients}. The short list we’d choose ourselves — filter by form, diet or format.`} />
  ) : (
    <ShopHeadingView title={title} intro={intro} />
  );
}

export function ShopHeadingView({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="flex flex-col gap-[18px]">
      <h1 className="m-0 font-display text-[60px] font-medium leading-[.85] lg:text-[clamp(88px,9vw,148px)] lg:leading-[.82] lg:tracking-[-.02em]">{title}</h1>
      <p className="m-0 hidden max-w-[560px] text-[19px] leading-normal lg:block">{intro}</p>
    </div>
  );
}
