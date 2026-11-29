import type { Metadata } from "next";
import Image from "next/image";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/json-ld";
import { LinkButton, Card, Section } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { TrusteesLineup } from "@/components/trustees-lineup";
import { COMMITTEE } from "@/data/committee";
import { CLASSES_ENABLED } from "@/lib/features";
import { YouTubeLink } from "@/components/youtube-link";
import { getHighlightVideoLink } from "@/lib/gallery";
import { getNextTournament } from "@/lib/next-tournament";
import { registerPath } from "@/lib/registration-flow";

// Static, regenerated at most every minute or on demand after an admin
// change (lib/revalidate-public).
export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: "About Us & Our Trustees",
  description: CLASSES_ENABLED
    ? "Meet the trustees behind Nagarathar's Chess Championship, a community-run chess initiative in Chennai making tournaments and coaching free and welcoming."
    : "Meet the trustees behind Nagarathar's Chess Championship, a community initiative in Chennai making chess tournaments free and welcoming. Coaching coming soon.",
  path: "/about",
});

const PROMISES = [
  {
    title: "Where Every Grandmaster Begins",
    body: "No rating required. Debutants and seasoned players play side by side.",
  },
  {
    title: "Integrity on Every Square",
    body: "Age categories, verified registrations and published results.",
  },
  {
    title: "Rooted in Community",
    body: "Local venues, home-ground support.",
  },
  CLASSES_ENABLED
    ? {
        title: "Coaching that meets you where you are",
        body: "Online classes run from absolute beginner fundamentals through advanced tactics, in both group and one-on-one formats.",
      }
    : {
        title: "Masterclass Academy (Coming Soon)",
        body: "Group workshops and 1-on-1 sessions, from basics to advanced play.",
      },
];

const STORY = [
  "The Nagarathar Chess Championship began with one belief: the royal game belongs to everyone.",
  "No rating barriers. No high costs. No distance too far.",
  "Every venue, every registration and every event is handled by volunteers who believe in the power of the board.",
  "We don't just host tournaments. We build minds, friendships and legacy.",
];

export default async function AboutPage() {
  // The stats strip lives on Home only.
  const [highlight, nextTournament] = await Promise.all([
    getHighlightVideoLink(),
    getNextTournament(),
  ]);

  return (
    <main>
      <JsonLd data={breadcrumbJsonLd([{ name: "About", path: "/about" }])} />
      <section className="bg-charcoal text-white">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <h1 className="h1 animate-fade-up">About us</h1>
          <p
            className="animate-fade-up mx-auto mt-3 max-w-2xl text-white/80"
            style={{ animationDelay: "100ms" }}
          >
            We&apos;re building a home for local, non-rated chess players — starting with our own
            community and growing one tournament{CLASSES_ENABLED ? " and one class" : ""} at a time.
          </p>
        </div>
      </section>

      <section className="bg-card py-14">
        <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 md:grid-cols-[minmax(0,360px)_1fr] md:gap-12">
          <Image
            src="/brand/logo-primary.svg"
            alt="Nagarathar's Chess Championship logo"
            width={600}
            height={600}
            unoptimized
            className="mx-auto w-full max-w-[360px] rounded-2xl shadow-md"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-ink">
              OUR STORY
            </p>
            <h2 className="h2 mt-2 text-charcoal">Chess Was Never Meant for the Few.</h2>
            {STORY.map((line) => (
              <p key={line} className="mt-3 text-foreground/80">
                {line}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="h2 text-charcoal">Core Pillars</h2>
        <Reveal className="mt-8 grid gap-6 sm:grid-cols-2">
          {PROMISES.map((p) => (
            <Card key={p.title} className="h-full p-5">
              <h3 className="h3 text-foreground">{p.title}</h3>
              <p className="text-small mt-2 text-muted">{p.body}</p>
            </Card>
          ))}
        </Reveal>
      </section>

      <Section
        title="Board of Trustees"
        lead="The Custodians of the Vision"
        subtitle="Providing governance, direction and support behind every event."
        align="left"
        className="bg-card"
      >
        <TrusteesLineup members={COMMITTEE} />
      </Section>

      {highlight && (
        <section className="border-y border-border bg-background py-10">
          <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:text-left">
            <div>
              <h2 className="h3 text-charcoal">Relive our first championship</h2>
              <p className="mt-1 text-muted">Highlights from 4 January 2026.</p>
            </div>
            <YouTubeLink href={highlight.href}>Watch on YouTube</YouTubeLink>
          </div>
        </section>
      )}

      <section className="bg-charcoal/5 py-14">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="h2 text-charcoal">From Grassroots to State Arenas</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 text-foreground/80">
            <li>
              Today: Give every local player a first tournament that&apos;s free, fair and well run.
            </li>
            <li>Next: Build coaching pathways that take our best players to state podiums.</li>
          </ul>
        </div>
      </section>

      <Section
        tone="dark"
        title="Your Move Awaits."
        subtitle={
          nextTournament
            ? "Registrations are live for our next regional championship."
            : undefined
        }
      >
        <div className="flex flex-wrap justify-center gap-4">
          <LinkButton
            href={nextTournament ? registerPath(nextTournament.slug) : "/tournaments"}
            surface="dark"
          >
            Secure Your Seat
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
      </Section>
    </main>
  );
}
