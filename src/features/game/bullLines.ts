import { DAILY_DIFFICULTY } from "@/features/daily/daily";
import { deduceHints, isRowHint, type Hint } from "./hints";
import {
  cryptoRandomInt,
  DIFFICULTIES,
  isEveryColorUsed,
  type Color,
  type Difficulty,
  type DifficultyConfig,
  type RandomInt,
} from "./logic";
import type { Guess } from "./machine";

export const QUIP_KEYS = [
  "bull.quips.hello",
  "bull.quips.names",
  "bull.quips.spots",
  "bull.quips.memory",
  "bull.quips.chewing",
  "bull.quips.history",
  "bull.quips.secret",
  "bull.quips.everyGuess",
  "bull.quips.moo",
  "bull.quips.difficulties",
  "bull.quips.cleanPegs",
  "bull.quips.takeTime",
  "bull.quips.koCounting",
  "bull.quips.favourite",
  "bull.quips.seeRed",
  "bull.quips.goodGuess",
  "bull.quips.hooves",
  "bull.quips.soundsEasy",
  "bull.quips.breathe",
  "bull.quips.danish",
] as const;

export const TIP_KEYS = [
  "bull.tips.differentColors",
  "bull.tips.noMatches",
  "bull.tips.keepColors",
  "bull.tips.oneChange",
  "bull.tips.fitClues",
  "bull.tips.doubles",
  "bull.tips.countPegs",
  "bull.tips.newColor",
] as const;

export const WON_KEYS = [
  "bull.won.cracked",
  "bull.won.impressed",
  "bull.won.again",
] as const;

export const LOST_KEYS = [
  "bull.lost.close",
  "bull.lost.nextOne",
  "bull.lost.lesson",
] as const;

/* The daily bull: calm, and nothing that steers the solve (0012). */
export const CALM_KEYS = [
  "bull.calm.breatheSlowly",
  "bull.calm.thinkFirst",
  "bull.calm.shoulders",
  "bull.calm.closeEyes",
  "bull.calm.feet",
  "bull.calm.stretch",
  "bull.calm.noRush",
] as const;

/* How the daily code works, in words that don't change from day to day. */
export const DAILY_KEYS = [
  "bull.daily.oneTry",
  "bull.daily.sameCode",
  "bull.daily.streak",
  "bull.daily.noHints",
] as const;

/* Facts about Classic, the daily code's rules (DAILY_DIFFICULTY). */
export const FACT_KEYS = [
  "bull.facts.knuth",
  "bull.facts.perfectAverage",
] as const;

/* Only true where colours can repeat, so Easy never hears it. */
const REPEATS_TIP_KEY = "bull.tips.doubles";

/* About finding which colours are in: no help on Easy 4, where all are. */
const FIND_COLORS_TIP_KEYS: ReadonlySet<(typeof TIP_KEYS)[number]> = new Set([
  "bull.tips.noMatches",
  "bull.tips.countPegs",
]);

/*
 * Need a colour left over after a row of different ones. On Easy 4 and
 * Classic 4 such a row holds every colour, so it can't show which are in.
 */
const SPARE_COLOR_TIP_KEYS: ReadonlySet<(typeof TIP_KEYS)[number]> = new Set([
  "bull.tips.differentColors",
  "bull.tips.newColor",
]);

/*
 * Easy and Easy Mini only: their code uses four of six colours, and so does
 * a row of four different colours, so the two share at least two.
 */
export const SURE_COLORS_KEY = "bull.level.sureColors";

/* Easy 4 only, for players learning the game: all that's left is the order. */
export const ALL_COLORS_KEY = "bull.level.allColors";

type StaticKey =
  | (typeof QUIP_KEYS)[number]
  | (typeof TIP_KEYS)[number]
  | (typeof WON_KEYS)[number]
  | (typeof LOST_KEYS)[number]
  | (typeof CALM_KEYS)[number]
  | (typeof DAILY_KEYS)[number]
  | (typeof FACT_KEYS)[number]
  | typeof SURE_COLORS_KEY
  | typeof ALL_COLORS_KEY;

