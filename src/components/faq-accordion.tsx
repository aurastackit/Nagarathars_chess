import type { ReactNode } from "react";

/**
 * FAQ as an accordion built on native <details>/<summary>: opens and closes
 * without JavaScript, works with Enter/Space, and screen readers announce each
 * question as an expandable control. The first answer starts open. Answers stay
 * in the page, so the FAQPage JSON-LD still matches what's shown. An answer may
 * carry inline markup (e.g. a no-wrap span), so it's a ReactNode.
 */
export function FaqAccordion({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className="max-w-3xl divide-y divide-border rounded-lg border border-border bg-card">
      {items.map((f, i) => (
        <details key={f.q} open={i === 0} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-charcoal [&::-webkit-details-marker]:hidden">
            <h3 className="h3 text-foreground">{f.q}</h3>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className="h-5 w-5 flex-none text-foreground/50 transition-transform group-open:rotate-180 motion-reduce:transition-none"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <p className="text-small px-5 pb-5 text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
