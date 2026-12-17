import {
  composeUrl,
  marksIn,
  SHARE_NETWORKS,
  shareText,
} from "@/features/daily/share";
import { rateRows, type RowRating } from "@/features/game/gameReview";
import { DIFFICULTIES, scoreGuess, type Color } from "@/features/game/logic";
import { expect, test } from "vitest";
import { DAILY_DIFFICULTY, STREAK_MAX_GUESSES } from "./daily";

const { pegs: PEGS } = DIFFICULTIES[DAILY_DIFFICULTY];
const MAX = STREAK_MAX_GUESSES;

/*
 * Rows of ordinary luck: no mark but the win's own and 🎯 on a row that
 * leaves one code.
 */
function plainRows(counts: readonly number[]): RowRating[] {
  return counts.map((codesLeft) => ({
    codesLeft,
    atMost: 0.5,
    atLeast: 0.5,
  }));
}

test("one line per guess, bulls then cows then misses", () => {
  const text = shareText({
    dailyNumber: 3,
    maxGuesses: MAX,
    guesses: [
      { black: 0, white: 0 },
      { black: 1, white: 2 },
      { black: PEGS, white: 0 },
    ],
    rows: plainRows([256, 2, 1]),
    pegs: PEGS,
    streak: 0,
    url: "https://www.tyrko.app/daily",
  });

  expect(text).toBe(
    [
      `tyrko 3 3/${MAX}`,
      "",
      "◽◽◽◽ 256",
      "⚫⚪⚪◽ 2",
      "⚫⚫⚫⚫ 🪙",
      "",
      "https://www.tyrko.app/daily",
    ].join("\n"),
  );
});

const RESULT = {
  dailyNumber: 3,
  maxGuesses: MAX,
  guesses: [
    { black: 1, white: 2 },
    { black: PEGS, white: 0 },
  ],
  rows: plainRows([2, 1]),
  pegs: PEGS,
  streak: 0,
  url: "https://www.tyrko.app/daily",
};

test("the Threads text uses text circles, as its post link breaks emoji", () => {
  expect(shareText({ ...RESULT, network: "threads" })).toBe(
    [
      `tyrko 3 2/${MAX}`,
      "",
      "●◎◎○ 2",
      "●●●●",
      "",
      "https://www.tyrko.app/daily",
    ].join("\n"),
  );
});

test.each(["x", "bluesky"] as const)(
  "the %s text keeps the emoji of the share sheet",
  (network) => {
    expect(shareText({ ...RESULT, network })).toBe(shareText(RESULT));
  },
);

test.each(SHARE_NETWORKS)(
  "the %s post link carries the whole result, intact",
  (network) => {
    // "&" would end the parameter, "+" would read as a space if left raw.
    const text = "Tyr & Ko · 1+1\n\n⚫⚪◽◽\n\nhttps://www.tyrko.app/daily";
    const url = new URL(composeUrl(network, text));

    expect([...url.searchParams.keys()]).toEqual(["text"]);
    // Decoded the strict way, so a "+" written for a space shows up here.
    expect(decodeURIComponent(url.search.slice("?text=".length))).toBe(text);
  },
);

test("a loss keeps the count on its last row: the code was among those", () => {
  const text = shareText({
    dailyNumber: 3,
    maxGuesses: MAX,
    guesses: [
      { black: 2, white: 1 },
      { black: PEGS - 1, white: 0 },
    ],
    rows: plainRows([20, 3]),
    pegs: PEGS,
    streak: 0,
    url: "https://www.tyrko.app/daily",
  });

  expect(text.split("\n").slice(2, 4)).toEqual(["⚫⚫⚪◽ 20", "⚫⚫⚫◽ 3"]);
});

test("a loss scores X, not the guesses it took", () => {
  const text = shareText({
    ...RESULT,
    guesses: [{ black: PEGS - 1, white: 0 }],
    rows: plainRows([3]),
  });

  expect(text.split("\n")[0]).toBe(`tyrko 3 X/${MAX}`);
});

test("the day number is never grouped: tyrko 1,234 would split the search", () => {
  const text = shareText({ ...RESULT, dailyNumber: 1234 });

  expect(text.split("\n")[0]).toBe(`tyrko 1234 2/${MAX}`);
});