/* Daily lines worked out at click time: they carry what they say. */
export type DailyFact =
  | { kind: "nextCode"; msUntilNext: number }
  | { kind: "seed"; dailyNumber: number }
  | { kind: "rules" }
  | { kind: "codeCount"; codes: number }
  | { kind: "wins"; won: number; played: number }
  | { kind: "averageWin"; guesses: number }
  | { kind: "bestStreak"; days: number };

/*
 * Facts about the level in play, said before the first guess. They carry
 * their numbers, so the bubble formats them in the player's language.
 */
export type LevelFact =
  | { kind: "codeCount"; codes: number }
  | { kind: "firstGuess"; codes: number }
  | { kind: "carefulAverage"; guesses: number; maxGuesses: number }
  /* The share of codes that use a colour more than once, from 0 to 1. */
  | { kind: "repeatShare"; share: number }
  | { kind: "alwaysWithin"; guesses: number }
  | { kind: "yourBest"; guesses: number; elapsedMs: number };

export type BullLine =
  | { kind: "static"; key: StaticKey }
  | { kind: "hint"; hint: Hint }
  | { kind: "daily"; fact: DailyFact }
  | { kind: "level"; fact: LevelFact }
  | { kind: "noClues" };

type GameStatus = "playing" | "won" | "lost";

/* What the header bull needs to know: it chats, and never helps (0011). */
export type ChatSituation = {
  isPlayPage: boolean;
  status: GameStatus;
};

/* What the shield bull needs to know: it only helps with the game in play. */
export type HintSituation = {
  difficulty: Difficulty;
  guesses: readonly Guess[];
  current: readonly (Color | null)[];
  isSwapMode: boolean;
  /* The board's rows: fewer than the level's when a streak caps some (0019). */
  maxGuesses: number;
  /* The player's best win on this level and play mode, if they have one. */
  best: { guesses: number; elapsedMs: number } | null;
};

/*
 * The player's own daily results, as `summarize` in
 * src/features/daily/store.ts reports them.
 */
export type DailyStats = {
  played: number;
  won: number;
  bestStreak: number;
  /* Wins per guess count: index 0 is a win on the first guess. */
  distribution: readonly number[];
};

/*
 * What the daily shield bull needs to know. Never the guesses, only whether
 * there is one yet: on the daily code it talks about the day, not the clues
 * (0012).
 */
export type DailySituation = {
  dailyNumber: number;
  msUntilNext: number;
  stats: DailyStats;
  hasGuessed: boolean;
};

const toStatic = (keys: readonly StaticKey[]): BullLine[] =>
  keys.map((key) => ({ kind: "static", key }));

const toHintLines = (hints: readonly Hint[]): BullLine[] =>
  hints.map((hint) => ({ kind: "hint", hint }));

const toDailyLines = (facts: readonly DailyFact[]): BullLine[] =>
  facts.map((fact) => ({ kind: "daily", fact }));

const toLevelLines = (facts: readonly LevelFact[]): BullLine[] =>
  facts.map((fact) => ({ kind: "level", fact }));

/*
 * A daily fact is the same line whatever its numbers: the countdown differs
 * on every click, and would otherwise count as new each time.
 */
const isSameLine = (a: BullLine, b: BullLine) =>
  a.kind === "daily" && b.kind === "daily"
    ? a.fact.kind === b.fact.kind
    : JSON.stringify(a) === JSON.stringify(b);

/*
 * Picks a group, then a line in it, so each group gets an equal chance
 * however long it is. Never the previous line twice in a row when there's a
 * choice.
 */
function pickFrom(
  groups: BullLine[][],
  previous: BullLine | null,
  randomInt: RandomInt,
): BullLine {
  const fresh = groups
    .map((group) =>
      group.filter((line) => !previous || !isSameLine(line, previous)),
    )
    .filter((group) => group.length > 0);
  const pool = fresh.length > 0 ? fresh : groups;
  const group = pool[randomInt(pool.length)];

  return group[randomInt(group.length)];
}

