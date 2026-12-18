import { DIFFICULTIES, type Difficulty } from "./logic";

/* Wins in a row that cap one row on the next practice board (0019). */
export const STREAK_CAP_WINS = 3;

/* Wins in a row that cap two, with a fixed code (0019). */
export const LONG_STREAK_CAP_WINS = 10;

/*
 * The fewest rows a level is always winnable in, where two rows fewer would
 * go below it: the 6 rows of Easy 4 and Easy Mini can lose one, not two
 * (docs/research/2026-12-18-easy-4.md, 2026-12-17-easy-mini.md). Easy 4 can
 * be won within 4, but only by doubling colours in a guess, which a player
 * still learning won't think of.
 */
const FEWEST_ROWS: Partial<Record<Difficulty, number>> = {
  easy4: 5,
  easyMini: 5,
};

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

  return Math.max(maxGuesses - 2, FEWEST_ROWS[difficulty] ?? 0);
}

/* Whether `value` is a row count `practiceRows` can deal on `difficulty`. */
export function isPracticeRowCount(
  difficulty: Difficulty,
  value: unknown,
): value is number {
  const { maxGuesses } = DIFFICULTIES[difficulty];
  const fewestRows = Math.max(maxGuesses - 2, FEWEST_ROWS[difficulty] ?? 0);

  return (
    Number.isInteger(value) &&
    (value as number) >= fewestRows &&
    (value as number) <= maxGuesses
  );
}
