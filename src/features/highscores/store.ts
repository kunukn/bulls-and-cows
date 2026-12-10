import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DIFFICULTIES,
  withCurrentDifficultyIds,
  type Difficulty,
} from "@/features/game/logic";

export const MAX_ENTRIES = 10;

export type HighScoreEntry = {
  /* The game's `startedAt` — makes recording idempotent per run. */
  id: number;
  name: string;
  guesses: number;
  elapsedMs: number;
  achievedAt: number;
};

export type RunResult = Pick<HighScoreEntry, "guesses" | "elapsedMs">;

export type Board = Record<Difficulty, HighScoreEntry[]>;

const emptyBoard = (): Board => ({
  easy: [],
  classic6: [],
  classic7: [],
  classic8: [],
  hard6: [],
  hard7: [],
  hard8: [],
});

/* Every finished practice game on one board, win or loss (0016). */
export type PracticeStats = {
  played: number;
  won: number;
  /* Games won in a row, up to the last finished one. */
  currentStreak: number;
  bestStreak: number;
  /* Wins per guess count: index 0 is a win on the first guess. */
  distribution: number[];
};

export type PracticeResult = {
  /* The game's `finishedAt` — makes counting idempotent per game. */
  id: number;
  isWon: boolean;
  guesses: number;
};

export type StatsBoard = Record<Difficulty, PracticeStats>;

function emptyStats(difficulty: Difficulty): PracticeStats {
  return {
    played: 0,
    won: 0,
    currentStreak: 0,
    bestStreak: 0,
    distribution: Array(DIFFICULTIES[difficulty].maxGuesses).fill(0),
  };
}

const emptyStatsBoard = (): StatsBoard => ({
  easy: emptyStats("easy"),
  classic6: emptyStats("classic6"),
  classic7: emptyStats("classic7"),
  classic8: emptyStats("classic8"),
  hard6: emptyStats("hard6"),
  hard7: emptyStats("hard7"),
  hard8: emptyStats("hard8"),
});

/*
 * Kept as running totals, not a list of games like the daily code's: a
 * practice game can be played any number of times a day, and a list would
 * grow without end in localStorage (0016).
 */
export function addResult(
  stats: PracticeStats,
  { isWon, guesses }: Pick<PracticeResult, "isWon" | "guesses">,
): PracticeStats {
  const currentStreak = isWon ? stats.currentStreak + 1 : 0;
  const distribution = [...stats.distribution];
  if (isWon) {
    // A win from when the difficulty had more rows keeps its own bar.
    while (distribution.length < guesses) distribution.push(0);
    distribution[guesses - 1]++;
  }

  return {
    played: stats.played + 1,
    won: stats.won + (isWon ? 1 : 0),
    currentStreak,
    bestStreak: Math.max(stats.bestStreak, currentStreak),
    distribution,
  };
}

/* Fewer guesses wins; ties broken by time, then by who got there first. */
export function compareEntries(a: HighScoreEntry, b: HighScoreEntry): number {
  return (
    a.guesses - b.guesses ||
    a.elapsedMs - b.elapsedMs ||
    a.achievedAt - b.achievedAt
  );
}

export function qualifies(entries: HighScoreEntry[], run: RunResult): boolean {
  if (entries.length < MAX_ENTRIES) return true;

  const worst = entries[entries.length - 1];

  return compareEntries({ ...worst, ...run, achievedAt: Infinity }, worst) < 0;
}

type HighScoresStore = {
  scores: Board;
  /* Wins in swap mode, kept apart: the computer plays a different game (0013). */
  swapScores: Board;
  stats: StatsBoard;
  swapStats: StatsBoard;
  /*
   * The last game counted in the stats. Only one practice game exists at a
   * time, so this alone keeps a reloaded finished game from counting twice.
   */
  lastRecordedId: number;
  lastName: string;
  addEntry: (
    difficulty: Difficulty,
    entry: Omit<HighScoreEntry, "achievedAt">,
    isSwapMode?: boolean,
  ) => void;
  recordGame: (
    difficulty: Difficulty,
    result: PracticeResult,
    isSwapMode?: boolean,
  ) => void;
  clear: () => void;
};

export function boardKey(isSwapMode: boolean): "scores" | "swapScores" {
  return isSwapMode ? "swapScores" : "scores";
}

export function statsKey(isSwapMode: boolean): "stats" | "swapStats" {
  return isSwapMode ? "swapStats" : "stats";
}

export const useHighScores = create<HighScoresStore>()(
  persist(
    (set) => ({
      scores: emptyBoard(),
      swapScores: emptyBoard(),
      stats: emptyStatsBoard(),
      swapStats: emptyStatsBoard(),
      lastRecordedId: 0,
      lastName: "",
      addEntry: (difficulty, entry, isSwapMode = false) =>
        set((state) => {
          const key = boardKey(isSwapMode);
          const existing = state[key][difficulty];
          if (existing.some((item) => item.id === entry.id)) return state;

          const entries = [...existing, { ...entry, achievedAt: Date.now() }]
            .sort(compareEntries)
            .slice(0, MAX_ENTRIES);

          return {
            [key]: { ...state[key], [difficulty]: entries },
            lastName: entry.name,
          };
        }),
      recordGame: (difficulty, result, isSwapMode = false) =>
        set((state) => {
          if (result.id === state.lastRecordedId) return state;

          const key = statsKey(isSwapMode);

          return {
            [key]: {
              ...state[key],
              [difficulty]: addResult(state[key][difficulty], result),
            },
            lastRecordedId: result.id,
          };
        }),
      /*
       * Keeps `lastRecordedId`: a finished game still on screen must not
       * count again after the stats are cleared.
       */
      clear: () =>
        set({
          scores: emptyBoard(),
          swapScores: emptyBoard(),
          stats: emptyStatsBoard(),
          swapStats: emptyStatsBoard(),
        }),
    }),
    {
      name: "app:highscores",
      /* v2: level ids were named after their colour counts (0018). */
      version: 2,
      migrate: (persistedState, version) => {
        const state = persistedState as Record<string, unknown>;
        if (version < 2) {
          for (const key of [
            "scores",
            "swapScores",
            "stats",
            "swapStats",
          ] as const) {
            const board = state[key];
            if (typeof board === "object" && board !== null) {
              state[key] = withCurrentDifficultyIds(
                board as Record<string, unknown>,
              );
            }
          }
        }

        return state as unknown as HighScoresStore;
      },
      /*
       * A save from before swap mode has no swap board, and one from before
       * a level was added has no list for it; fill them in with empty
       * ones. Stats are filled the same way, so a difficulty added later
       * starts empty.
       */
      merge: (persisted, current) => {
        const saved = persisted as Partial<HighScoresStore> | undefined;

        return {
          ...current,
          ...saved,
          scores: { ...emptyBoard(), ...saved?.scores },
          swapScores: { ...emptyBoard(), ...saved?.swapScores },
          stats: { ...emptyStatsBoard(), ...saved?.stats },
          swapStats: { ...emptyStatsBoard(), ...saved?.swapStats },
        };
      },
    },
  ),
);
