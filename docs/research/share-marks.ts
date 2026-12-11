/*
 * Share marks: how often each luck mark (0012) shows on a shared daily
 * result, and which cutoffs would make the good and bad marks equally rare.
 *
 *   node docs/research/share-marks.ts [--games 10000] [--seed 1]
 *     [--lucky 9] [--very-lucky 50] [--unlucky 5] [--very-unlucky 5.5]
 *     [--lucky-codes 5] [--very-lucky-codes 25]
 *
 * Plays daily games with the careful player of /_debug/share-simulation
 * (`simulateDailyGames`: every guess is a random code that fits the clues),
 * rates every row with the game's own `rateRows`, and prints:
 *
 * 1. The share of games that show each mark, with a 95% margin, at the
 *    cutoffs given (default: the ones in src/features/daily/share.ts).
 *    Row cutoffs are "1 in N": --unlucky 5 marks a row that only 1 code in
 *    5 would have left as many codes. Win cutoffs are codes still possible
 *    before the winning guess.
 * 2. How often a game has a row at least as lucky, or as unlucky, as each
 *    "1 in N": the distributions the cutoffs pick from.
 * 3. The bad-luck cutoffs that would show ⛈️ as often as 🌈, and ☔ as often
 *    as 🍀, with the good-luck cutoffs as given.
 *
 * Mark rules are restated here so any cutoff can be tried; at share.ts's own
 * cutoffs every game's marks are checked against the real `shareText`, so
 * the two can't drift apart. 10,000 games take about 15 seconds.
 */
import { registerHooks } from "node:module";
import { parseArgs } from "node:util";

/*
 * Node runs the app's TypeScript as is, but not its `@/` alias or
 * extensionless imports: map both onto src/ before importing it.
 */
const SRC_URL = new URL("../../src/", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const target = specifier.startsWith("@/")
      ? new URL(specifier.slice(2), SRC_URL).href
      : specifier;
    try {
      return nextResolve(target, context);
    } catch {
      return nextResolve(`${target}.ts`, context);
    }
  },
});

const { simulateDailyGames } =
  await import("../../src/debug/simulateDailyGames.ts");
const { DAILY_DIFFICULTY, DAILY_MAX_GUESSES } =
  await import("../../src/features/daily/daily.ts");
const share = await import("../../src/features/daily/share.ts");
const { rateRows } = await import("../../src/features/game/gameReview.ts");
const { DIFFICULTIES } = await import("../../src/features/game/logic.ts");

type Mark =
  | "lucky"
  | "veryLucky"
  | "unlucky"
  | "veryUnlucky"
  | "lockedIn"
  | "coinFlip"
  | "diceRoll";

type Cutoffs = {
  luckyRow: number;
  veryLuckyRow: number;
  unluckyRow: number;
  veryUnluckyRow: number;
  luckyCodes: number;
  veryLuckyCodes: number;
};

// What decides a game's marks, kept so any cutoff can be tried without replaying.
type RatedRow = { atMost: number; atLeast: number; codesLeft: number };

type RatedGame = {
  // Every row but a winning one.
  rows: RatedRow[];
  // Codes possible before the winning guess; null for a loss.
  codesBeforeWin: number | null;
  isWon: boolean;
};

const MARKS: { mark: Mark; label: string }[] = [
  { mark: "lucky", label: "🍀 Lucky" },
  { mark: "veryLucky", label: "🌈 Very lucky" },
  { mark: "unlucky", label: "☔ Unlucky" },
  { mark: "veryUnlucky", label: "⛈️ Very unlucky" },
  { mark: "lockedIn", label: "🎯 Locked in" },
  { mark: "coinFlip", label: "🪙 Coin flip" },
  { mark: "diceRoll", label: "🎲 Dice roll" },
];

const SHARE_CUTOFFS: Cutoffs = {
  luckyRow: share.LUCKY_ROW_SHARE,
  veryLuckyRow: share.VERY_LUCKY_ROW_SHARE,
  unluckyRow: share.UNLUCKY_ROW_SHARE,
  veryUnluckyRow: share.VERY_UNLUCKY_ROW_SHARE,
  luckyCodes: share.LUCKY_MIN_CODES,
  veryLuckyCodes: share.VERY_LUCKY_MIN_CODES,
};

// "1 in N" values tried when matching a bad-luck cutoff to a good one.
const SWEEP_STEP = 0.05;
const SWEEP_MIN = 2;
const SWEEP_MAX = 12;

const { values } = parseArgs({
  options: {
    games: { type: "string", default: "10000" },
    seed: { type: "string", default: "1" },
    lucky: { type: "string" },
    "very-lucky": { type: "string" },
    unlucky: { type: "string" },
    "very-unlucky": { type: "string" },
    "lucky-codes": { type: "string" },
    "very-lucky-codes": { type: "string" },
  },
});

