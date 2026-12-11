import {
  consistentCodes,
  countCodesLeft,
  DIFFICULTIES,
  isScoredLike,
  scoreGuess,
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

/*
 * How a row's pins compare with the pins the other possible codes would have
 * earned, for the story in a shared daily result (0012). Pins are judged by
 * how many codes they left, where a win leaves none.
 */
export type RowRating = {
  // Codes still possible after the row; 1 on a winning row.
  codesLeft: number;
  /*
   * The share of the codes possible before the row whose pins would have
   * left as few codes as this row's did, or fewer: small means lucky.
   */
  atMost: number;
  // The same, for as many codes or more: small means unlucky.
  atLeast: number;
};

export function rateRows(
  difficulty: Difficulty,
  guesses: readonly ScoredRow[],
): RowRating[] {
  const winKey = `${DIFFICULTIES[difficulty].pegs}:0`;
  let possible = consistentCodes(difficulty, []);

  return guesses.map((row) => {
    const total = possible.length;
    // How many of the possible codes would earn each pin.
    const sizes = new Map<string, number>();
    for (const code of possible) {
      const { black, white } = scoreGuess(code, row.pegs);
      const key = `${black}:${white}`;
      sizes.set(key, (sizes.get(key) ?? 0) + 1);
    }
    // Codes left after a pin; none after the winning one: the guess was it.
    const leftAfter = (key: string, size: number) =>
      key === winKey ? 0 : size;
    const actualKey = `${row.black}:${row.white}`;
    const actual = leftAfter(actualKey, sizes.get(actualKey) ?? 0);
    let fewer = 0;
    let same = 0;
    for (const [key, size] of sizes) {
      const left = leftAfter(key, size);
      if (left < actual) fewer += size;
      if (left === actual) same += size;
    }
    const more = total - fewer - same;
    possible = possible.filter((code) => isScoredLike(code, row));

    return {
      codesLeft: possible.length,
      atMost: total === 0 ? 1 : (fewer + same) / total,
      atLeast: total === 0 ? 1 : (more + same) / total,
    };
  });
}