/* The header bull: small talk, plus a word on the game just finished. */
export function pickChatLine(
  { isPlayPage, status }: ChatSituation,
  previous: BullLine | null,
  randomInt: RandomInt = cryptoRandomInt,
): BullLine {
  const groups = [toStatic(QUIP_KEYS)];
  if (isPlayPage && status === "won") groups.unshift(toStatic(WON_KEYS));
  if (isPlayPage && status === "lost") groups.unshift(toStatic(LOST_KEYS));

  return pickFrom(groups, previous, randomInt);
}

/*
 * Average guesses of a player who only tries codes that fit the clues, with a
 * fixed code. Simulated, not derived from DIFFICULTIES: rerun
 * docs/research/difficulty-sim.ts when a level's pegs, colours or repeats
 * change (docs/research/2026-11-28-difficulty-and-row-limits.md).
 */
const CAREFUL_AVERAGE: Record<Difficulty, number> = {
  easy4: 3.6,
  easy: 4.2,
  easyMini: 4.2,
  classic4: 3.7,
  classic6: 4.6,
  classic7: 5,
  classic8: 5.4,
  hard6: 5.1,
  hard7: 5.4,
  hard8: 5.9,
};

/*
 * One strategy cracks every code of the level within this many guesses, swap
 * mode included (docs/research/2026-11-29-classic-plus.md,
 * 2026-11-29-hard-ten-rows.md, 2026-12-10-hard-family.md,
 * 2026-12-17-streak-rows.md, 2026-12-17-easy-mini.md, 2026-12-18-easy-4.md
 * and 2026-12-18-classic-4.md). Classic has Knuth's line instead. Never more
 * than a level's tightest Streak challenge board (0019).
 */
const ALWAYS_WITHIN: Partial<Record<Difficulty, number>> = {
  easy4: 5,
  easyMini: 5,
  classic4: 4,
  classic7: 6,
  classic8: 6,
  hard6: 6,
  hard7: 7,
  hard8: 8,
};

/* How many codes a level has, without listing them. */
function countCodes({ pegs, colors, allowRepeats }: DifficultyConfig): number {
  if (allowRepeats) return colors ** pegs;

  let codes = 1;
  for (let slot = 0; slot < pegs; slot++) codes *= colors - slot;

  return codes;
}

/*
 * What there is to know about a level before playing it. The first-guess
 * chance and both averages are for a fixed code: in swap mode the computer
 * never lets the first guess win, and careful play takes more guesses (0013).
 */
function levelLines({
  difficulty,
  isSwapMode,
  maxGuesses,
  best,
}: Pick<
  HintSituation,
  "difficulty" | "isSwapMode" | "maxGuesses" | "best"
>): BullLine[] {
  const config = DIFFICULTIES[difficulty];
  const codes = countCodes(config);
  const facts: LevelFact[] = [{ kind: "codeCount", codes }];
  const keys: StaticKey[] = [];

  if (!isSwapMode) {
    facts.push(
      { kind: "firstGuess", codes },
      {
        kind: "carefulAverage",
        guesses: CAREFUL_AVERAGE[difficulty],
        maxGuesses,
      },
    );
  }

  if (config.allowRepeats) {
    const withoutRepeats = countCodes({ ...config, allowRepeats: false });
    facts.push({ kind: "repeatShare", share: 1 - withoutRepeats / codes });
  }

  const alwaysWithin = ALWAYS_WITHIN[difficulty];
  if (alwaysWithin) facts.push({ kind: "alwaysWithin", guesses: alwaysWithin });

  if (isEveryColorUsed(difficulty)) keys.push(ALL_COLORS_KEY);
  else if (!config.allowRepeats) keys.push(SURE_COLORS_KEY);
  if (difficulty === "classic6") {
    keys.push("bull.facts.knuth");
    if (!isSwapMode) keys.push("bull.facts.perfectAverage");
  }

  if (best) facts.push({ kind: "yourBest", ...best });

  return [...toLevelLines(facts), ...toStatic(keys)];
}

