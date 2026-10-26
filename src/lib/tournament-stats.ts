import { getTournamentStatus, LISTED_STATUSES } from "@/lib/tournament-status";

type StatsTournament = {
  status: string;
  city: string;
  startDate: Date;
  endDate: Date;
  registrationDeadline: Date;
};

/**
 * The figures on the home and About pages. Only publicly listed tournaments
 * count (published, closed or completed — never drafts or unlisted test
 * events): hosted = all of them, past and upcoming; cities = their distinct
 * cities; completed = the ones that have ended (IST).
 */
export function getTournamentStats(tournaments: StatsTournament[], now = new Date()) {
  const listed = tournaments.filter((t) => LISTED_STATUSES.includes(t.status));
  return {
    hosted: listed.length,
    cities: new Set(listed.map((t) => t.city.trim().toLowerCase())).size,
    completed: listed.filter((t) => getTournamentStatus(t, now) === "completed").length,
  };
}
