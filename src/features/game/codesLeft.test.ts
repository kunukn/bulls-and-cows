import { codesLeftNotes } from "./codesLeft";
import { DIFFICULTIES, paletteFor, scoreGuess, type Color } from "./logic";

function scoredAgainst(secret: readonly Color[], guesses: Color[][]) {
  return guesses.map((pegs) => ({ pegs, ...scoreGuess(secret, pegs) }));
}

test("the start count is every code the level allows", () => {
  // Easy has no repeats: 6 × 5 × 4 × 3.
  expect(codesLeftNotes("easy", [], false).start).toBe(360);
  expect(codesLeftNotes("classic", [], false).start).toBe(6 ** 4);
  expect(codesLeftNotes("hard", [], false).start).toBe(8 ** 5);
});

const { pegs } = DIFFICULTIES.classic;
const [first, second, third] = paletteFor("classic");
const secret = Array.from({ length: pegs }, () => third);
const allOf = (color: Color) => Array.from({ length: pegs }, () => color);

test("a guess the pins had ruled out, removing nothing, is wasted", () => {
  // The second guess repeats the first: it can't rule out anything new.
  const rows = scoredAgainst(secret, [allOf(first), allOf(first)]);
  const notes = codesLeftNotes("classic", rows, false).rows;

  expect(notes[0]?.isWasted).toBe(false);
  expect(notes[1]).toEqual({ count: notes[0]?.count, isWasted: true });
});

test("a guess that narrows the codes down isn't wasted", () => {
  const rows = scoredAgainst(secret, [allOf(first), allOf(second)]);
  const notes = codesLeftNotes("classic", rows, false).rows;

  expect(notes.map((note) => note?.isWasted)).toEqual([false, false]);
});

test("the winning row has no note: its pins already say the code", () => {
  const rows = scoredAgainst(secret, [
    allOf(first),
    allOf(second),
    allOf(third),
  ]);
  const notes = codesLeftNotes("classic", rows, true).rows;

  expect(notes).toHaveLength(3);
  expect(notes[2]).toBeNull();
});

test("a lost game keeps its last row's note: the code was among them", () => {
  const rows = scoredAgainst(secret, [allOf(first), allOf(second)]);
  const notes = codesLeftNotes("classic", rows, false).rows;

  expect(notes[1]).not.toBeNull();
  expect(notes[1]?.count).toBeGreaterThanOrEqual(1);
});
