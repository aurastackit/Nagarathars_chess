import { CLASSES_ENABLED } from "@/lib/features";

/** Home page FAQ — rendered on the page and as FAQPage JSON-LD, which must match it word for word. */
export const FAQS = [
  {
    q: "No rating? No problem.",
    a: "Every event is open to unrated and first-time players. Have a FIDE ID? Adding it is optional.",
  },
  {
    q: "Is it really free?",
    a: "Most tournaments are free. Any fee is shown clearly upfront.",
  },
  {
    q: "How do categories work?",
    a: "Enter your date of birth and you're placed in U-11, U-19 or Open/Senior automatically.",
  },
  CLASSES_ENABLED
    ? {
        q: "How do online classes work?",
        a: "Classes run live online in small groups or one-on-one, from beginner fundamentals through advanced tactics. Check the Online Classes page for current schedules.",
      }
    : {
        q: "When do masterclasses launch?",
        a: "Soon. Join the waitlist for early access.",
      },
];
