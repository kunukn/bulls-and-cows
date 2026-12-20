import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DIFFICULTIES, type Difficulty } from "@/features/game/logic";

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
  easy4: [],
  easy: [],
  easyMini: [],
  classic4: [],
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
  easy4: emptyStats("easy4"),
  easy: emptyStats("easy"),
  easyMini: emptyStats("easyMini"),
  classic4: emptyStats("classic4"),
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
  /* Fills in the name field on the next win; empty when there's none. */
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
  forgetLastName: () => void;
  clear: () => void;
};

export function boardKey(isSwapMode: boolean): "scores" | "swapScores" {
  return isSwapMode ? "swapScores" : "scores";
}

export function statsKey(isSwapMode: boolean): "stats" | "swapStats" {
  return isSwapMode ? "swapStats" : "stats";
}

type PracticeData = Pick<
  HighScoresStore,
  "scores" | "swapScores" | "stats" | "swapStats"
>;

const hasRuns = (board: Board) =>
  Object.values(board).some((entries) => entries.length > 0);

const hasGames = (board: StatsBoard) =>
  Object.values(board).some((stats) => stats.played > 0);

/* Whether there's practice data to clear or export: a listed run or a counted game. */
export function hasPracticeData(state: PracticeData): boolean {
  return (
    hasRuns(state.scores) ||
    hasRuns(state.swapScores) ||
    hasGames(state.stats) ||
    hasGames(state.swapStats)
  );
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
      forgetLastName: () => set({ lastName: "" }),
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
      version: 1,
      /*
       * No migrations: a save of another version starts fresh. Returning an
       * empty save (rather than leaving migrate out) drops it without
       * zustand's console error, and rewrites storage at this version.
       */
      migrate: () => ({}) as HighScoresStore,
      /*
       * Every level gets a list and stats, even where the save has none,
       * so one missing key can't break the page.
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
