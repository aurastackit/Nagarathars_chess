/**
 * External results (chess-results.com) for a tournament, one link per category. Shown on
 * that tournament's page in every state, so they belong to one tournament by slug (which
 * never changes once created) and never appear on any other.
 */

export type ResultLink = { label: string; url: string };

/** The 27 Dec 2026 Nagarathar's Chess Championship (Chennai). */
const DEC_2026_SLUG = "nagarthar-s-chess-championship-mv6su84w";

const RESULT_LINKS_BY_TOURNAMENT: Record<string, ResultLink[]> = {
  [DEC_2026_SLUG]: [
    { label: "Under-11", url: "https://s1.chess-results.com/tnr1572191.aspx?lan=1&SNode=S0" },
    { label: "Under-19", url: "https://s2.chess-results.com/tnr1572190.aspx?lan=1&SNode=S0" },
    { label: "Above-19", url: "https://s1.chess-results.com/tnr1572192.aspx?lan=1&SNode=S0" },
  ],
};

/** A tournament's result links (in category order), or null if it has none. */
export function resultLinksFor(slug: string): ResultLink[] | null {
  return RESULT_LINKS_BY_TOURNAMENT[slug] ?? null;
}
