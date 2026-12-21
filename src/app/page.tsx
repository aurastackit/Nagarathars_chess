import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { LinkButton, Card, Badge, Section, SectionHeading, EmptyState } from "@/components/ui";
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
import { StepCard, VignetteCard } from "@/components/illustrations/vignettes/vignette-card";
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
import { SPONSORED_TOURNAMENT_DATE, SPONSORED_TOURNAMENT_SLUG, sponsorsFor } from "@/data/sponsors";
import { SponsorsSection } from "@/components/sponsors";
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

const PROMISES: { title: string; body: string; badge?: string }[] = [
  {
    title: "Universal Entry Standards",
    body: "Every tournament is intentionally designed to welcome unrated novices and emerging talents alongside seasoned competitors — eliminating all artificial barriers to entry.",
  },
  {
    title: "Integrity & Competitive Fairness",
    body: "Every bracket operates under structured age classifications and strict entry guidelines. All registrations undergo individual verification prior to confirmation, ensuring absolute competitive integrity.",
  },
  {
    title: "Comprehensive Academy Curriculum",
    badge: "Launching Soon",
    body: "A progressive digital training syllabus — from foundational theory to master-level strategy — is currently in development.",
  },
  {
    title: "Unrestricted Initial Access",
    body: "To cultivate grassroots participation, premier events feature zero-cost registration — removing financial friction from your competitive debut.",
  },
  {
    title: "Grounded in Community Leadership",
    body: "Organised by dedicated local patrons and chess advocates, our circuits leverage accessible regional venues to keep high-calibre competition close to home.",
  },
  {
    title: "Comprehensive Demographic Inclusivity",
    body: "Structured divisions span from Under-11 through Senior (19+) brackets, calibrated automatically through birth-year verification for seamless bracket equity.",
  },
];

const STEPS = [
  {
    Vignette: BrowseVignette,
    title: "Explore the Circuit",
    lead: "Navigate the circuit with full clarity on dates, venues, formats, and fees.",
    body: "Discover the upcoming tournament calendar. Every schedule, venue, competitive format, and registration fee is presented with complete transparency — from the very outset.",
  },
  {
    Vignette: RegisterVignette,
    title: "Seamless Registration",
    lead: "Join in minutes. Open to all - no rating, no experience required.",
    body: "Create your entrant profile in minutes, and your age category is assigned automatically. No FIDE rating or prior tournament experience is required to enter.",
  },
  {
    Vignette: PlayVignette,
    title: "Compete & Advance",
    lead: "Play, learn, and advance with every move.",
    body: "Take your seat at the board, test your preparation against live opposition, and transform every game into measurable progress for the next round.",
  },
];

// Marketing names for the age categories. The registration form, admin, emails
// and ID cards keep the AGE_CATEGORIES labels.
const CATEGORY_COPY: Record<
  AgeCategoryValue,
  { title: string; age: string; subtitle: string; body: string }
> = {
  under_11: {
    title: "Under-11 Division",
    age: "Ages 5 – 10",
    subtitle: "Cadet & Junior Entrants",
    body: "A welcoming, well-structured introduction to formal competitive chess — designed to nurture confidence, discipline, and a lifelong love for the game in our youngest competitors.",
  },
  "11_to_18": {
    title: "Under-19 Division",
    age: "Ages 11 – 18",
    subtitle: "Youth & Scholastic Competitors",
    body: "Tailored for developing scholastic players seeking to test their tactical proficiency and strategic acumen against peers of comparable standing.",
  },
  above_19: {
    title: "Open / Senior Division",
    age: "Ages 19 & Above",
    subtitle: "Adult & Advanced Competitors",
    body: "Open to adult participants of all experience levels — from tournament debutants to seasoned club competitors.",
  },
};

const ELIGIBILITY_RULES = [
  {
    label: "Calendar-Year Classification",
    text: "Age divisions are determined strictly by the participant's birth year relative to the calendar year of the tournament.",
  },
  {
    label: "Automated Placement",
    text: "Category assignment is applied automatically upon registration, based on verified player details.",
  },
];

