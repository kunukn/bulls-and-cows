import { createContext, useContext } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DAILY_MAX_GUESSES,
  dailyMaxGuesses,
  STREAK_MAX_GUESSES,
  STREAK_ROWS_FROM_DAYS,
} from "./daily";

export type DailyResult = {
  isWon: boolean;
  guesses: number;
  elapsedMs: number;
  /* The day's rows: 6 after a long streak (0012). Older results had 7. */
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
  const distribution: number[] = Array(DAILY_MAX_GUESSES).fill(0);
  const wonDays: number[] = [];

  for (const [day, result] of Object.entries(results)) {
    if (!result.isWon) continue;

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

/*
 * The first day with a row fewer: a long enough streak, after a day that
 * still had all its rows. Not just day 11: a player whose streak was already
 * past 10 when the rule came, or whose streak came by Import, starts later.
 * Results from before the rule have no row count: they had 7.
 */
export function isFirstStreakRowsDay(
  results: DailyResults,
  day: number,
): boolean {
  if (streakBefore(results, day) < STREAK_ROWS_FROM_DAYS) return false;

  return results[day - 1]?.maxGuesses !== STREAK_MAX_GUESSES;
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
