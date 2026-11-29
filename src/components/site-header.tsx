"use client";

import { useEffect, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@/components/announcement-bar";
import { buttonClasses } from "@/components/ui";
import { registerPath } from "@/lib/registration-flow";
import { CLASSES_ENABLED } from "@/lib/features";
import { useNextTournament } from "@/lib/use-next-tournament";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/classes", label: "Online Classes", soon: !CLASSES_ENABLED },
];

/** "Soon" tag on a nav item that isn't live yet (Online Classes — lib/features). */
function SoonPill({ active = false, onDark = false }: { active?: boolean; onDark?: boolean }) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`ml-1.5 inline-block rounded-full px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase leading-none tracking-wide ${
          active || onDark ? "bg-gold text-charcoal" : "bg-gold/20 text-gold-ink"
        }`}
      >
        Soon
      </span>
      <span className="sr-only"> (coming soon)</span>
    </>
  );
}

const HOME_LABEL = "Nagarathar's Chess Championship – home";

// Header lockup: compact (CHESS large) on phones, horizontal from 768px. One
// <picture>, so only the matching SVG downloads; fixed per-breakpoint sizes
// (from each SVG's viewBox) so nothing shifts when it loads. Eager but low
// priority — it's never the page's LCP element. Decorative: the link is labelled.
const LOCKUP_COMMON = {
  alt: "",
  unoptimized: true,
  loading: "eager",
  fetchPriority: "low",
} as const;
const LOCKUP_DESKTOP = getImageProps({
  ...LOCKUP_COMMON,
  src: "/brand/lockup-horizontal.svg",
  width: 141,
  height: 44,
}).props;
const LOCKUP_MOBILE = getImageProps({
  ...LOCKUP_COMMON,
  src: "/brand/lockup-compact.svg",
  width: 162,
  height: 40,
}).props;

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  // Fetched in the browser so cached pages never show a stale bar or Register link.
  const { tournament: nextTournament, readOnly } = useNextTournament();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu automatically if the viewport grows past the menu breakpoint (lg).
  useEffect(() => {
    function onResize() {
      if (window.innerWidth >= 1024) setMenuOpen(false);
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Body scroll lock + focus trap + Esc-to-close while the mobile menu is open.
  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const container = menuRef.current;
    const focusable = container
      ? Array.from(container.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"))
      : [];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    first?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && focusable.length > 0) {
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  // Nothing open for registration: point to the tournaments page instead.
  const cta = nextTournament
    ? { href: registerPath(nextTournament.slug), label: "Register Now" }
    : { href: "/tournaments", label: "See tournaments" };

  return (
    <>
      <AnnouncementBar tournament={nextTournament} readOnly={readOnly} />
      <header
        className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
          scrolled
            ? "border-border bg-card/80 shadow-sm backdrop-blur-md"
            : "border-transparent bg-background"
        }`}
      >
        {/* Full nav from lg (1024px): logo + nav + button need ~910px, so below that
            the hamburger menu is used instead of letting the row wrap or overflow. */}
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link
            href="/"
            aria-label={HOME_LABEL}
            className="flex shrink-0 items-center"
            onClick={() => setMenuOpen(false)}
          >
            <picture>
              <source
                media="(min-width: 768px)"
                srcSet={LOCKUP_DESKTOP.src}
                width={LOCKUP_DESKTOP.width}
                height={LOCKUP_DESKTOP.height}
              />
              <img
                {...LOCKUP_MOBILE}
                alt=""
                className="h-10 w-[162px] object-contain md:h-11 md:w-[141px]"
              />
            </picture>
          </Link>

          <nav className="hidden items-center gap-1 text-sm font-medium lg:flex">
            {NAV.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-full px-3.5 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal focus-visible:ring-offset-2 ${
                    active
                      ? "bg-charcoal text-white shadow-sm"
                      : "text-foreground/70 hover:bg-charcoal/10 hover:text-charcoal"
                  }`}
                >
                  {item.label}
                  {item.soon && <SoonPill active={active} />}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {nextTournament === undefined ? (
              // Same size as the real button, so the nav doesn't move when it loads.
              <span
                aria-hidden="true"
                className={buttonClasses("primary", "md", "invisible whitespace-nowrap rounded-full!")}
              >
                Register Now
              </span>
            ) : (
              <Link
                href={cta.href}
                className={buttonClasses(
                  nextTournament ? "primary" : "outline",
                  "md",
                  "whitespace-nowrap rounded-full!"
                )}
              >
                {cta.label}
              </Link>
            )}
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal focus-visible:ring-offset-2 lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="sr-only">Toggle menu</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5"
              />
            </svg>
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          ref={menuRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="site-menu-overlay fixed inset-0 z-[60] flex flex-col bg-charcoal text-white lg:hidden"
        >
          <div className="flex items-center justify-between px-4 py-3">
            <Link
              href="/"
              aria-label={HOME_LABEL}
              className="flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              <Image
                src="/brand/lockup-compact-dark.svg"
                alt=""
                width={146}
                height={36}
                unoptimized
                className="h-9 w-[146px] object-contain"
              />
            </Link>
            <button
              type="button"
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-charcoal"
              onClick={() => {
                setMenuOpen(false);
                menuButtonRef.current?.focus();
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav className="flex flex-1 flex-col items-center justify-center gap-2">
            {NAV.map((item, i) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`site-menu-item rounded-md px-4 py-2 text-2xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-charcoal ${
                    active ? "text-gold" : "text-white/85 hover:text-gold"
                  }`}
                  style={{ animationDelay: `${i * 40}ms` }}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                  {item.soon && <SoonPill active onDark />}
                </Link>
              );
            })}
            {nextTournament !== undefined && (
              <Link
                href={cta.href}
                className="site-menu-item mt-6 rounded-full bg-gold px-6 py-3 text-base font-semibold text-charcoal shadow-sm transition-colors hover:bg-gold/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-charcoal"
                style={{ animationDelay: `${NAV.length * 40}ms` }}
                onClick={() => setMenuOpen(false)}
              >
                {cta.label}
              </Link>
            )}
          </nav>
        </div>
      )}

      <style>{`
        @keyframes siteMenuFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes siteMenuItemIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .site-menu-overlay {
          animation: siteMenuFadeIn 200ms ease-out both;
        }
        .site-menu-item {
          animation: siteMenuItemIn 260ms ease-out both;
        }
        @media (prefers-reduced-motion: reduce) {
          .site-menu-overlay, .site-menu-item {
            animation: none;
          }
        }
      `}</style>
    </>
  );
}
