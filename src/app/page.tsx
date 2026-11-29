import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { LinkButton, Card, Badge, Section, EmptyState } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { CountUp } from "@/components/count-up";
import { getNextTournament } from "@/lib/next-tournament";
import { timeUntilEndOfDayIST } from "@/lib/countdown-format";
import { LISTED_STATUSES, SEATS_TAKEN_COUNT } from "@/lib/tournament-status";
import { todayIST } from "@/lib/datetime";
import { getTournamentStats } from "@/lib/tournament-stats";
import { TournamentCard } from "@/components/tournament-card";
import { FeaturedTournamentCard } from "@/components/featured-tournament-card";
import { FaqAccordion } from "@/components/faq-accordion";
import { getHallOfChampions } from "@/lib/hall-of-champions";
import { ClassWaitlistForm } from "@/components/class-waitlist-form";
import { HERO_MOMENT_PHOTO } from "@/lib/featured-photos";
import { getGallery } from "@/lib/gallery";
import { CTA_PHOTO } from "@/lib/stock-photos";
import { KnightIcon, PawnIcon, RookIcon, TrophyIcon } from "@/components/icons/chess-pieces";
import { CategoryCard } from "@/components/category-card";
import { AGE_CATEGORIES, type AgeCategoryValue } from "@/lib/age-category";
import { HomeHero } from "@/components/hero/home-hero";
import { VignetteCard } from "@/components/illustrations/vignettes/vignette-card";
import { BrowseVignette } from "@/components/illustrations/how-it-works/browse-vignette";
import { RegisterVignette } from "@/components/illustrations/how-it-works/register-vignette";
import { PlayVignette } from "@/components/illustrations/how-it-works/play-vignette";
import {
  FocusVignette,
  PlanningVignette,
  PatienceVignette,
  ResilienceVignette,
} from "@/components/illustrations/why-chess";
import { DrawUnderline } from "@/components/draw-underline";
import { ScrollMotion } from "@/components/scroll-motion";
import { pageMetadata } from "@/lib/seo";
import { CLASSES_ENABLED } from "@/lib/features";
import { faqJsonLd } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/json-ld";
import { FAQS } from "@/data/faqs";
import { EmptyTournaments } from "@/components/illustrations/empty-states";

// Static, regenerated at most every minute or on demand after an admin
// change (lib/revalidate-public).
// Rendered on every request: seat counts and tournament status must be current,
// and Amplify Hosting never regenerates static snapshots (they only change on
// deploy). The queries below run in parallel, so this costs one database round trip.
export const dynamic = "force-dynamic";

export const metadata = CLASSES_ENABLED
  ? pageMetadata({
      title: "Chess Tournaments & Classes in Chennai | Nagarathar's Chess",
      description:
        "Regional chess tournaments for the Nagarathar community. Open to every skill level, no rating needed. Most events are free to enter.",
      path: "/",
    })
  : pageMetadata({
      title: "Free Chess Tournaments in Chennai | Nagarathar's Chess",
      description:
        "Regional chess tournaments for the Nagarathar community. Open to every skill level, no rating needed. Most events are free to enter.",
      path: "/",
    });

function ViewAll({ href }: { href: string }) {
  return (
    <Link href={href} className="text-sm font-semibold text-gold-ink hover:underline">
      View all &rarr;
    </Link>
  );
}

const PROMISES = [
  {
    title: "Open to All",
    body: "Unrated beginners and seasoned players welcome, from Under-11 to Senior.",
  },
  {
    title: "Fair & Verified",
    body: "Age-based brackets, and every registration checked before confirmation.",
  },
  {
    title: "Free to Enter",
    body: "Most events cost nothing to join.",
  },
  {
    title: "Community-Led",
    body: "Run by local volunteers at venues close to home.",
  },
];

const STEPS = [
  {
    Vignette: BrowseVignette,
    title: "Explore the Circuit",
    lead: "Dates, venues, formats and fees, all upfront.",
  },
  {
    Vignette: RegisterVignette,
    title: "Register in Minutes",
    lead: "Open to all. No rating or experience required.",
  },
  {
    Vignette: PlayVignette,
    title: "Compete & Advance",
    lead: "Play, learn and improve with every game.",
  },
];

