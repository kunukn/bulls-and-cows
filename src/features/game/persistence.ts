import {
  isDailyRowCount,
  UNRECORDED_MAX_GUESSES,
} from "@/features/daily/daily";
import type { SnapshotFrom } from "xstate";
import {
  cryptoRandomInt,
  DIFFICULTIES,
  paletteFor,
  type Color,
  type Difficulty,
} from "./logic";
import { gameMachine, maxGuessesFor, type GameContext } from "./machine";
import { isPracticeRowCount } from "./streakRows";

export const GAME_STORAGE_KEY = "app:game";
/* Bump when the saved shape changes; other versions are dropped, not migrated. */
const GAME_STORAGE_VERSION = 1;

const STATE_VALUES = ["playing", "won", "lost"] as const;

type StateValue = (typeof STATE_VALUES)[number];

type SavedGame = {
  version: number;
  value: StateValue;
  /*
   * Saves from before streak rows have no `dailyMaxGuesses`: they had 7.
   * Saves from before Streak challenge have no `practiceMaxGuesses`: they
   * had every row (0019).
   */
  context: Omit<
    GameContext,
    "randomInt" | "dailyMaxGuesses" | "practiceMaxGuesses"
  > &
    Partial<Pick<GameContext, "dailyMaxGuesses" | "practiceMaxGuesses">>;
};

type GameSnapshot = SnapshotFrom<typeof gameMachine>;

/*
 * Saves only the state value and plain context, not XState's internal
 * snapshot shape, so an XState upgrade can't invalidate stored games.
 * `randomInt` is a function and is re-attached on load.
 */
export function saveGame(
  snapshot: GameSnapshot,
  storageKey = GAME_STORAGE_KEY,
): void {
  const { randomInt: _randomInt, ...context } = snapshot.context;
  const saved: SavedGame = {
    version: GAME_STORAGE_VERSION,
    value: snapshot.value as StateValue,
    context,
  };

  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
  } catch {
    // Storage full or blocked (private mode): the game still plays, unsaved.
  }
}

/* Returns a restorable snapshot, or undefined to start a fresh game. */
export function loadGame(
  storageKey = GAME_STORAGE_KEY,
): GameSnapshot | undefined {
  let saved: unknown;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
  } catch {
    return undefined;
  }
  if (!isSavedGame(saved)) return undefined;

  const { dailyNumber, dailyMaxGuesses, practiceMaxGuesses } = saved.context;

  return gameMachine.resolveState({
    value: saved.value,
    context: {
      ...saved.context,
      dailyMaxGuesses:
        dailyNumber === null
          ? null
          : (dailyMaxGuesses ?? UNRECORDED_MAX_GUESSES),
      practiceMaxGuesses: practiceMaxGuesses ?? null,
      randomInt: cryptoRandomInt,
    },
  });
}

function isSlot(value: unknown, length: number): value is number {
  return (
    Number.isInteger(value) &&
    (value as number) >= 0 &&
    (value as number) < length
  );
}

function isColorRow(
  value: unknown,
  length: number,
  palette: readonly Color[],
): value is Color[] {
  return (
    Array.isArray(value) &&
    value.length === length &&
    value.every((peg) => palette.includes(peg))
  );
}

function isSavedGame(value: unknown): value is SavedGame {
  if (typeof value !== "object" || value === null) return false;

  const saved = value as Partial<SavedGame>;
  if (saved.version !== GAME_STORAGE_VERSION) return false;

  if (!STATE_VALUES.includes(saved.value as StateValue)) return false;

  const context = saved.context;
  if (typeof context !== "object" || context === null) return false;

  if (!Object.hasOwn(DIFFICULTIES, context.difficulty)) return false;

  const difficulty = context.difficulty as Difficulty;
  const { pegs } = DIFFICULTIES[difficulty];
  /*
   * Pegs must come from the difficulty's own palette: a colour it doesn't
   * offer would make the game impossible to win.
   */
  const palette = paletteFor(difficulty);
  const isDailyNumber =
    context.dailyNumber === null || Number.isInteger(context.dailyNumber);
  if (!isDailyNumber) return false;

  const isDailyMaxGuesses =
    context.dailyMaxGuesses === undefined ||
    (context.dailyNumber === null
      ? context.dailyMaxGuesses === null
      : isDailyRowCount(context.dailyMaxGuesses));
  if (!isDailyMaxGuesses) return false;

  const isPracticeMaxGuesses =
    context.practiceMaxGuesses === undefined ||
    context.practiceMaxGuesses === null ||
    (context.dailyNumber === null &&
      isPracticeRowCount(difficulty, context.practiceMaxGuesses));
  if (!isPracticeMaxGuesses) return false;

  const rowLimit = maxGuessesFor({
    difficulty,
    dailyNumber: context.dailyNumber,
    dailyMaxGuesses: context.dailyMaxGuesses ?? null,
    practiceMaxGuesses: context.practiceMaxGuesses ?? null,
  });

  return (
    isColorRow(context.secret, pegs, palette) &&
    Array.isArray(context.current) &&
    context.current.length === pegs &&
    context.current.every((peg) => peg === null || palette.includes(peg)) &&
    Array.isArray(context.guesses) &&
    // A game still in play always has a row left.
    context.guesses.length <=
      (saved.value === "playing" ? rowLimit - 1 : rowLimit) &&
    context.guesses.every(
      (guess) =>
        isColorRow(guess.pegs, pegs, palette) &&
        typeof guess.black === "number" &&
        typeof guess.white === "number",
    ) &&
    (context.target === null || isSlot(context.target, pegs)) &&
    Array.isArray(context.placed) &&
    context.placed.every((slot) => isSlot(slot, pegs)) &&
    typeof context.startedAt === "number" &&
    typeof context.finishedAt === "number" &&
    typeof context.isSwapMode === "boolean"
  );
}