function readOneIn(value: string | undefined, fallback: number): number {
  return value === undefined ? fallback : 1 / Number(value);
}

function readCodes(value: string | undefined, fallback: number): number {
  return value === undefined ? fallback : Number(value);
}

const cutoffs: Cutoffs = {
  luckyRow: readOneIn(values.lucky, SHARE_CUTOFFS.luckyRow),
  veryLuckyRow: readOneIn(values["very-lucky"], SHARE_CUTOFFS.veryLuckyRow),
  unluckyRow: readOneIn(values.unlucky, SHARE_CUTOFFS.unluckyRow),
  veryUnluckyRow: readOneIn(
    values["very-unlucky"],
    SHARE_CUTOFFS.veryUnluckyRow,
  ),
  luckyCodes: readCodes(values["lucky-codes"], SHARE_CUTOFFS.luckyCodes),
  veryLuckyCodes: readCodes(
    values["very-lucky-codes"],
    SHARE_CUTOFFS.veryLuckyCodes,
  ),
};
// Output goes to stdout, as in the other research scripts.
function print(line: string): void {
  process.stdout.write(`${line}\n`);
}

const gameCount = Number(values.games);
const seed = Number(values.seed);

// The marks a game shows, by the rules in share.ts (luckMark, storyMarks).
function marksOf(game: RatedGame, given: Cutoffs): Set<Mark> {
  const marks = new Set<Mark>();
  let codesBefore = Infinity;
  for (const [index, row] of game.rows.entries()) {
    const isLastOfLoss = !game.isWon && index === game.rows.length - 1;
    if (row.atMost <= given.veryLuckyRow) {
      marks.add("veryLucky");
    } else if (row.atMost <= given.luckyRow) {
      marks.add("lucky");
    } else if (row.atLeast <= given.veryUnluckyRow && row.codesLeft > 1) {
      marks.add("veryUnlucky");
    } else if (row.atLeast <= given.unluckyRow && row.codesLeft > 1) {
      marks.add("unlucky");
    }
    if (row.codesLeft === 1 && codesBefore > 1 && !isLastOfLoss) {
      marks.add("lockedIn");
    }
    codesBefore = row.codesLeft;
  }
  if (game.codesBeforeWin !== null) {
    if (game.codesBeforeWin >= given.veryLuckyCodes) {
      marks.add("veryLucky");
    } else if (game.codesBeforeWin >= given.luckyCodes) {
      marks.add("lucky");
    } else if (game.codesBeforeWin > share.COIN_FLIP_CODES) {
      marks.add("diceRoll");
    } else if (game.codesBeforeWin === share.COIN_FLIP_CODES) {
      marks.add("coinFlip");
    }
  }

  return marks;
}

function countGames(
  games: readonly RatedGame[],
  isCounted: (game: RatedGame) => boolean,
): number {
  let count = 0;
  for (const game of games) {
    if (isCounted(game)) count += 1;
  }

  return count;
}

function shareOf(games: readonly RatedGame[], mark: Mark, given: Cutoffs) {
  return (
    countGames(games, (game) => marksOf(game, given).has(mark)) / games.length
  );
}

function formatRate(rate: number, total: number): string {
  const margin = 1.96 * Math.sqrt((rate * (1 - rate)) / total);
  const oneIn = rate === 0 ? "never" : `1 in ${(1 / rate).toFixed(1)}`;

  return `${(rate * 100).toFixed(1).padStart(5)}% ± ${(margin * 100).toFixed(1)}  ${oneIn}`;
}

function formatOneIn(share: number): string {
  return `1 in ${Number((1 / share).toFixed(2))}`;
}

/*
 * The "1 in N" from the sweep whose rate for `mark` comes closest to
 * `target`, with `withCutoff` setting N on a copy of the cutoffs.
 */
function matchCutoff(
  games: readonly RatedGame[],
  mark: Mark,
  target: number,
  withCutoff: (share: number) => Cutoffs,
): { share: number; rate: number } {
  let best = { share: 1 / SWEEP_MIN, rate: Infinity };
  for (let oneIn = SWEEP_MIN; oneIn <= SWEEP_MAX; oneIn += SWEEP_STEP) {
    const rowShare = 1 / Number(oneIn.toFixed(2));
    const rate = shareOf(games, mark, withCutoff(rowShare));
    if (Math.abs(rate - target) < Math.abs(best.rate - target)) {
      best = { share: rowShare, rate };
    }
  }

  return best;
}

