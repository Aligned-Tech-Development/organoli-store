"use client";

import Link from "@/components/Link";
import { useState } from "react";
import { Reveal } from "@/components/motion";
import { goalHref } from "@/content/seo";
import { pad2 } from "@/lib/format";
import { PackShelf } from "@/components/ProductImage";
import type { ProductImage } from "@/lib/types";

// Light tones only: pack shots are multiplied onto the background.
const TONES = ["bg-mint-100", "bg-paper-shade", "bg-slate-100"];

export interface GoalRow {
  slug: string;
  name: string;
  ingredients: string;
  covers: ProductImage[];
  count: number;
}

export function GoalIndex({ goals }: { goals: GoalRow[] }) {
  const [active, setActive] = useState(0);
  const g = goals[active];
  return (
    <section id="shop-by-goal" className="scroll-mt-20 pb-2 pt-9 lg:px-12 lg:py-[120px]" aria-labelledby="goal-title">
      {/* Mobile: snap rail */}
      <div className="flex flex-col gap-4 lg:hidden">
        <div className="flex items-baseline justify-between px-4">
          <h2 className="m-0 font-display text-[38px] font-medium leading-[.95]">Shop by health goal</h2>
          <Link href="/shop" className="flex-none text-[11px] font-semibold uppercase leading-none tracking-[.14em]">
            All →
          </Link>
        </div>
        <div className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4">
          {goals.map((x, i) => (
            <Link key={x.slug} href={goalHref(x.slug)} className="flex w-[148px] flex-none snap-start flex-col gap-2 text-ink">
              <span className={`relative flex aspect-[4/5] flex-col justify-between overflow-hidden p-2.5 ${TONES[i % 3]}`}>
                <span className="relative z-10 font-display text-[22px] font-medium leading-none">{x.name}</span>
                <PackShelf images={x.covers} max={2} sizes="70px" className="absolute inset-x-3 bottom-3 top-[34%]" />
              </span>
              <span className="text-[10.5px] font-medium uppercase leading-[1.3] tracking-[.08em] text-slate-text">{x.ingredients}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Desktop: typographic index */}
      <div className="hidden lg:block">
        <Reveal className="mb-14 grid grid-cols-[5fr_7fr] items-end gap-14">
          <div className="flex flex-col gap-5">
            <span className="eyebrow">Shop by health goal</span>
            <h2 id="goal-title" className="m-0 font-display text-[76px] font-medium leading-[.92] tracking-[-.01em]">
              Start with what you need, not what it’s called.
            </h2>
          </div>
          <p className="m-0 max-w-[520px] justify-self-end text-lg leading-[1.55]">No terminology required. Pick a goal and we show the short list — the forms, doses and brands we’d choose ourselves.</p>
        </Reveal>
        <div className="grid grid-cols-[5fr_7fr] items-start gap-14">
          <div className="sticky top-[calc(var(--hdr,0px)+24px)] flex flex-col transition-[top] duration-300 gap-[18px]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-paper-shade">
              {goals.map((x, i) => (
                <div
                  key={x.slug}
                  aria-hidden={i !== active}
                  className={`absolute inset-0 transition-[opacity,transform] duration-[500ms,1200ms] ease-[ease,cubic-bezier(.2,.7,.2,1)] ${TONES[i % 3]}`}
                  style={{ opacity: i === active ? 1 : 0, transform: i === active ? "scale(1)" : "scale(1.04)" }}
                >
                  <PackShelf images={x.covers} sizes="(min-width:1024px) 14vw, 1px" className="absolute inset-x-[8%] bottom-[12%] top-[18%]" />
                </div>
              ))}
            </div>
            <div className="flex items-start justify-between gap-5">
              <div className="flex flex-col gap-1.5">
                <span className="font-display text-[30px] font-medium leading-none">{g.name}</span>
                <span className="text-[11.5px] font-medium uppercase leading-[1.4] tracking-[.1em] text-slate-text">{g.ingredients}</span>
              </div>
              <Link href={goalHref(g.slug)} className="inline-flex h-11 flex-none items-center rounded-sm border border-ink px-[18px] text-xs font-semibold uppercase leading-none tracking-[.14em] text-ink transition-colors hover:bg-ink hover:text-paper">
                Shop {g.count} →
              </Link>
            </div>
          </div>
          <div className="flex flex-col border-t border-ink">
            {goals.map((x, i) => {
              const on = i === active;
              return (
                <Link
                  key={x.slug}
                  href={goalHref(x.slug)}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="grid grid-cols-[36px_minmax(0,1fr)_minmax(0,170px)_44px_32px] items-center gap-4 border-b border-hairline py-[18px] text-ink"
                >
                  <span className="text-[13px] font-medium leading-none tabular-nums text-slate-text">{pad2(i + 1)}</span>
                  <span
                    className="min-w-0 whitespace-nowrap font-display text-[clamp(30px,3vw,44px)] font-medium leading-none tracking-[-.01em] transition-[transform,color] duration-[350ms] ease-out"
                    style={{ transform: on ? "translateX(14px)" : "none", color: on ? "#24343A" : "#4E6870" }}
                  >
                    {x.name}
                  </span>
                  <span className="text-[11.5px] font-medium uppercase leading-[1.4] tracking-[.1em] text-slate-text">{x.ingredients}</span>
                  <span className="text-right text-sm font-medium leading-none tabular-nums text-slate-text">{x.count}</span>
                  <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full text-base font-medium leading-none transition-colors duration-300" style={{ background: on ? "#7FB9A1" : "transparent" }}>
                    →
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
