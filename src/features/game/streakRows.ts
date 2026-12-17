import { DIFFICULTIES, type Difficulty } from "./logic";

/* Wins in a row that cap one row on the next practice board (0019). */
export const STREAK_CAP_WINS = 3;

/* Wins in a row that cap two, with a fixed code (0019). */
export const LONG_STREAK_CAP_WINS = 10;

/*
 * Rows of the next practice board when Streak challenge is on: one fewer
 * from 3 wins in a row, two from 10. Against the Sneaky computer one fewer
 * at most, since it costs about two guesses. Every capped board is always
 * winnable (0019).
 */
export function practiceRows(
  difficulty: Difficulty,
  isSwapMode: boolean,
  streak: number,
): number {
  const { maxGuesses } = DIFFICULTIES[difficulty];
  if (streak < STREAK_CAP_WINS) return maxGuesses;

  if (streak < LONG_STREAK_CAP_WINS || isSwapMode) return maxGuesses - 1;

  return maxGuesses - 2;
}

/* Whether `value` is a row count `practiceRows` can deal on `difficulty`. */
export function isPracticeRowCount(
  difficulty: Difficulty,
  value: unknown,
): value is number {
  const { maxGuesses } = DIFFICULTIES[difficulty];

  return (
    Number.isInteger(value) &&
    (value as number) >= maxGuesses - 2 &&
    (value as number) <= maxGuesses
  );
}
