import {
  useDailyResults,
  type DailyResult,
  type DailyResults,
} from "@/features/daily/store";
import { DAILY_MAX_GUESSES, STREAK_MAX_GUESSES } from "@/features/daily/daily";
import {
  DIFFICULTIES,
  DIFFICULTY_KEYS,
  type Difficulty,
} from "@/features/game/logic";
import {
  compareEntries,
  MAX_ENTRIES,
  useHighScores,
  type Board,
  type HighScoreEntry,
  type PracticeStats,
  type StatsBoard,
} from "./store";

/*
 * Moving stats between devices as a file (0017). The file holds what the
 * stats are made of: every finished daily code, and the practice lists and
 * totals. Games in progress and settings stay on their device.
 *
 * Built to grow without breaking files already saved:
 * - Its own shape, not a copy of localStorage, so a store can change how it
 *   saves without old files going stale.
 * - Objects with named fields all the way down: one section per feature,
 *   days keyed by number, lists of objects with ids. A new field or section
 *   is just added; an app that doesn't know it ignores it.
 * - `version` changes only when a field changes meaning. A file from a newer
 *   version is refused rather than half read.
 */

const FILE_KIND = "tyrko-stats";
const FILE_VERSION = 1;

type Practice = {
  scores: Board;
  swapScores: Board;
  stats: StatsBoard;
  swapStats: StatsBoard;
};

const PRACTICE_SECTIONS = [
  "scores",
  "swapScores",
  "stats",
  "swapStats",
] as const satisfies (keyof Practice)[];

export type StatsFile = {
  kind: typeof FILE_KIND;
  version: number;
  /* ISO time, so a person can tell two files apart. */
  exportedAt: string;
  daily: { results: DailyResults };
  practice: Practice;
};

/* This device's stats, ready to save as a file. */
export function exportStats(now = new Date()): StatsFile {
  const { scores, swapScores, stats, swapStats } = useHighScores.getState();

  return {
    kind: FILE_KIND,
    version: FILE_VERSION,
    exportedAt: now.toISOString(),
    daily: { results: useDailyResults.getState().results },
    practice: { scores, swapScores, stats, swapStats },
  };
}

