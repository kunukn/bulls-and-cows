import {
  consistentCodes,
  countCodesLeft,
  type Difficulty,
  type ScoredRow,
} from "./logic";

/* One number in the margin of a finished practice board (0014). */
export type CodesLeftNote = {
  count: number;
  // The guess ruled no code out, so the count above it stands.
  isWasted: boolean;
};

export type CodesLeftNotes = {
  // Every code the level allows, beside the secret row.
  start: number;
  // One per guess; null on the winning row.
  rows: (CodesLeftNote | null)[];
};

/*
 * How many codes fit before the first guess, then after each one (0014).
 * The winning row gets no note: the one code left is the one it played,
 * which its pins already say.
 */
export function codesLeftNotes(
  difficulty: Difficulty,
  guesses: readonly ScoredRow[],
  isWon: boolean,
): CodesLeftNotes {
  const start = consistentCodes(difficulty, []).length;
  const counts = countCodesLeft(difficulty, guesses);
  const rows = counts.map((count, index) => {
    if (isWon && index === counts.length - 1) return null;

    const before = index === 0 ? start : counts[index - 1];

    return { count, isWasted: count === before };
  });

  return { start, rows };
}