const BENEFITS = [
  {
    Vignette: FocusVignette,
    title: "Cognitive Focus & Attentional Stamina",
    body: "Every tactical exchange demands absolute situational awareness. Consistent play conditions the mind to filter ambient distraction, reinforce operational discipline, and sustain high-fidelity focus across extended periods of cognitive demand.",
  },
  {
    Vignette: PlanningVignette,
    title: "Long-Horizon Strategic Forecasting",
    body: "Chess discourages reactive play in favour of multi-turn scenario modelling. Evaluating downstream implications before committing resources mirrors enterprise-level risk mitigation, project staging, and goal-directed capital allocation.",
  },
  {
    Vignette: PatienceVignette,
    title: "Composure & Analytical Poise Under Constraints",
    body: "High-stakes tournament clocks and asymmetric board positions require players to balance urgency with precision. This discipline prevents cognitive panic, transforming volatile impulse into structured, rational decision analysis under acute pressure.",
  },
  {
    Vignette: ResilienceVignette,
    title: "Reflective Iteration & Resilient Recovery",
    body: "The post-game postmortem transforms an adverse outcome into empirical study. By systematically dissecting tactical errors without defensiveness, individuals cultivate intellectual humility, adaptive capacity, and an iterative mindset capable of absorbing strategic setbacks and returning stronger.",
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
  const homeSponsors = sponsorsFor(SPONSORED_TOURNAMENT_SLUG);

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
        subtitle="Three Steps - Zero Barriers - One Board."
        align="left"
        className={nextBand()}
      >
        {/* One column up to lg (the descriptions are too long for three tablet columns).
            From lg the cards share rows (subgrid in StepCard), so the dividers line up. */}
        <div className="grid gap-6 lg:grid-cols-3 lg:gap-y-0">
          {STEPS.map((s, i) => (
            <StepCard
              key={s.title}
              kicker={String(i + 1).padStart(2, "0")}
              title={s.title}
              lead={s.lead}
              body={s.body}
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

      {homeSponsors && (
        <SponsorsSection list={homeSponsors} date={SPONSORED_TOURNAMENT_DATE} className={nextBand()} />
      )}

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
        subtitle="To ensure fair, balanced, and competitive play, all tournament events are structured into age-defined categories, pairing participants against peers within their respective competitive bracket — ensuring meaningful progress and a true test of skill at every level."
        align="left"
        className={nextBand()}
      >
        {/* One column up to lg; from lg the cards share rows (subgrid in CategoryCard). */}
        <div className="grid gap-6 lg:grid-cols-3 lg:gap-y-0">
          {AGE_CATEGORIES.map((c) => (
            <CategoryCard key={c.value} category={c.value} {...CATEGORY_COPY[c.value]} />
          ))}
        </div>
        <div className="mt-8 rounded-lg border border-gold-ink/50 bg-background p-5 shadow-sm md:p-6">
          <h3 className="font-display text-xl font-bold text-charcoal">
            Determination of Age Eligibility
          </h3>
          <dl className="mt-4 grid gap-4 md:grid-cols-2 md:gap-8">
            {ELIGIBILITY_RULES.map((r) => (
              <div key={r.label}>
                <dt className="font-semibold text-charcoal">{r.label}</dt>
                <dd className="text-body mt-1 text-muted">{r.text}</dd>
              </div>
            ))}
          </dl>
        </div>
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

      {/* Heading built here, not via Section's title: the intro is two paragraphs
          in different styles, which Section's single subtitle can't take. */}
      <Section className={nextBand()}>
        {/* Wraps on phones and tablets: balanced lines, underline under the last one. */}
        <SectionHeading
          eyebrow="THE STRATEGIC ARCHITECTURE OF CHESS"
          title={
            <DrawUnderline multiline>Executive Capabilities Cultivated on the Board</DrawUnderline>
          }
          align="left"
          className="text-balance"
        />
        {/* max-w in em: about 75 characters a line at each paragraph's own size.
            mt-5 leaves room for the heading's underline, which hangs below the h2. */}
        <p className="mt-5 max-w-[37em] text-lg leading-[1.6] text-charcoal">
          Chess is not merely a game. It is a training ground for focus, foresight, composure, and
          resilience — the four executive capabilities that define leadership on and off the
          board.
        </p>
        <p className="mt-4 max-w-[37em] text-base leading-[1.6] text-muted">
          Chess is a dynamic crucible for cognitive discipline, decision-making architecture, and
          emotional intelligence. Across every stage of professional development and early
          education, structured engagement with the game cultivates four foundational executive
          competencies:
        </p>
        {/* 2 × 2 from md (the text is too long for four columns); one column on phones. */}
        <div className="mt-10 grid gap-6 md:grid-cols-2">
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

      {/* Heading built here, not via Section's title: the intro, a sub-heading and a
          second paragraph sit between the heading and the boxes. Outline: h2 → h3 → h4. */}
      <Section className={nextBand()}>
        <SectionHeading
          eyebrow="WHY PARTNER WITH US?"
          title="Open to All. Built on Integrity. Rooted in Community."
          align="left"
        />
        {/* max-w in em: about 75 characters a line at each paragraph's own size
            (35em here: this text's shorter words fit more characters a line). */}
        <p className="mt-3 max-w-[35em] text-lg leading-[1.6] text-charcoal">
          Just fair competition, verified brackets, world-class training on the way, and
          high-calibre chess — right in your neighbourhood.
        </p>
        <h3 className="mt-8 font-display text-xl font-bold leading-snug text-charcoal sm:text-2xl">
          From First Move to Mastery — We Are With You
        </h3>
        <p className="mt-2 max-w-[35em] text-base leading-[1.6] text-muted">
          Regardless of your starting point, our mission is built on democratising competitive
          chess and fostering excellence at every level.
        </p>
        {/* Six boxes: 3 × 2 from lg, 2 columns on tablets, one on phones. */}
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PROMISES.map((p, i) => (
            <Card key={p.title} className="h-full p-5 lg:p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gold/10 text-sm font-bold tabular-nums text-gold-ink">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {p.badge && (
                  // Same pill as the header's "Soon" tag (SoonPill in site-header.tsx),
                  // in its solid gold variant: the pale one is under 4.5:1 contrast.
                  <span className="inline-block rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide text-charcoal">
                    {p.badge}
                  </span>
                )}
              </div>
              <h4 className="h3 mt-3 text-foreground">{p.title}</h4>
              <p className="mt-2 text-[15px] leading-[1.6] text-muted">{p.body}</p>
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
        {/* On the page only (the JSON-LD keeps plain text): questions are numbered, and
            "U-11" / "U-19" (answer 3) never split across lines. A no-wrap span, not a
            non-breaking hyphen (U+2011): Inter has no U+2011 glyph, so it would render
            shorter, from a fallback font. */}
        <FaqAccordion
          items={FAQS.map((f, i) => ({
            q: `${i + 1}. ${f.q}`,
            a: f.a.split(/(U-\d+)/).map((part, j) =>
              /^U-\d+$/.test(part) ? (
                <span key={j} className="whitespace-nowrap">
                  {part}
                </span>
              ) : (
                part
              )
            ),
          }))}
        />
      </Section>

      <Section className={nextBand()}>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-ink">
            Our Mission
          </p>
          <h2 className="h2 mt-2 text-charcoal">Every Grandmaster started unrated.</h2>
          <p className="text-body mt-4 text-muted">
            We make competitive chess accessible to everyone: community-driven, free to enter, and
            welcoming from move one.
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
            Your move. Your moment. Claim your seat at the board.
            <br />
            Registration is free, fast, and open to all skill levels.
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