const pegs = DIFFICULTIES[DAILY_DIFFICULTY].pegs;
const isAtShareCutoffs = Object.entries(cutoffs).every(
  ([key, value]) => SHARE_CUTOFFS[key as keyof Cutoffs] === value,
);
const games: RatedGame[] = [];
for (const played of simulateDailyGames(seed, gameCount)) {
  const ratings = rateRows(DAILY_DIFFICULTY, played.guesses);
  // Every code fits before the first guess.
  const codesBeforeLast = ratings.at(-2)?.codesLeft ?? Infinity;
  const game: RatedGame = {
    rows: ratings.slice(0, played.isWon ? -1 : undefined),
    codesBeforeWin: played.isWon ? codesBeforeLast : null,
    isWon: played.isWon,
  };

  if (isAtShareCutoffs) {
    const text = share.shareText({
      dailyNumber: 1,
      maxGuesses: DAILY_MAX_GUESSES,
      guesses: played.guesses,
      rows: ratings,
      pegs,
      streak: 0,
      url: "",
    });
    const expected = share.marksIn(text).sort().join(",");
    const actual = [...marksOf(game, cutoffs)].sort().join(",");
    if (expected !== actual) {
      throw new Error(
        `The mark rules here have drifted from share.ts: shareText shows [${expected}], this script [${actual}] for\n${text}`,
      );
    }
  }
  games.push(game);
}

const total = games.length;
print(
  `Share marks over ${total.toLocaleString("en")} simulated daily games ` +
    `(${DAILY_DIFFICULTY}, ${DAILY_MAX_GUESSES} rows, careful player, seed ${seed})`,
);
print(
  `Cutoffs: 🍀 row ${formatOneIn(cutoffs.luckyRow)}, win from ${cutoffs.luckyCodes} codes · ` +
    `🌈 row ${formatOneIn(cutoffs.veryLuckyRow)}, win from ${cutoffs.veryLuckyCodes} codes · ` +
    `☔ ${formatOneIn(cutoffs.unluckyRow)} · ⛈️ ${formatOneIn(cutoffs.veryUnluckyRow)}` +
    (isAtShareCutoffs ? " (share.ts; checked against shareText)" : ""),
);

print("\nGames showing each mark");
const rates = new Map<Mark, number>();
for (const { mark, label } of MARKS) {
  const rate = shareOf(games, mark, cutoffs);
  rates.set(mark, rate);
  print(`  ${label.padEnd(16)} ${formatRate(rate, total)}`);
}
const ratio = (good: Mark, bad: Mark) => {
  const badRate = rates.get(bad) ?? 0;

  return badRate === 0 ? "∞" : ((rates.get(good) ?? 0) / badRate).toFixed(2);
};
print(
  `  Good ÷ bad: 🍀 ÷ ☔ ${ratio("lucky", "unlucky")} · 🌈 ÷ ⛈️ ${ratio("veryLucky", "veryUnlucky")} (1.00 is even)`,
);

/*
 * Each game's luckiest and unluckiest row, the way the cutoffs see them: a
 * game shows a row mark when its extreme is at or under the cutoff.
 */
const luckiest = games.map((game) =>
  Math.min(...game.rows.map((row) => row.atMost)),
);
const unluckiest = games.map((game) =>
  Math.min(
    ...game.rows.filter((row) => row.codesLeft > 1).map((row) => row.atLeast),
  ),
);
const atOrUnder = (extremes: readonly number[], share: number) =>
  extremes.filter((extreme) => extreme <= share).length / total;

print("\nGames with a row at least this lucky (row marks only)");
for (const oneIn of [5, 9, 15, 25, 50, 100]) {
  print(
    `  1 in ${String(oneIn).padEnd(4)} ${formatRate(atOrUnder(luckiest, 1 / oneIn), total)}`,
  );
}
print("\nGames with a row at least this unlucky");
for (const oneIn of [3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5]) {
  print(
    `  1 in ${String(oneIn).padEnd(4)} ${formatRate(atOrUnder(unluckiest, 1 / oneIn), total)}`,
  );
}
const worst = Math.min(...unluckiest);
print(
  `  Unluckiest row seen: ${formatOneIn(worst)}; a bad-luck cutoff past it never shows.`,
);

const veryLuckyRate = rates.get("veryLucky") ?? 0;
const veryMatch = matchCutoff(games, "veryUnlucky", veryLuckyRate, (share) => ({
  ...cutoffs,
  veryUnluckyRow: share,
}));
const luckyRate = rates.get("lucky") ?? 0;
const match = matchCutoff(games, "unlucky", luckyRate, (share) => ({
  ...cutoffs,
  unluckyRow: share,
  veryUnluckyRow: veryMatch.share,
}));
print("\nBad-luck cutoffs that come closest to the good marks");
print(
  `  ⛈️ at ${formatOneIn(veryMatch.share)}: ${formatRate(veryMatch.rate, total)}  (🌈 ${(veryLuckyRate * 100).toFixed(1)}%)`,
);
print(
  `  ☔ at ${formatOneIn(match.share)}, with that ⛈️: ${formatRate(match.rate, total)}  (🍀 ${(luckyRate * 100).toFixed(1)}%)`,
);
