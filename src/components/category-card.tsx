import type { AgeCategoryValue } from "@/lib/age-category";
import { AGE_CATEGORY_ILLUSTRATIONS } from "@/components/illustrations/age-categories";

/**
 * One home-page age division: the category's chess-piece artwork (4:3), then,
 * centred, the division name, age range, who it's for, a thin divider and the
 * description.
 *
 * Put three in a `lg:grid-cols-3 lg:gap-y-0` grid: from lg each card spans
 * five shared rows (subgrid), so titles, ages, subtitles and dividers line up
 * across the row and the cards are equal height. Below lg they stack.
 */
export function CategoryCard({
  category,
  title,
  age,
  subtitle,
  body,
}: {
  category: AgeCategoryValue;
  title: string;
  age: string;
  subtitle: string;
  body: string;
}) {
  const Illustration = AGE_CATEGORY_ILLUSTRATIONS[category];

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-gold-ink/50 bg-background text-center shadow-sm lg:row-span-5 lg:grid lg:grid-rows-subgrid lg:gap-y-0">
      <Illustration />
      {/* 24px keeps "Open / Senior Division" on one line in a desktop column. */}
      <h3 className="px-5 pt-5 font-display text-2xl font-bold text-charcoal md:px-6 md:pt-6">
        {title}
      </h3>
      <p className="mt-2 px-5 text-sm font-semibold tabular-nums tracking-wider text-gold-ink md:px-6">
        {age}
      </p>
      <p className="mt-2 px-5 text-base font-semibold text-charcoal md:px-6">{subtitle}</p>
      <div className="px-5 pb-5 md:px-6 md:pb-6">
        {/* Same divider as the Getting Started cards (StepCard). */}
        <div aria-hidden="true" className="my-4 h-px bg-gold/30" />
        <p className="text-[15px] leading-[1.6] text-muted">{body}</p>
      </div>
    </article>
  );
}
