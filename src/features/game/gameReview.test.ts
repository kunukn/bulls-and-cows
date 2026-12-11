import { countVerdicts, rateGame, rateRows, reviewGame } from "./gameReview";
import {
  countCodesLeft,
  DIFFICULTIES,
  paletteFor,
  scoreGuess,
  type Color,
} from "./logic";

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

const opener: Color[] = ["red", "orange", "yellow", "green"];

test("rated rows count the same codes left as the review", () => {
  const rows = scoredAgainst(
    ["cyan", "red", "red", "purple"],
    [
      opener,
      ["red", "cyan", "purple", "red"],
      ["cyan", "red", "red", "purple"],
    ],
  );

  expect(rateRows("classic6", rows).map((row) => row.codesLeft)).toEqual(
    countCodesLeft("classic6", rows),
  );
});

test("three bulls on an opener are lucky: about 1 game in 22 does as well", () => {
  const rows = scoredAgainst(["red", "orange", "yellow", "cyan"], [opener]);
  const [row] = rateRows("classic6", rows);

  expect(row.codesLeft).toBe(20);
  expect(row.atMost).toBeCloseTo(0.046, 3);
  expect(row.luck).toBeGreaterThan(90);
});

test("the most common pins on an opener leave the most codes", () => {
  // Two cows: the largest group, 312 of 1,296.
  const rows = scoredAgainst(["orange", "red", "cyan", "cyan"], [opener]);
  const [row] = rateRows("classic6", rows);

  expect(row.codesLeft).toBe(312);
  expect(row.atMost).toBe(1);
  expect(row.atLeast).toBeCloseTo(312 / 1296, 5);
});

test("the best opener scores full skill; a near one a little less", () => {
  const secret: Color[] = ["purple", "purple", "purple", "purple"];
  const best = scoredAgainst(secret, [["red", "red", "orange", "yellow"]]);
  const near = scoredAgainst(secret, [opener]);

  expect(rateRows("classic6", best)[0].skill).toBe(100);
  expect(rateRows("classic6", near)[0].skill).toBeLessThan(100);
  expect(rateRows("classic6", near)[0].skill).toBeGreaterThan(95);
});

test("with one code left, playing it is full skill and no luck", () => {
  const winning: Color[] = ["red", "red", "yellow", "orange"];
  const rows = scoredAgainst(winning, [
    ["red", "red", "orange", "yellow"],
    ["red", "orange", "red", "yellow"],
    ["red", "yellow", "orange", "red"],
  ]);
  const before = rateRows("classic6", rows);
  expect(before.at(-1)?.codesLeft).toBe(1);

  const played = rateRows(
    "classic6",
    scoredAgainst(winning, [
      ...rows.map((row) => row.pegs as Color[]),
      winning,
    ]),
  );
  const missed = rateRows(
    "classic6",
    scoredAgainst(winning, [...rows.map((row) => row.pegs as Color[]), opener]),
  );

  expect(played.at(-1)).toMatchObject({ skill: 100, luck: null });
  expect(missed.at(-1)).toMatchObject({ skill: 0, luck: null });
});

test("a game's skill and luck are its rows' means, luck where there was any", () => {
  const row = { codesLeft: 1, atMost: 1, atLeast: 1 };

  expect(
    rateGame([
      { ...row, skill: 80, luck: 90 },
      { ...row, skill: 100, luck: null },
    ]),
  ).toEqual({ skill: 90, luck: 90 });
});
