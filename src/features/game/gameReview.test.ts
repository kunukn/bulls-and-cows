import { countVerdicts, reviewGame } from "./gameReview";
import { DIFFICULTIES, paletteFor, scoreGuess, type Color } from "./logic";

function scoredAgainst(secret: readonly Color[], guesses: Color[][]) {
  return guesses.map((pegs) => ({ pegs, ...scoreGuess(secret, pegs) }));
}

test("the start count is every code the level allows", () => {
  // Easy has no repeats: 6 × 5 × 4 × 3.
  expect(reviewGame("easy", [], false).start).toBe(360);
  expect(reviewGame("classic6", [], false).start).toBe(6 ** 4);
  expect(reviewGame("hard8", [], false).start).toBe(8 ** 5);
});

const { pegs } = DIFFICULTIES.classic6;
const [first, second, third] = paletteFor("classic6");
// The code is all one colour, so all-of-one-colour guesses score 0 or win.
const secret = Array.from({ length: pegs }, () => third);
const allOf = (color: Color) => Array.from({ length: pegs }, () => color);
const mixed = (a: Color, b: Color) =>
  Array.from({ length: pegs }, (_, slot) => (slot % 2 ? a : b));

test("a guess that fits every earlier clue fits, and narrows the codes", () => {
  const rows = scoredAgainst(secret, [allOf(first), allOf(second)]);
  const review = reviewGame("classic6", rows, false).rows;

  expect(review.map((row) => row.verdict)).toEqual(["fit", "fit"]);
  expect(review[1].codesLeft).toBeLessThan(review[0].codesLeft ?? 0);
});

test("a guess that ruled nothing out is wasted, its count unchanged", () => {
  // The repeat can't be the code: the first guess's pins already ruled it out.
  const rows = scoredAgainst(secret, [allOf(first), allOf(first)]);
  const review = reviewGame("classic6", rows, false).rows;

  expect(review[1]).toEqual({
    verdict: "wasted",
    codesLeft: review[0].codesLeft,
  });
});

test("a guess that broke a clue but still ruled codes out missed one", () => {
  /*
   * After "no first colour", a guess half of the first colour can't be the
   * code, but its pins still say something about the second colour.
   */
  const rows = scoredAgainst(secret, [allOf(first), mixed(first, second)]);
  const review = reviewGame("classic6", rows, false).rows;

  expect(review[1].verdict).toBe("missed");
  expect(review[1].codesLeft).toBeLessThan(review[0].codesLeft ?? 0);
});

test("the winning row fits and has no count, even when one code was left", () => {
  // Missing with every other colour leaves the code as the only one.
  const others = paletteFor("classic6").filter((color) => color !== third);
  const misses = others.map((color) => allOf(color));
  const rows = scoredAgainst(secret, [...misses, secret]);
  const review = reviewGame("classic6", rows, true).rows;

  expect(review.at(-2)?.codesLeft).toBe(1);
  expect(review.at(-1)).toEqual({ verdict: "fit", codesLeft: null });
});

test("a lost game keeps its last row's count: the code was among them", () => {
  const rows = scoredAgainst(secret, [allOf(first), allOf(second)]);
  const review = reviewGame("classic6", rows, false).rows;

  expect(review[1].codesLeft).toBeGreaterThanOrEqual(1);
});

test("the summary counts each verdict", () => {
  const rows = scoredAgainst(secret, [
    allOf(first),
    allOf(first),
    mixed(first, second),
    secret,
  ]);

  expect(countVerdicts(reviewGame("classic6", rows, true))).toEqual({
    fit: 2,
    missed: 1,
    wasted: 1,
  });
});