test("a streak follows the score, as a flame where emoji work", () => {
  const heading = shareText({ ...RESULT, streak: 5 }).split("\n")[0];

  expect(heading).toBe(`tyrko 3 2/${MAX} · 🔥5`);
});

test("the Threads text gives the streak as ×: its link breaks the flame", () => {
  const heading = shareText({
    ...RESULT,
    streak: 5,
    network: "threads",
  }).split("\n")[0];

  expect(heading).toBe(`tyrko 3 2/${MAX} · ×5`);
});

test("the Threads text skips a 1-day streak too", () => {
  const heading = shareText({
    ...RESULT,
    streak: 1,
    network: "threads",
  }).split("\n")[0];

  expect(heading).toBe(`tyrko 3 2/${MAX}`);
});

test("no streak, no mention: the first line is name, day and score", () => {
  expect(shareText(RESULT).split("\n")[0]).toBe(`tyrko 3 2/${MAX}`);
});

test("a 1-day streak isn't shared: 🔥1 beside the score reads like a game count", () => {
  expect(shareText({ ...RESULT, streak: 1 }).split("\n")[0]).toBe(
    `tyrko 3 2/${MAX}`,
  );
  expect(shareText({ ...RESULT, streak: 2 }).split("\n")[0]).toBe(
    `tyrko 3 2/${MAX} · 🔥2`,
  );
});

/* A win on the second guess, after `before` codes were left. */
function secondGuessWin(before: number, network?: "threads") {
  const text = shareText({
    ...RESULT,
    rows: plainRows([before, 1]),
    network,
  });

  return text.split("\n")[3];
}

test("a win from one code left gets no mark: 🎯 already says it was worked out", () => {
  expect(secondGuessWin(1)).toBe("⚫⚫⚫⚫");
});

test("a win from 2 codes left gets a coin: a pick between two", () => {
  expect(secondGuessWin(2)).toBe("⚫⚫⚫⚫ 🪙");
});

test("a win from 3 or 4 codes left gets a die: a pick among a few", () => {
  expect(secondGuessWin(3)).toBe("⚫⚫⚫⚫ 🎲");
  expect(secondGuessWin(4)).toBe("⚫⚫⚫⚫ 🎲");
});

test("the Threads text leaves out the coin and the die: no words instead", () => {
  expect(secondGuessWin(2, "threads")).toBe("●●●●");
  expect(secondGuessWin(4, "threads")).toBe("●●●●");
});

test("a win from 5 to 24 codes left gets a clover: 1 in 5 or worse", () => {
  expect(secondGuessWin(5)).toBe("⚫⚫⚫⚫ 🍀");
  expect(secondGuessWin(24)).toBe("⚫⚫⚫⚫ 🍀");
});

test("a win from 25 or more codes left gets a rainbow: 1 in 25 or worse", () => {
  expect(secondGuessWin(25)).toBe("⚫⚫⚫⚫ 🌈");
  expect(secondGuessWin(312)).toBe("⚫⚫⚫⚫ 🌈");
});

test("a first-guess win gets a rainbow: every code still fit", () => {
  const text = shareText({
    ...RESULT,
    guesses: [{ black: PEGS, white: 0 }],
    rows: plainRows([1]),
  });

  expect(text.split("\n")[2]).toBe("⚫⚫⚫⚫ 🌈");
});

test("the Threads text leaves either luck out: no words instead", () => {
  expect(secondGuessWin(5, "threads")).toBe("●●●●");
  expect(secondGuessWin(312, "threads")).toBe("●●●●");
});

/* A two-row game: `first` didn't win, then a win from its count. */
function storyText(first: Partial<RowRating>, network?: "threads") {
  const [plain, win] = plainRows([5, 1]);

  return shareText({
    ...RESULT,
    rows: [{ ...plain, ...first }, win],
    network,
  });
}

const firstRow = (text: string) => text.split("\n")[2];

test("a row whose pins were as kind as 1 in 9 gets a clover", () => {
  expect(firstRow(storyText({ atMost: 1 / 9 }))).toBe("⚫⚪⚪◽ 5 🍀");
  expect(firstRow(storyText({ atMost: 0.12 }))).toBe("⚫⚪⚪◽ 5");
});

test("a row whose pins were as kind as 1 in 50 gets a rainbow", () => {
  expect(firstRow(storyText({ atMost: 1 / 50 }))).toBe("⚫⚪⚪◽ 5 🌈");
});

