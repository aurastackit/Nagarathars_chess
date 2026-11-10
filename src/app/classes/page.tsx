import type { Metadata } from "next";
import type { ComponentType, SVGProps } from "react";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/json-ld";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CLASSES_ENABLED } from "@/lib/features";
import { Card, LinkButton, Section } from "@/components/ui";
import { ClassFilters } from "@/components/class-filters";
import { ClassWaitlistForm } from "@/components/class-waitlist-form";
import { CLASSES_HEADER_PHOTO } from "@/lib/featured-photos";
import { SkillProgression } from "@/components/illustrations/skill-progression";
import { LevelPiece } from "@/components/illustrations/level-piece";
import { TrophyIcon } from "@/components/icons/chess-pieces";
import { AgesIcon, PeopleIcon, ScreenIcon } from "@/components/icons/misc";
import type { PieceKind } from "@/components/icons/staunton-pieces";

// Static, regenerated at most every minute or on demand after an admin
// change (lib/revalidate-public).
export const revalidate = 60;

export const metadata: Metadata = CLASSES_ENABLED
  ? pageMetadata({
      title: "Online Chess Classes",
      description:
        "Online chess classes for kids and adults in Chennai and beyond – beginner to advanced, group or one-on-one, taught live by coaches. Join or get on the waitlist.",
      path: "/classes",
    })
  : pageMetadata({
      title: "Online Chess Classes – Coming Soon",
      description:
        "Online chess coaching for children and adults is coming soon from Nagarathar's Chess Championship. Join the list to hear first when classes open.",
      path: "/classes",
    });

export default function ClassesPage() {
  return (
    <main>
      <JsonLd data={breadcrumbJsonLd([{ name: "Online Classes", path: "/classes" }])} />
      {CLASSES_ENABLED ? <ClassListings /> : <ClassesComingSoon />}
    </main>
  );
}

/** The live classes page: banner, level strip and the filterable class cards. */
async function ClassListings() {
  const classes = await prisma.classProgram.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <>
      <section className="relative flex min-h-48 items-end overflow-hidden bg-charcoal pt-16 text-white sm:min-h-56">
        <Image
          src={CLASSES_HEADER_PHOTO.src}
          alt=""
          fill
          sizes="100vw"
          priority
          className="object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/40 to-transparent" />
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-6">
          <h1 className="h1">Online Tutoring &amp; Classes</h1>
          <p className="mt-2 max-w-2xl text-white/75">
            Structured chess coaching for every level — beginner fundamentals through advanced
            tournament preparation, taught online by experienced coaches.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12">
        <SkillProgression className="mb-10" />
        {/* Keeps the outline h1 → h2 → h3 (class cards use h3) without changing the design. */}
        <h2 className="sr-only">Class programmes</h2>
        <ClassFilters classes={classes} />
      </div>
    </>
  );
}

const PLANNED: { kind: PieceKind; level: string; body: string }[] = [
  {
    kind: "P",
    level: "FOUNDATION",
    body: "From first principles to confident play. Master piece dynamics, core tactical patterns, opening fundamentals, and the standard regulations of competitive play.",
  },
  {
    kind: "N",
    level: "INTERMEDIATE",
    body: "Sharpen tactics. Master strategy. Own the middlegame. Refine tactical precision, strategic middlegame planning, essential endgame technique, and a structured opening repertoire.",
  },
  {
    kind: "K",
    level: "ADVANCED MASTERY",
    body: "Calculate deeper. Convert precisely. Prepare for FIDE-rated competition. Develop deep calculation, complex endgame conversion, and tailored preparation for international FIDE-rated tournaments.",
  },
];