/*
 * The shield bull: general tips and facts about the level before the first
 * guess, then deductions. A fact about the row being built comes first and
 * then alternates with board facts: it's the one the player can act on right
 * now, and would otherwise be one voice among a dozen kinds.
 */
export function pickHintLine(
  { difficulty, guesses, current, isSwapMode, maxGuesses, best }: HintSituation,
  previous: BullLine | null,
  randomInt: RandomInt = cryptoRandomInt,
): BullLine {
  if (guesses.length === 0) {
    const { pegs, colors, allowRepeats } = DIFFICULTIES[difficulty];
    const hasSpareColor = colors > pegs;
    const isColorSearch = !isEveryColorUsed(difficulty);
    const tipKeys = TIP_KEYS.filter(
      (key) =>
        (allowRepeats || key !== REPEATS_TIP_KEY) &&
        (isColorSearch || !FIND_COLORS_TIP_KEYS.has(key)) &&
        (hasSpareColor || !SPARE_COLOR_TIP_KEYS.has(key)),
    );

    return pickFrom(
      [
        toStatic(tipKeys),
        levelLines({ difficulty, isSwapMode, maxGuesses, best }),
      ],
      previous,
      randomInt,
    );
  }

  const hints = deduceHints(difficulty, guesses, current);
  if (hints.length === 0) return { kind: "noClues" };

  const rowHints = hints.filter(isRowHint);
  const boardHints = hints.filter((hint) => !isRowHint(hint));
  const wasRowHint = previous?.kind === "hint" && isRowHint(previous.hint);
  if (rowHints.length > 0 && (!wasRowHint || boardHints.length === 0)) {
    return pickFrom([toHintLines(rowHints)], previous, randomInt);
  }

  /*
   * One group per kind of fact, so the many "slot can't be" facts don't crowd
   * out a single "at least two red". Not Map.groupBy: Safari has it from 17.4.
   */
  const byKind = new Map<Hint["kind"], Hint[]>();
  for (const hint of boardHints) {
    byKind.set(hint.kind, [...(byKind.get(hint.kind) ?? []), hint]);
  }

  return pickFrom([...byKind.values()].map(toHintLines), previous, randomInt);
}

/* The player's own numbers, once they have finished a daily code. */
function statFacts({
  played,
  won,
  bestStreak,
  distribution,
}: DailyStats): DailyFact[] {
  if (played === 0) return [];

  const facts: DailyFact[] = [{ kind: "wins", won, played }];
  if (won > 0) {
    const totalGuesses = distribution.reduce(
      (total, wins, index) => total + wins * (index + 1),
      0,
    );
    facts.push({ kind: "averageWin", guesses: totalGuesses / won });
  }
  if (bestStreak > 0) facts.push({ kind: "bestStreak", days: bestStreak });

  return facts;
}

/*
 * The shield bull on the daily code: calm words, how the day works, and
 * numbers. Never tips or deductions, so everyone solves the shared code on
 * their own (0012).
 */
export function pickDailyLine(
  { dailyNumber, msUntilNext, stats, hasGuessed }: DailySituation,
  previous: BullLine | null,
  randomInt: RandomInt = cryptoRandomInt,
): BullLine {
  const codes = countCodes(DIFFICULTIES[DAILY_DIFFICULTY]);
  // The odds of a first-guess win are news only while that guess is to come.
  const firstGuess: LevelFact[] = hasGuessed
    ? []
    : [{ kind: "firstGuess", codes }];
  const groups = [
    toStatic(CALM_KEYS),
    [
      ...toStatic(DAILY_KEYS),
      ...toDailyLines([
        { kind: "nextCode", msUntilNext },
        { kind: "seed", dailyNumber },
        { kind: "rules" },
      ]),
    ],
    [
      ...toStatic(FACT_KEYS),
      ...toDailyLines([{ kind: "codeCount", codes }]),
      ...toLevelLines(firstGuess),
    ],
  ];
  const yours = toDailyLines(statFacts(stats));
  if (yours.length > 0) groups.push(yours);

  return pickFrom(groups, previous, randomInt);
}
