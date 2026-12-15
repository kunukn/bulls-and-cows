import { createContext, useContext } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DAILY_MAX_GUESSES, dailyMaxGuesses } from "./daily";

export type DailyResult = {
  isWon: boolean;
  guesses: number;
  elapsedMs: number;
  /*
   * The day's rows: 8, 7 on a streak, 6 on a long one (0012). Older results
   * don't say, and had 7.
   */
  maxGuesses?: number;
};

/* Keyed by daily number. A day that was never finished has no entry. */
export type DailyResults = Record<number, DailyResult>;

export type DailySummary = {
  played: number;
  won: number;
  /* Days won in a row, up to today — or yesterday while today is unplayed. */
  currentStreak: number;
  bestStreak: number;
  /* Wins per guess count: index 0 is a win on the first guess. */
  distribution: number[];
};

/*
 * Stats are worked out from the per-day results instead of being stored as
 * counters, so a streak can never disagree with the days behind it.
 */
export function summarize(results: DailyResults, today: number): DailySummary {
  const wins = Object.entries(results).filter(([, result]) => result.isWon);
  /*
   * A bar for every guess count, and more for a win saved when the daily
   * code had up to 10 rows: counting past the end would make the chart NaN.
   */
  const barCount = Math.max(
    DAILY_MAX_GUESSES,
    ...wins.map(([, result]) => result.guesses),
  );
  const distribution: number[] = Array(barCount).fill(0);
  const wonDays: number[] = [];

  for (const [day, result] of wins) {
    wonDays.push(Number(day));
    distribution[result.guesses - 1]++;
  }

  let bestStreak = 0;
  let run = 0;
  let previous: number | null = null;
  for (const day of wonDays.toSorted((a, b) => a - b)) {
    run = previous !== null && day === previous + 1 ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = day;
  }

  // Today's code can still be won, so an unplayed today doesn't end a streak.
  let day = results[today] ? today : today - 1;
  let currentStreak = 0;
  while (results[day]?.isWon) {
    currentStreak++;
    day--;
  }

  return {
    played: Object.keys(results).length,
    won: wonDays.length,
    currentStreak,
    bestStreak,
    distribution,
  };
}

/*
 * Days won in a row before the given day, which decides its rows (0012).
 * Unlike the summary's streak, the day itself never counts.
 */
export function streakBefore(results: DailyResults, day: number): number {
  let streak = 0;
  while (results[day - streak - 1]?.isWon) streak++;

  return streak;
}

/* Rows for the given day's code, from this browser's results (0012). */
export function dailyMaxGuessesFor(day: number): number {
  return dailyMaxGuesses(streakBefore(useDailyResults.getState().results, day));
}

type DailyResultsStore = {
  results: DailyResults;
  /* A day's first result stands: a daily code gets one attempt. */
  record: (dailyNumber: number, result: DailyResult) => void;
};

export const useDailyResults = create<DailyResultsStore>()(
  persist(
    (set) => ({
      results: {},
      record: (dailyNumber, result) =>
        set((state) =>
          state.results[dailyNumber]
            ? state
            : { results: { ...state.results, [dailyNumber]: result } },
        ),
    }),
    { name: "app:daily", version: 1 },
  ),
);

/*
 * Made-up results a developer page (src/debug/) shows in place of the saved
 * ones, so previewing a streak never writes to the player's stats.
 */
export const DailyResultsOverride = createContext<DailyResults | null>(null);

/* The results to show: the saved ones, unless a debug page overrides them. */
export function useShownDailyResults(): DailyResults {
  const override = useContext(DailyResultsOverride);
  const saved = useDailyResults((state) => state.results);

  return override ?? saved;
}

/*
 * Whether a streak decides the given day's rows; false in a practice game.
 * A board with fewer rows isn't proof: one begun in a build that dealt
 * everyone 7 keeps them, and must not blame a streak (0012).
 */
export function useIsStreakDay(day: number | null): boolean {
  const results = useShownDailyResults();

  return day !== null && streakBefore(results, day) > 0;
}