const HOW_IT_WILL_WORK: {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  body: string;
}[] = [
  {
    Icon: ScreenIcon,
    title: "Virtual Interactive Delivery",
    body: "Real-time, interactive instruction delivered seamlessly across time zones via high-fidelity virtual environments.",
  },
  {
    Icon: PeopleIcon,
    title: "Tailored Learning Structures",
    body: "Choose between close-knit collaborative syndicates or dedicated individual coaching to match your learning pace.",
  },
  {
    Icon: AgesIcon,
    title: "Multi-Generational Excellence",
    body: "Specialized tracks designed specifically for youth development and adult mastery alike.",
  },
  {
    Icon: TrophyIcon,
    title: "Tournament-Connected Application",
    body: "Bridge classroom concepts directly into competitive play through our signature league and tournament ecosystem.",
  },
];

/**
 * Classes are planned but not offered yet (lib/features): what's coming, how
 * it will work, and the waitlist. Nothing here reads class data.
 */
function ClassesComingSoon() {
  return (
    <>
      <section className="relative flex min-h-[22rem] items-end overflow-hidden bg-charcoal pt-16 text-white sm:min-h-[26rem]">
        <Image
          src={CLASSES_HEADER_PHOTO.src}
          alt=""
          fill
          sizes="100vw"
          priority
          className="object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/60 to-charcoal/10" />
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold">
              ONLINE CHESS CLASSES
            </p>
            <span className="inline-flex rounded-full bg-gold px-3 py-1 text-xs font-semibold uppercase tracking-wider text-charcoal">
              Coming soon
            </span>
          </div>
          <h1 className="h1 mt-4">Learn. Improve. Compete - Beyond the Tournament.</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/80">
            We are preparing structured online coaching so you can keep improving between
            tournaments. Join the waitlist and be the first to know when classes open.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="#notify" surface="dark" className="py-3">
              Be first in. Join the Waitlist
            </LinkButton>
            <LinkButton
              href="/tournaments"
              variant="outline"
              surface="dark"
              className="border-white/60! py-3 text-white! hover:bg-white! hover:text-charcoal!"
            >
              View tournaments
            </LinkButton>
          </div>
        </div>
      </section>

      <Section
        eyebrow="UPCOMING CURRICULUM"
        title="Your Training Continues After the Last Move."
        lead="Tournaments test you. Coaching transforms you."
        subtitle="Join our structured Online Chess Classes - designed to keep you improving between events, at every level."
        align="left"
        className="bg-background"
      >
        <p className="text-small -mt-4 mb-6 text-muted">
          Program outlines represent planned curricula and are subject to minor adjustments prior to
          official launch.
        </p>
        <div className="grid gap-6 md:grid-cols-3">
          {PLANNED.map((p) => (
            <Card key={p.level} className="h-full p-6">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold/10">
                <LevelPiece kind={p.kind} className="h-14 w-14" />
              </span>
              <h3 className="h3 mt-4 text-foreground">{p.level}</h3>
              <p className="text-small mt-2 text-muted">{p.body}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="How Our Programs Work?" align="left" className="bg-card">
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {HOW_IT_WILL_WORK.map(({ Icon, title, body }) => (
            <div key={title} className="flex items-start gap-4">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-gold/10 text-gold-ink">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-foreground">{title}</h3>
                <p className="text-small mt-1 text-muted">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <div id="notify" className="scroll-mt-24">
        <Section
          title="Join the Priority Waitlist immediately"
          subtitle="Register your interest today and receive exclusive early notification when enrolment opens."
          className="bg-background"
        >
          <div className="mx-auto max-w-2xl">
            <ClassWaitlistForm
              title={null}
              description={null}
              withInterest
              successMessage="Thank you! We'll email you when online classes open."
            />
          </div>
        </Section>
      </div>

      <Section align="left" className="bg-card">
        <Link
          href="/tournaments"
          className="group flex items-start gap-4 rounded-lg border border-border bg-background p-6 shadow-sm transition-colors hover:border-gold-ink/50"
        >
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-gold/10 text-gold-ink">
            <TrophyIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="h3 block text-foreground group-hover:underline">
              Local Tournaments <span aria-hidden="true">&rarr;</span>
            </span>
            <span className="text-small mt-1 block text-muted">
              Access upcoming community fixtures with complimentary registration - inviting rated
              and unrated players to enter the competitive arena.
            </span>
          </span>
        </Link>
      </Section>
    </>
  );
}