/* "tyrko-stats-2026-12-07.json", dated by the local day. */
export function statsFileName(date = new Date()): string {
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

  return `tyrko-stats-${day}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isDailyResult(value: unknown): value is DailyResult {
  if (!isRecord(value)) return false;

  // Results from before streak rows have no row count: they had 7.
  const maxGuesses = value.maxGuesses ?? DAILY_MAX_GUESSES;
  const isRowCount =
    maxGuesses === DAILY_MAX_GUESSES || maxGuesses === STREAK_MAX_GUESSES;

  return (
    isRowCount &&
    typeof value.isWon === "boolean" &&
    isGuessCount(value.guesses, maxGuesses) &&
    isCount(value.elapsedMs)
  );
}

/* A guess count the level's rows allow, so it has a bar in the charts. */
function isGuessCount(value: unknown, maxGuesses: number): value is number {
  return isCount(value) && value >= 1 && value <= maxGuesses;
}

function isEntry(
  value: unknown,
  difficulty: Difficulty,
): value is HighScoreEntry {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    isGuessCount(value.guesses, DIFFICULTIES[difficulty].maxGuesses) &&
    isCount(value.elapsedMs) &&
    typeof value.achievedAt === "number"
  );
}

function isStats(
  value: unknown,
  difficulty: Difficulty,
): value is PracticeStats {
  return (
    isRecord(value) &&
    isCount(value.played) &&
    isCount(value.won) &&
    isCount(value.currentStreak) &&
    isCount(value.bestStreak) &&
    Array.isArray(value.distribution) &&
    value.distribution.length === DIFFICULTIES[difficulty].maxGuesses &&
    value.distribution.every(isCount)
  );
}

/* Only valid days; a day number is a whole number, as `dailyNumber()` makes. */
function readDaily(value: unknown): DailyResults {
  const results: DailyResults = {};
  if (!isRecord(value)) return results;

  for (const [day, result] of Object.entries(value)) {
    if (Number.isInteger(Number(day)) && isDailyResult(result)) {
      results[Number(day)] = result;
    }
  }

  return results;
}

/* A board with only valid entries; a difficulty the file lacks is empty. */
function readBoard(value: unknown): Board {
  const board = isRecord(value) ? value : {};

  return Object.fromEntries(
    DIFFICULTY_KEYS.map((difficulty) => {
      const entries = board[difficulty];

      return [
        difficulty,
        Array.isArray(entries)
          ? entries.filter((entry) => isEntry(entry, difficulty))
          : [],
      ];
    }),
  ) as Board;
}

/* Only valid totals; a difficulty without them is left out, not zeroed. */
function readStats(value: unknown): Partial<StatsBoard> {
  const board = isRecord(value) ? value : {};

  return Object.fromEntries(
    DIFFICULTY_KEYS.filter((difficulty) =>
      isStats(board[difficulty], difficulty),
    ).map((difficulty) => [difficulty, board[difficulty]]),
  );
}

type ParsedStats = {
  daily: DailyResults;
  practice: {
    scores: Board;
    swapScores: Board;
    stats: Partial<StatsBoard>;
    swapStats: Partial<StatsBoard>;
  };
};

/* A stats file's contents, or null when the text isn't one. */
export function parseStatsFile(text: string): ParsedStats | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (
    !isRecord(data) ||
    data.kind !== FILE_KIND ||
    !Number.isInteger(data.version) ||
    (data.version as number) < 1 ||
    (data.version as number) > FILE_VERSION
  ) {
    return null;
  }

  /*
   * Every section an export writes must be there as an object, so a file
   * that would import nothing is refused instead of reported as imported.
   * Inside a section a broken day or entry is only dropped.
   */
  const { daily, practice } = data;
  if (!isRecord(daily) || !isRecord(daily.results)) return null;

  if (
    !isRecord(practice) ||
    !PRACTICE_SECTIONS.every((section) => isRecord(practice[section]))
  ) {
    return null;
  }

  return {
    daily: readDaily(daily.results),
    practice: {
      scores: readBoard(practice.scores),
      swapScores: readBoard(practice.swapScores),
      stats: readStats(practice.stats),
      swapStats: readStats(practice.swapStats),
    },
  };
}

/*
 * Days from both; a day this device already has keeps its own result, since
 * a daily code gets one try (0012).
 */
function mergeDaily(current: DailyResults, imported: DailyResults) {
  return { ...imported, ...current };
}

/* Both lists in one, each run once, cut back to the best ten. */
function mergeBoard(current: Board, imported: Board): Board {
  return Object.fromEntries(
    DIFFICULTY_KEYS.map((difficulty) => {
      const ids = new Set(current[difficulty].map((entry) => entry.id));
      const entries = [
        ...current[difficulty],
        ...imported[difficulty].filter((entry) => !ids.has(entry.id)),
      ]
        .sort(compareEntries)
        .slice(0, MAX_ENTRIES);

      return [difficulty, entries];
    }),
  ) as Board;
}

/*
 * Totals can't be added up without counting a game twice when the same file
 * is imported again, so the side with more games played is kept (0017).
 */
function mergeStats(
  current: StatsBoard,
  imported: Partial<StatsBoard>,
): StatsBoard {
  return Object.fromEntries(
    DIFFICULTY_KEYS.map((difficulty) => {
      const theirs = imported[difficulty];
      const ours = current[difficulty];

      return [
        difficulty,
        theirs && theirs.played > ours.played ? theirs : ours,
      ];
    }),
  ) as StatsBoard;
}

/* Adds a stats file to this device's stats; importing it again adds nothing. */
export function importStats({ daily, practice }: ParsedStats) {
  useDailyResults.setState((state) => ({
    results: mergeDaily(state.results, daily),
  }));
  useHighScores.setState((state) => ({
    scores: mergeBoard(state.scores, practice.scores),
    swapScores: mergeBoard(state.swapScores, practice.swapScores),
    stats: mergeStats(state.stats, practice.stats),
    swapStats: mergeStats(state.swapStats, practice.swapStats),
  }));
}
