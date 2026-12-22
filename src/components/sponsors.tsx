import Image from "next/image";
import { Section } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { sponsorLinkProps, sponsorsFor, type Sponsor, type SponsorLevel } from "@/data/sponsors";

type SponsorList = NonNullable<ReturnType<typeof sponsorsFor>>;

const LEVEL_LABEL = "text-xs font-semibold uppercase tracking-[0.15em] text-gold-ink";

/**
 * A logo in a fixed-height area: shown whole (object-contain, centred), never stretched or
 * cropped, and the area's height is reserved so nothing shifts while it loads. The image
 * itself is capped at the sponsor's maxLogoHeight, with white space around it.
 */
function SponsorLogo({ sponsor, areaHeight }: { sponsor: Sponsor; areaHeight: number }) {
  const height = Math.min(areaHeight, sponsor.maxLogoHeight ?? areaHeight);
  // The logo's width at that height: the image never needs to be wider.
  const width = Math.ceil((height * sponsor.logo.width) / sponsor.logo.height);
  const logo = (
    <span className="relative mx-auto block w-full" style={{ height, maxWidth: width }}>
      <Image
        src={sponsor.logo.src}
        alt={sponsor.alt}
        fill
        sizes={`${width}px`}
        className="object-contain"
      />
    </span>
  );
  return (
    <div className="flex w-full items-center justify-center" style={{ height: areaHeight }}>
      {sponsor.url ? (
        <a {...sponsorLinkProps(sponsor.url)} className="block w-full">
          {logo}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        logo
      )}
    </div>
  );
}

// Home page tiers, in level order. Tiers without a sponsor aren't shown.
const TIERS: {
  levels: SponsorLevel[];
  areaHeight: number;
  list: string;
  item: string;
}[] = [
  // Large: full width on phones, two side by side from sm.
  { levels: ["Platinum", "Diamond"], areaHeight: 130, list: "grid gap-4 sm:grid-cols-2 sm:gap-6", item: "" },
  // Medium and small: two per row on phones (a lone last box is centred), three per row from md.
  {
    levels: ["Gold", "Ruby", "Silver"],
    areaHeight: 100,
    list: "flex flex-wrap justify-center gap-4 sm:gap-6",
    item: "w-[calc(50%-0.5rem)] sm:w-[calc(50%-0.75rem)] md:w-[calc((100%-3rem)/3)]",
  },
  {
    levels: ["Bronze I", "Bronze II", "Bronze III"],
    areaHeight: 80,
    list: "flex flex-wrap justify-center gap-4 sm:gap-6",
    item: "w-[calc(50%-0.5rem)] sm:w-[calc(50%-0.75rem)] md:w-[calc((100%-3rem)/3)]",
  },
];

/** Home page: co-host strip, then the sponsor boxes by level. */
export function SponsorsSection({
  list,
  date,
  className,
}: {
  list: SponsorList;
  date: string;
  className: string;
}) {
  return (
    <Section
      eyebrow="OUR SPONSORS"
      title="Proudly Supported By"
      subtitle={`Thank you to the sponsors who make the Nagarathar's Chess Championship on ${date} possible.`}
      className={className}
    >
      <Reveal className="mt-10">
        <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-white px-5 py-4 text-center shadow-sm sm:flex-row sm:justify-center sm:gap-6">
          <p className={LEVEL_LABEL}>Co-hosted by</p>
          <div className="w-[72px] flex-none">
            <SponsorLogo sponsor={list.coHost} areaHeight={72} />
          </div>
          {/* The logo already shows the short form, so it's left off the name here. */}
          <p className="font-semibold text-charcoal">{list.coHost.name.replace(/\s*\([A-Z]+\)$/, "")}</p>
        </div>
      </Reveal>

      {TIERS.map((tier) => {
        const sponsors = list.sponsors.filter((s) => tier.levels.includes(s.level));
        if (sponsors.length === 0) return null;
        return (
          <Reveal key={tier.levels[0]} className="mt-4 sm:mt-6">
            <ul className={tier.list}>
              {sponsors.map((s) => (
                <li
                  key={s.level}
                  className={`flex flex-col items-center rounded-lg border border-border bg-white px-4 py-5 text-center shadow-sm sm:px-6 sm:py-6 ${tier.item}`}
                >
                  <p className={LEVEL_LABEL}>{s.level}</p>
                  <div className="mt-4 w-full">
                    <SponsorLogo sponsor={s} areaHeight={tier.areaHeight} />
                  </div>
                  <p className="mt-4 text-sm text-muted">{s.name}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        );
      })}
    </Section>
  );
}

/** Tournament page: a compact row of every sponsor logo, in level order. Nothing for other tournaments. */
export function TournamentSponsors({ slug }: { slug: string }) {
  const list = sponsorsFor(slug);
  if (!list) return null;
  return (
    <section className="mt-10">
      <h2 className="h3 text-charcoal">Our Sponsors</h2>
      {/* Three per row on phones (a short last row is centred), four per row from sm. Eight in
          one row would squeeze the wide logos to about 28px tall in the 864px column. */}
      <ul className="mt-4 flex flex-wrap justify-center gap-3">
        {list.sponsors.map((s) => (
          <li
            key={s.level}
            className="flex w-[calc((100%-1.5rem)/3)] flex-col items-center rounded-lg border border-border bg-white px-2 py-3 text-center shadow-sm sm:w-[calc((100%-2.25rem)/4)]"
          >
            <SponsorLogo sponsor={s} areaHeight={48} />
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-gold-ink">{s.level}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