test("a row whose pins were as unkind as 1 in 5 gets rain", () => {
  expect(firstRow(storyText({ atLeast: 1 / 5 }))).toBe("⚫⚪⚪◽ 5 ☔");
  expect(firstRow(storyText({ atLeast: 0.21 }))).toBe("⚫⚪⚪◽ 5");
});

test("a row whose pins were as unkind as 1 in 5.5 gets a storm, not rain", () => {
  expect(firstRow(storyText({ atLeast: 1 / 5.5 }))).toBe("⚫⚪⚪◽ 5 ⛈️");
  expect(firstRow(storyText({ atLeast: 0.19 }))).toBe("⚫⚪⚪◽ 5 ☔");
});

test("a row that leaves one code is locked in, never unlucky", () => {
  expect(firstRow(storyText({ codesLeft: 1, atLeast: 0.1 }))).toBe(
    "⚫⚪⚪◽ 1 🎯",
  );
  expect(firstRow(storyText({ codesLeft: 1, atMost: 0.05 }))).toBe(
    "⚫⚪⚪◽ 1 🍀 🎯",
  );
});

test("the Threads text tells no story: its link breaks the emoji", () => {
  const text = storyText({ atMost: 0.01 }, "threads");

  expect(text).toBe(
    [
      `tyrko 3 2/${MAX}`,
      "",
      "●◎◎○ 5",
      "●●●●",
      "",
      "https://www.tyrko.app/daily",
    ].join("\n"),
  );
});

test("an opener's most common pins aren't bad luck: no rain", () => {
  const opener: Color[] = ["red", "orange", "yellow", "green"];
  // Two cows: the largest group, 312 of 1,296 codes.
  const guesses = [
    { pegs: opener, ...scoreGuess(["orange", "red", "cyan", "cyan"], opener) },
  ];
  const text = shareText({
    ...RESULT,
    guesses,
    rows: rateRows(DAILY_DIFFICULTY, guesses),
  });

  expect(firstRow(text)).toBe("⚪⚪◽◽ 312");
});

test("a lost game's last row isn't locked in: no win followed", () => {
  const text = shareText({
    ...RESULT,
    guesses: [
      { black: 1, white: 2 },
      { black: PEGS - 1, white: 0 },
    ],
    rows: plainRows([5, 1]),
  });

  expect(text.split("\n")[3]).toBe("⚫⚫⚫◽ 1");
});

test("marksIn finds the marks a post shows, in legend order", () => {
  const text = [
    `tyrko 3 4/${MAX} · 🔥5`,
    "",
    "◽◽◽◽ 256 ⛈️",
    "⚫◽◽◽ 51 ☔",
    "⚫⚪⚪◽ 1 🎯",
    "⚫⚫⚫⚫ 🍀",
  ].join("\n");

  expect(marksIn(text)).toEqual([
    "lucky",
    "unlucky",
    "veryUnlucky",
    "lockedIn",
    "streak",
  ]);
  expect(marksIn("⚫⚫⚪◽ 2\n⚫⚫⚫⚫ 🪙")).toEqual(["coinFlip"]);
  expect(marksIn("⚫⚫⚪◽ 3\n⚫⚫⚫⚫ 🎲")).toEqual(["diceRoll"]);
});

test("marksIn finds the storm without its emoji selector too", () => {
  expect(marksIn("◽◽◽◽ 256 ⛈")).toEqual(["veryUnlucky"]);
});

test("a plain post shows no marks", () => {
  const loss = shareText({
    ...RESULT,
    guesses: [{ black: PEGS - 1, white: 0 }],
    rows: plainRows([3]),
  });

  expect(marksIn(loss)).toEqual([]);
});

test("only the row that got down to one code is locked in", () => {
  const text = shareText({
    ...RESULT,
    guesses: [
      { black: 1, white: 2 },
      { black: 2, white: 1 },
      { black: 2, white: 1 },
      { black: PEGS, white: 0 },
    ],
    rows: plainRows([5, 1, 1, 1]),
  });

  expect(text.split("\n").slice(2, 5)).toEqual([
    "⚫⚪⚪◽ 5",
    "⚫⚫⚪◽ 1 🎯",
    "⚫⚫⚪◽ 1",
  ]);
});
