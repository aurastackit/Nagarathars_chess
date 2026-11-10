export type CommitteeMember = {
  id: string;
  name: string;
  /** Native place, shown under the name. */
  place: string;
  /** 800×800 portrait, used for the spotlight. */
  photo: string;
  /** 400×400 portrait, used for the small avatars. */
  photoSmall: string;
  /** The site's own message shown for this trustee — not a quotation of anyone else. */
  quote: string;
};

// Display order chosen by the trust. Each id keeps its own photo files (0X.webp), so ids aren't sequential.
export const COMMITTEE: CommitteeMember[] = [
  {
    id: "01",
    name: "EMC Palaniappan",
    place: "Puthuvayal",
    photo: "/images/committee/01.webp",
    photoSmall: "/images/committee/01-400.webp",
    quote:
      "Anticipate one move ahead today, and three will reveal themselves tomorrow. Grandmastery begins with absolute stillness.",
  },
  {
    id: "03",
    name: "S Vanakkam Subramaniam",
    place: "Attangudi",
    photo: "/images/committee/03.webp",
    photoSmall: "/images/committee/03-400.webp",
    quote:
      "Offer your hand before the first move and after the last. True mastery lies in how you carry the contest.",
  },
  {
    id: "04",
    name: "VK Subramanian",
    place: "Kilapoongudi",
    photo: "/images/committee/04.webp",
    photoSmall: "/images/committee/04-400.webp",
    quote: "Patience is the grandmaster's quietest weapon. Study the landscape twice; strike once.",
  },
  {
    id: "02",
    name: "KMN Palaniappan",
    place: "Kothamangalam",
    photo: "/images/committee/02.webp",
    photoSmall: "/images/committee/02-400.webp",
    quote:
      "Defeat is simply a masterclass in disguise. Deconstruct the game, absorb the lesson, and return formidable.",
  },
  {
    id: "05",
    name: "C Kalyanasundaram",
    place: "Kandramanikkam",
    photo: "/images/committee/05.webp",
    photoSmall: "/images/committee/05-400.webp",
    quote: "Every pawn carries the promise of a queen. Relentless progress, one square at a time.",
  },
  {
    id: "06",
    name: "RM Palaniappan",
    place: "Arimalam",
    photo: "/images/committee/06.webp",
    photoSmall: "/images/committee/06-400.webp",
    quote:
      "The 64 squares are equal for all. Only preparation and intellectual curiosity draw the distinction.",
  },
  {
    id: "07",
    name: "M Srinivasan",
    place: "Poolankurichi",
    photo: "/images/committee/07.webp",
    photoSmall: "/images/committee/07-400.webp",
    quote:
      "Lead with grace in victory, stand tall in defeat, and revere the spirit of the game above all.",
  },
];
