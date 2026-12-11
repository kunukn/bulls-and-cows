import {
  consistentCodes,
  countCodesLeft,
  DIFFICULTIES,
  isScoredLike,
  paletteFor,
  type Color,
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
 * How a row's pins and choice compare with what could have happened, for the
 * story in a shared daily result (0012). The pins are judged by how many
 * codes they left, where a win leaves none; the choice by how many it would
 * leave on average.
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
  /*
   * 0–100: the share of those codes that would have left more, counting a
   * tie as half. Null when only one code was possible, so there was no luck.
   */
  luck: number | null;
  /*
   * 0–100: the fewest codes any guess would leave on average, over how many
   * this one would. 100 for the best choice.
   */
  skill: number;
};

/*
 * A code as palette indexes, with how many pegs it has of each colour: kept
 * so pinKey needn't count them again.
 */
type IndexedCode = { slots: readonly number[]; counts: Uint8Array };

function indexCode(code: readonly Color[], palette: readonly Color[]) {
  const slots = code.map((color) => palette.indexOf(color));
  const counts = new Uint8Array(palette.length);
  for (const slot of slots) counts[slot]++;

  return { slots, counts };
}

/*
 * Feedback as a number, black × KEY_BASE + white: faster than scoreGuess's
 * maps when a whole level is scored against itself (1,296² for Classic, on
 * the main thread as the daily result opens). Pegs top out at 5, so white
 * never reaches KEY_BASE.
 */
const KEY_BASE = 8;
const KEY_COUNT = 6 * KEY_BASE;

function pinKey(code: IndexedCode, guess: IndexedCode): number {
  let black = 0;
  // Index loops: entries() iterators are several times slower here.
  for (let slot = 0; slot < guess.slots.length; slot++) {
    if (code.slots[slot] === guess.slots[slot]) black++;
  }
  let shared = 0;
  for (let color = 0; color < guess.counts.length; color++) {
    shared += Math.min(code.counts[color], guess.counts[color]);
  }

  return black * KEY_BASE + shared - black;
}

// How many of the possible codes would earn each pin, by pinKey.
function groupSizes(
  possible: readonly IndexedCode[],
  guess: IndexedCode,
): Int32Array {
  const sizes = new Int32Array(KEY_COUNT);
  for (const code of possible) sizes[pinKey(code, guess)]++;

  return sizes;
}

/*
 * Codes left after a pin: its group, or none for the winning pin, since the
 * guess was the code.
 */
function leftAfter(key: number, size: number, winKey: number): number {
  return key === winKey ? 0 : size;
}

/*
 * Codes left on average. Each of a group's codes leaves the whole group, so
 * a group adds size × left; the winning group adds nothing.
 */
function expectedLeft(sizes: Int32Array, winKey: number): number {
  let sum = 0;
  let total = 0;
  for (const [key, size] of sizes.entries()) {
    sum += size * leftAfter(key, size, winKey);
    total += size;
  }

  return total === 0 ? 0 : sum / total;
}

/*
 * Every code that can be played, since a guess needn't fit the clues. Row 1
 * always starts from every code, so its best is kept per level: Classic's
 * is 1,296² scorings.
 */
const bestFromStart = new Map<Difficulty, number>();

function bestExpectedLeft(
  difficulty: Difficulty,
  allCodes: readonly IndexedCode[],
  possible: readonly IndexedCode[],
  winKey: number,
): number {
  const isStart = possible.length === allCodes.length;
  const cached = isStart ? bestFromStart.get(difficulty) : undefined;
  if (cached !== undefined) return cached;

  let best = Infinity;
  for (const guess of allCodes) {
    best = Math.min(best, expectedLeft(groupSizes(possible, guess), winKey));
  }
  if (isStart) bestFromStart.set(difficulty, best);

  return best;
}

export function rateRows(
  difficulty: Difficulty,
  guesses: readonly ScoredRow[],
): RowRating[] {
  const palette = paletteFor(difficulty);
  const winKey = DIFFICULTIES[difficulty].pegs * KEY_BASE;
  const allCodes = consistentCodes(difficulty, []).map((code) =>
    indexCode(code, palette),
  );
  let possible = allCodes;

  return guesses.map((row) => {
    const guess = indexCode(row.pegs, palette);
    const total = possible.length;
    const sizes = groupSizes(possible, guess);
    const actualKey = row.black * KEY_BASE + row.white;
    const actual = leftAfter(actualKey, sizes[actualKey], winKey);
    let fewer = 0;
    let same = 0;
    for (const [key, size] of sizes.entries()) {
      const left = leftAfter(key, size, winKey);
      if (size > 0 && left < actual) fewer += size;
      if (size > 0 && left === actual) same += size;
    }
    const more = total - fewer - same;
    const expected = expectedLeft(sizes, winKey);
    const best = bestExpectedLeft(difficulty, allCodes, possible, winKey);
    possible = possible.filter((code) => pinKey(code, guess) === actualKey);

    return {
      codesLeft: possible.length,
      atMost: total === 0 ? 1 : (fewer + same) / total,
      atLeast: total === 0 ? 1 : (more + same) / total,
      luck: total > 1 ? Math.round((100 * (more + same / 2)) / total) : null,
      skill: expected === 0 ? 100 : Math.round((100 * best) / expected),
    };
  });
}

/*
 * The game's skill and luck: the mean of its rows'. Rows with one code
 * possible have no luck to count.
 */
export function rateGame(rows: readonly RowRating[]): {
  skill: number;
  luck: number | null;
} {
  const lucks = rows.flatMap(({ luck }) => (luck === null ? [] : [luck]));
  const mean = (values: readonly number[]) =>
    Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);

  return {
    skill: rows.length === 0 ? 0 : mean(rows.map(({ skill }) => skill)),
    luck: lucks.length === 0 ? null : mean(lucks),
  };
}
