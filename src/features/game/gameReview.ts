import {
  consistentCodes,
  countCodesLeft,
  isScoredLike,
  type Difficulty,
  type ScoredRow,
} from "./logic";

/*
 * How a guess used the clues before it (0014): it fit every one, so it
 * could have been the code; it missed one but still ruled codes out; or it
 * ruled nothing out. Judged by the choice, not by the pins it happened to
 * get, so luck never changes a verdict.
 */
export const GUESS_VERDICTS = ["fit", "missed", "wasted"] as const;

export type GuessVerdict = (typeof GUESS_VERDICTS)[number];

export type RowReview = {
  verdict: GuessVerdict;
  /*
   * Codes still possible after the guess. Null on the winning row: the one
   * left is the one it played, which its pins already say.
   */
  codesLeft: number | null;
};

export type GameReview = {
  // Every code the level allows, beside the secret row.
  start: number;
  rows: RowReview[];
};

/*
 * Fit first: a winning guess can leave the count at 1, where it already
 * was, yet it fit every clue.
 */
function judge(fits: boolean, before: number, after: number): GuessVerdict {
  if (fits) return "fit";

  return after === before ? "wasted" : "missed";
}

export function reviewGame(
  difficulty: Difficulty,
  guesses: readonly ScoredRow[],
  isWon: boolean,
): GameReview {
  const start = consistentCodes(difficulty, []).length;
  const counts = countCodesLeft(difficulty, guesses);
  const rows = guesses.map((guess, index): RowReview => {
    const before = index === 0 ? start : counts[index - 1];
    const fits = guesses
      .slice(0, index)
      .every((earlier) => isScoredLike(guess.pegs, earlier));
    const verdict = judge(fits, before, counts[index]);
    const isWinning = isWon && index === guesses.length - 1;

    return { verdict, codesLeft: isWinning ? null : counts[index] };
  });

  return { start, rows };
}

/* How many guesses got each verdict, for the result panel's summary. */
export function countVerdicts(
  review: GameReview,
): Record<GuessVerdict, number> {
  const counts: Record<GuessVerdict, number> = { fit: 0, missed: 0, wasted: 0 };
  for (const { verdict } of review.rows) counts[verdict]++;

  return counts;
}