// Marketing names for the age categories. The registration form, admin, emails
// and ID cards keep the AGE_CATEGORIES labels.
const CATEGORY_COPY: Record<AgeCategoryValue, { kicker: string; title: string; body: string }> = {
  under_11: {
    kicker: "Ages 5–10",
    title: "Under-11",
    body: "A friendly first step into competitive chess.",
  },
  "11_to_18": {
    kicker: "Ages 11–18",
    title: "Under-19",
    body: "For school players ready to test their skills.",
  },
  above_19: {
    kicker: "Ages 19 & above",
    title: "Open / Senior",
    body: "For adults of every level, from first-timers to club players.",
  },
};

const BENEFITS = [
  {
    Vignette: FocusVignette,
    title: "Focus",
    body: "Stay sharp and shut out distractions.",
  },
  {
    Vignette: PlanningVignette,
    title: "Foresight",
    body: "Think several moves ahead before you act.",
  },
  {
    Vignette: PatienceVignette,
    title: "Composure",
    body: "Make clear decisions under the clock.",
  },
  {
    Vignette: ResilienceVignette,
    title: "Resilience",
    body: "Learn from every loss and come back stronger.",
  },
];

const LEVEL_INFO: Record<string, { label: string; body: string }> = {
  beginner: {
    label: "Beginner",
    body: "Piece movement, basic tactics, opening principles, and the rules of the game.",
  },
  intermediate: {
    label: "Intermediate",
    body: "Deeper tactics, middle-game strategy, endgame technique, and opening theory.",
  },
  advanced: {
    label: "Advanced",
    body: "Database-driven preparation, complex endgames, and tournament-ready coaching.",
  },
};
const LEVEL_ORDER = ["beginner", "intermediate", "advanced"];

