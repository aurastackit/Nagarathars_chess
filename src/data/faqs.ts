import { CLASSES_ENABLED } from "@/lib/features";

/** Home page FAQ — rendered on the page and as FAQPage JSON-LD, which must match it word for word. */
export const FAQS = [
  {
    q: "No rating? No problem.",
    a: "Every event is open to unrated and first-time players. If you have a FIDE ID, you can add it - otherwise, just bring your passion.",
  },
  {
    q: "Is it really free?",
    a: "Almost always. Most tournaments cost nothing to join, and any rare entry fee is shown clearly upfront - no surprises, ever.",
  },
  {
    q: "How do categories work?",
    a: "Fair play built in. Enter your date of birth, and our system automatically places you in the right division (U-11, U-19, or Open/Senior) based on your birth year.",
  },
  CLASSES_ENABLED
    ? {
        q: "How do online classes work?",
        a: "Classes run live online in small groups or one-on-one, from beginner fundamentals through advanced tactics. Check the Online Classes page for current schedules.",
      }
    : {
        q: "When do masterclasses launch?",
        a: "From opening fundamentals to tournament-level tactics, our interactive online academy is coming soon. Secure early access on the waitlist today.",
      },
];
