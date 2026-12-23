/**
 * Tournament sponsors: one list, used by the Home page section and the tournament page row.
 * Sponsors belong to one tournament (by slug, which never changes once created), so they
 * never appear on any other tournament.
 */

export type SponsorLevel =
  | "Co-host"
  | "Platinum"
  | "Diamond"
  | "Gold"
  | "Ruby"
  | "Silver"
  | "Bronze I"
  | "Bronze II"
  | "Bronze III";

export type Sponsor = {
  name: string;
  level: SponsorLevel;
  /** File in public/sponsors/, with its pixel size (reserves the space, so nothing shifts while it loads). */
  logo: { src: string; width: number; height: number };
  alt: string;
  /** Optional sponsor website. Without one the logo isn't a link. */
  url?: string;
  /** Small source files look soft when enlarged: never shown taller than this (px). */
  maxLogoHeight?: number;
};

/** The 27 Dec 2026 Nagarathar's Chess Championship (Chennai). */
export const SPONSORED_TOURNAMENT_SLUG = "nagarthar-s-chess-championship-mv6su84w";
export const SPONSORED_TOURNAMENT_DATE = "27 December 2026";

const NSNA_NAME = "Nagarathar Sangam of North America (NSNA)";
const NSNA_LOGO = { src: "/sponsors/nsna.png", width: 245, height: 253 };

type SponsorList = { coHost: Sponsor; sponsors: Sponsor[] };

const SPONSORS_BY_TOURNAMENT: Record<string, SponsorList> = {
  [SPONSORED_TOURNAMENT_SLUG]: {
    coHost: {
      name: NSNA_NAME,
      level: "Co-host",
      logo: NSNA_LOGO,
      alt: `${NSNA_NAME}, co-host`,
      maxLogoHeight: 110,
    },
    // Level order: shown in exactly this order everywhere.
    sponsors: [
      {
        name: NSNA_NAME,
        level: "Platinum",
        logo: NSNA_LOGO,
        alt: `${NSNA_NAME}, Platinum sponsor`,
        maxLogoHeight: 110,
      },
      {
        name: "Ultra Ready Mix Concrete",
        level: "Diamond",
        logo: { src: "/sponsors/ultra.png", width: 900, height: 425 },
        alt: "Ultra Ready Mix Concrete, Diamond sponsor",
      },
      {
        name: "VKV Travels",
        level: "Gold",
        logo: { src: "/sponsors/vkv-travels.png", width: 653, height: 233 },
        alt: "VKV Travels, Gold sponsor",
      },
      {
        name: "Thiruvengadam Catering Service",
        level: "Ruby",
        logo: { src: "/sponsors/thiruvengadam.png", width: 800, height: 983 },
        alt: "Thiruvengadam Catering Service, Ruby sponsor",
      },
      {
        name: "MPN",
        level: "Silver",
        logo: { src: "/sponsors/mpn.png", width: 354, height: 222 },
        alt: "MPN, Silver sponsor",
        maxLogoHeight: 110,
      },
      {
        name: "Murugan Builders",
        level: "Bronze I",
        logo: { src: "/sponsors/murugan-builders.png", width: 900, height: 316 },
        alt: "Murugan Builders, Bronze I sponsor",
      },
      {
        name: "Moon Staar",
        level: "Bronze II",
        logo: { src: "/sponsors/moon-staar.png", width: 900, height: 458 },
        alt: "Moon Staar, Bronze II sponsor",
      },
      {
        name: "Nandhu Airflow Engineering Company",
        level: "Bronze III",
        logo: { src: "/sponsors/nandhu-airflow.png", width: 333, height: 96 },
        alt: "Nandhu Airflow Engineering Company, Bronze III sponsor",
        // A wide, small file: 66px tall keeps it at most 229px wide on the Home page.
        maxLogoHeight: 66,
      },
    ],
  },
};

/** A tournament's co-host and sponsors (level order), or null if it has none. */
export function sponsorsFor(slug: string): SponsorList | null {
  return SPONSORS_BY_TOURNAMENT[slug] ?? null;
}

/** Link attributes for a sponsor with a website: new tab, marked as a sponsored link. */
export function sponsorLinkProps(url: string) {
  return { href: url, target: "_blank", rel: "noopener noreferrer sponsored" } as const;
}