export default async function HomePage() {
  // All in parallel: each query is a full round trip to the database.
  const [tournaments, allClasses, allPublished, curatedGallery, nextTournament, hallOfChampions] =
    await Promise.all([
      prisma.tournament.findMany({
        // Only tournaments that haven't ended: a past one never shows as "upcoming".
        where: { status: "published", endDate: { gte: todayIST() } },
        orderBy: { startDate: "asc" },
        take: 3,
        include: SEATS_TAKEN_COUNT,
      }),
      // No class data on public pages while classes are coming soon (lib/features).
      CLASSES_ENABLED
        ? prisma.classProgram.findMany({ orderBy: { createdAt: "asc" } })
        : Promise.resolve([]),
      // Stats count every listed tournament (lib/tournament-stats leaves out test events).
      prisma.tournament.findMany({ where: { status: { in: LISTED_STATUSES } } }),
      getGallery({ take: 6 }),
      getNextTournament(),
      getHallOfChampions(),
    ]);
  const nextTournamentTimeLeft = nextTournament
    ? timeUntilEndOfDayIST(nextTournament.registrationDeadline)
    : null;

  const classes = allClasses.slice(0, 3);
  const tournamentStats = getTournamentStats(allPublished);
  // Same figures as the About page (lib/tournament-stats).
  const stats = [
    { Icon: KnightIcon, label: "Tournaments hosted", value: tournamentStats.hosted },
    { Icon: RookIcon, label: "Cities reached", value: tournamentStats.cities },
    ...(CLASSES_ENABLED
      ? [{ Icon: PawnIcon, label: "Class programs offered", value: allClasses.length }]
      : []),
    { Icon: TrophyIcon, label: "Tournaments completed", value: tournamentStats.completed },
  ];

  const realGalleryItems = curatedGallery.items
    .filter((p) => p.mediaType !== "VIDEO")
    .map((p) => ({
      id: p.id,
      src: p.url,
      title: p.caption ?? "Nagarathar's Chess Championship",
    }));

  const levelGroups = LEVEL_ORDER.map((level) => ({
    level,
    info: LEVEL_INFO[level],
    count: allClasses.filter((c) => c.level === level).length,
  }));

  // Light sections alternate ivory / card so neighbours never blend into one
  // band; sections that don't render (no gallery, no videos) don't take a turn.
  // Every section after the first is far below the fold, so it defers its
  // rendering work until it's near the viewport (.defer-render in globals.css).
  let band = 0;
  const nextBand = () => {
    const tone = band % 2 === 0 ? "bg-background" : "bg-card";
    return band++ === 0 ? tone : `${tone} defer-render`;
  };

  return (
    <main>
      <HomeHero nextTournament={nextTournament} timeLeft={nextTournamentTimeLeft} />

      {/* Scoreboard overlapping the hero's bottom edge: each tile's content rises
          in one after another (CSS only, skipped under reduced motion) and the
          figures count up when they scroll into view. */}
      <section className="relative z-10 -mt-8 lg:-mt-12">
        <div className="mx-auto max-w-6xl px-4">
          <div
            className={`grid gap-px overflow-hidden rounded-lg bg-border shadow-md ring-1 ring-border ${stats.length === 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-3"}`}
          >
            {stats.map((s, i) => (
              <div key={s.label} className="bg-card px-4 py-6 sm:py-8">
                <div
                  className="animate-fade-up flex flex-col items-center text-center"
                  style={{ animationDelay: `${200 + i * 100}ms` }}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-charcoal text-gold">
                    <s.Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-display text-4xl font-bold leading-none tabular-nums text-charcoal sm:text-5xl">
                    <CountUp value={s.value} />
                  </p>
                  <p className="text-small mt-2 text-muted">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Section
        eyebrow="GETTING STARTED"
        title={<DrawUnderline>Your Journey Begins Here</DrawUnderline>}
        subtitle="Three steps. Zero barriers. One board."
        align="left"
        className={nextBand()}
      >
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <VignetteCard
              key={s.title}
              kicker={String(i + 1).padStart(2, "0")}
              title={s.title}
              lead={s.lead}
              vignette={<s.Vignette />}
            />
          ))}
        </div>
      </Section>

      <Section
        title="Upcoming tournaments"
        align="left"
        action={<ViewAll href="/tournaments" />}
        className={nextBand()}
      >
        {tournaments.length === 0 ? (
          <EmptyState
            icon={<EmptyTournaments className="h-16 w-16" />}
            message="No tournaments published yet — check back soon."
          />
        ) : tournaments.length === 1 ? (
          // A single upcoming tournament gets the full width instead of one small card.
          <FeaturedTournamentCard
            tournament={tournaments[0]}
            timeLeft={timeUntilEndOfDayIST(tournaments[0].registrationDeadline)}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((t) => (
              <TournamentCard key={t.id} tournament={t} />
            ))}
          </div>
        )}
      </Section>

      {CLASSES_ENABLED && (
        <>
          <Section
            title="Programs by level"
            subtitle="A structured path from your first game to tournament-ready play."
            align="left"
            className={nextBand()}
          >
            <div className="grid gap-6 sm:grid-cols-3">
              {levelGroups.map((g, i) => (
                <div
                  key={g.level}
                  className="rounded-lg border border-border bg-card p-6 shadow-sm"
                >
                  <Badge tone={i === 1 ? "gold-ink" : "charcoal"}>{g.info.label}</Badge>
                  <p className="text-small mt-3 text-muted">{g.info.body}</p>
                  {g.count > 0 ? (
                    <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
                      {g.count} program{g.count === 1 ? "" : "s"} available
                    </p>
                  ) : (
                    <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
                      Coming soon
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Section>

          <Section
            title="Online tutoring & classes"
            align="left"
            action={<ViewAll href="/classes" />}
            className={nextBand()}
          >
            {classes.length === 0 ? (
              <ClassWaitlistForm />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {classes.map((c) => (
                  <Card key={c.id} className="h-full p-5">
                    <Badge tone="gold-ink">{c.level}</Badge>
                    <h3 className="h3 mt-2 text-foreground">{c.title}</h3>
                    <p className="text-small mt-2 text-muted">{c.scheduleText}</p>
                    <Link
                      href="/classes"
                      className="mt-3 inline-block text-sm font-semibold text-charcoal hover:underline"
                    >
                      Learn more &rarr;
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </Section>
        </>
      )}

      <Section
        eyebrow="ELIGIBILITY & AGE DIVISIONS"
        title="Fair play begins with fair pairing"
        subtitle="Every player competes against peers in their own age group."
        align="left"
        className={nextBand()}
      >
        <div className="grid gap-6 md:grid-cols-3">
          {AGE_CATEGORIES.map((c) => (
            <CategoryCard
              key={c.value}
              category={c.value}
              kicker={CATEGORY_COPY[c.value].kicker}
              title={CATEGORY_COPY[c.value].title}
              body={CATEGORY_COPY[c.value].body}
            />
          ))}
        </div>
        <p className="text-small mt-6 text-muted">
          Your division is assigned automatically from your birth year, based on the
          tournament&apos;s calendar year.
        </p>
      </Section>

      {hallOfChampions.length > 0 && (
        <Section
          eyebrow="Hall of Champions"
          title="Recent winners"
          subtitle="Champions from our most recently concluded tournaments."
          align="left"
          tone="dark"
          className="defer-render"
          background={
            <>
              <Image
                src={HERO_MOMENT_PHOTO.src}
                alt=""
                fill
                sizes="100vw"
                className="object-cover opacity-25"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-charcoal/80 via-charcoal/90 to-charcoal" />
            </>
          }
        >
          <Reveal className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {hallOfChampions.map((entry) => (
              <div
                key={entry.tournament.slug}
                className="rounded-lg border border-white/15 bg-white/5 p-6 backdrop-blur-sm"
              >
                <Link href={`/tournaments/${entry.tournament.slug}/results`} className="block">
                  <TrophyIcon className="h-8 w-8 text-gold" />
                  <h3 className="h3 mt-3 text-white">{entry.tournament.title}</h3>
                  <p className="mt-1 text-sm text-gold">{entry.champion} &middot; Champion</p>
                </Link>
                {entry.categoryChampions.length > 0 && (
                  <ul className="mt-4 space-y-1 border-t border-white/10 pt-3">
                    {entry.categoryChampions.map((c) => (
                      <li key={c.label} className="flex justify-between text-xs text-white/60">
                        <span>{c.label}</span>
                        <span className="font-medium text-white/85">{c.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </Reveal>
        </Section>
      )}

      <Section
        eyebrow="WHY CHESS"
        title={<DrawUnderline>More Than a Game</DrawUnderline>}
        subtitle="Chess builds four skills that last a lifetime."
        align="left"
        className={nextBand()}
      >
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {BENEFITS.map((b, i) => (
            <VignetteCard
              key={b.title}
              kicker={String(i + 1).padStart(2, "0")}
              title={b.title}
              body={b.body}
              vignette={<b.Vignette />}
            />
          ))}
        </div>
      </Section>

      <Section
        title="Open to All. Built on Integrity. Rooted in Community."
        align="left"
        className={nextBand()}
      >
        {/* Four cards: 2×2 from sm up, one column on phones. */}
        <div className="grid gap-6 sm:grid-cols-2">
          {PROMISES.map((p) => (
            <Card key={p.title} className="h-full p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/10 text-gold-ink">
                ✓
              </span>
              <h3 className="h3 mt-3 text-foreground">{p.title}</h3>
              <p className="text-small mt-2 text-muted">{p.body}</p>
            </Card>
          ))}
        </div>
      </Section>

      {realGalleryItems.length > 0 && (
        <Section
          title="From our gallery"
          align="left"
          action={<ViewAll href="/gallery" />}
          className={nextBand()}
        >
          <Reveal className="grid gap-6 sm:grid-cols-3">
            {realGalleryItems.map((t) => (
              <Link
                key={t.id}
                href="/gallery"
                className="block overflow-hidden rounded-lg border border-border bg-background"
              >
                <div className="relative h-40 w-full bg-background">
                  <Image
                    src={t.src}
                    alt={t.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
              </Link>
            ))}
          </Reveal>
        </Section>
      )}

      <Section title="Frequently Asked Questions" align="left" className={nextBand()}>
        <JsonLd data={faqJsonLd(FAQS)} />
        <FaqAccordion items={FAQS} />
      </Section>

      <Section className={nextBand()}>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-ink">
            Our Mission
          </p>
          <h2 className="h2 mt-2 text-charcoal">Every Grandmaster started unrated.</h2>
          <p className="text-body mt-4 text-muted">
            Competitive chess for everyone: community-driven, free to enter and welcoming from the
            first move.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <LinkButton href="/about">Read Our Story</LinkButton>
            <LinkButton href="/contact" variant="outline">
              Get In Touch
            </LinkButton>
          </div>
        </div>
      </Section>

      <Section
        tone="dark"
        className="defer-render"
        background={
          <>
            <Image
              src={CTA_PHOTO.src}
              alt=""
              fill
              sizes="100vw"
              className="object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-charcoal/70" />
          </>
        }
      >
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="h2">Ready to Play?</h2>
          <p className="text-body mt-4 text-white/75">
            Registration is free, fast and open to all skill levels.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <LinkButton href="/tournaments" surface="dark">
              Register Now
            </LinkButton>
            <LinkButton
              surface="dark"
              href={CLASSES_ENABLED ? "/classes" : "/gallery"}
              variant="outline"
              className="border-white text-white hover:bg-white hover:text-charcoal"
            >
              {CLASSES_ENABLED ? "Explore Classes" : "See our gallery"}
            </LinkButton>
          </div>
        </div>
      </Section>
      <ScrollMotion />
    </main>
  );
}
