import {
  ALL_COLORS_KEY,
  DAILY_KEYS,
  pickChatLine,
  pickDailyLine,
  pickHintLine,
  SURE_COLORS_KEY,
  type BullLine,
  type DailySituation,
  type DailyStats,
  type HintSituation,
} from "./bullLines";
import {
  consistentCodes,
  DIFFICULTIES,
  DIFFICULTY_KEYS,
  paletteFor,
  scoreGuess,
  type Color,
  type Difficulty,
  type RandomInt,
} from "./logic";
import type { Guess } from "./machine";

const [a, b, c, d] = paletteFor("classic6");
const emptyRow: (Color | null)[] = [null, null, null, null];

/* All four colours right, none in its place: plenty of facts to tell. */
const fourCows: Guess = { pegs: [a, b, c, d], black: 0, white: 4 };

// Two bulls, no cows on four colours: settles no fact (see hints.test.ts).
const silentGuess: Guess = { pegs: [a, b, c, d], black: 2, white: 0 };

const hintSituation = (overrides: Partial<HintSituation>): HintSituation => {
  const difficulty = overrides.difficulty ?? "classic6";

  return {
    difficulty,
    guesses: [],
    current: emptyRow,
    isSwapMode: false,
    maxGuesses: DIFFICULTIES[difficulty].maxGuesses,
    best: null,
    ...overrides,
  };
};

/* Every line a picker could say, by trying each pair of random choices. */
function allLines(pick: (randomInt: RandomInt) => BullLine): BullLine[] {
  const lines: BullLine[] = [];
  for (let group = 0; group < 20; group++) {
    for (let item = 0; item < 20; item++) {
      const choices = [group, item];
      lines.push(pick((max) => (choices.shift() ?? 0) % max));
    }
  }

  return lines;
}

const keysOf = (lines: BullLine[]) =>
  lines.map((line) => (line.kind === "static" ? line.key : line.kind));

const kindOf = (line: BullLine) =>
  line.kind === "hint" ? line.hint.kind : line.kind;

describe("pickChatLine (the header bull)", () => {
  it("only chats while a game is in play: no tips, no hints", () => {
    const keys = keysOf(
      allLines((randomInt) =>
        pickChatLine({ isPlayPage: true, status: "playing" }, null, randomInt),
      ),
    );

    expect(keys.every((key) => key.startsWith("bull.quips."))).toBe(true);
  });

  it.each(["won", "lost"] as const)(
    "has a word for a %s game on the play page",
    (status) => {
      const keys = keysOf(
        allLines((randomInt) =>
          pickChatLine({ isPlayPage: true, status }, null, randomInt),
        ),
      );

      expect(keys.some((key) => key.startsWith(`bull.${status}.`))).toBe(true);
    },
  );

  it("doesn't bring up the finished game on the high-score page", () => {
    const keys = keysOf(
      allLines((randomInt) =>
        pickChatLine({ isPlayPage: false, status: "won" }, null, randomInt),
      ),
    );

    expect(keys.every((key) => key.startsWith("bull.quips."))).toBe(true);
  });

  it("never repeats the previous line when there's another to say", () => {
    const alwaysFirst: RandomInt = () => 0;
    const situation = { isPlayPage: true, status: "playing" } as const;
    const previous = pickChatLine(situation, null, alwaysFirst);

    expect(pickChatLine(situation, previous, alwaysFirst)).not.toEqual(
      previous,
    );
  });
});

describe("pickHintLine (the shield bull)", () => {
  it("gives tips and level facts before the first guess, never small talk", () => {
    const keys = keysOf(
      allLines((randomInt) => pickHintLine(hintSituation({}), null, randomInt)),
    );

    expect(keys.some((key) => key.startsWith("bull.tips."))).toBe(true);
    expect(keys).toContain("level");
    expect(keys.some((key) => key.startsWith("bull.quips."))).toBe(false);
    expect(keys).not.toContain("hint");
  });

  it("gives only deductions once the clues settle something", () => {
    const lines = allLines((randomInt) =>
      pickHintLine(hintSituation({ guesses: [fourCows] }), null, randomInt),
    );

    expect(lines.every((line) => line.kind === "hint")).toBe(true);
    expect(lines).toContainEqual({ kind: "hint", hint: { kind: "noRepeats" } });
  });

  it("says there aren't enough clues when nothing is settled", () => {
    const situation = hintSituation({ guesses: [silentGuess] });
    const previous = pickHintLine(situation, null);

    expect(previous).toEqual({ kind: "noClues" });
    // The only line there is, so it may repeat.
    expect(pickHintLine(situation, previous)).toEqual({ kind: "noClues" });
  });

  it("gives each kind of fact a fair chance, however many of one kind", () => {
    // Four zero-bull cows leave four 'slot can't be' facts, but one 'present'.
    const situation = hintSituation({ guesses: [fourCows] });
    const kinds: string[] = [];
    // The first random draw picks the group, the second the line within it.
    for (let draw = 0; draw < 5; draw++) {
      const choices = [draw, 0];
      const line = pickHintLine(
        situation,
        null,
        (max) => (choices.shift() ?? 0) % max,
      );
      kinds.push(kindOf(line));
    }

    // Five draws, five different kinds: one kind can't crowd out the rest.
    expect(new Set(kinds)).toEqual(
      new Set(["absent", "present", "slotIsNot", "noRepeats", "codesLeft"]),
    );
  });

  it("leads with the row being built, then alternates with board facts", () => {
    // Slot 1 can't be a: the fact the player can act on right now.
    const situation = hintSituation({
      guesses: [fourCows],
      current: [a, null, null, null],
    });
    const first = pickHintLine(situation, null);
    const second = pickHintLine(situation, first);
    const third = pickHintLine(situation, second);

    expect(kindOf(first)).toBe("rowSlotWrong");
    expect(kindOf(second)).not.toMatch(/^row/);
    expect(kindOf(third)).toBe("rowSlotWrong");
  });
});

/* Every line the shield bull could say before the first guess. */
const openingLines = (overrides: Partial<HintSituation>) =>
  allLines((randomInt) =>
    pickHintLine(hintSituation(overrides), null, randomInt),
  );

const levelFactsOf = (lines: BullLine[]) =>
  lines.flatMap((line) => (line.kind === "level" ? [line.fact] : []));

const hasRepeat = (code: readonly Color[]) => new Set(code).size < code.length;

describe("pickHintLine before the first guess (facts about the level)", () => {
  it.each(DIFFICULTY_KEYS)(
    "counts the codes %s really has, and the odds of a first-guess win",
    (difficulty) => {
      const codes = consistentCodes(difficulty, []).length;
      const facts = levelFactsOf(openingLines({ difficulty }));

      expect(facts).toContainEqual({ kind: "codeCount", codes });
      expect(facts).toContainEqual({ kind: "firstGuess", codes });
    },
  );

  it.each(DIFFICULTY_KEYS.filter((key) => DIFFICULTIES[key].allowRepeats))(
    "says how often a %s code really repeats a colour",
    (difficulty) => {
      const codes = consistentCodes(difficulty, []);
      const share = codes.filter(hasRepeat).length / codes.length;
      const said = levelFactsOf(openingLines({ difficulty })).find(
        (fact) => fact.kind === "repeatShare",
      );

      expect(said?.share).toBeCloseTo(share);
    },
  );

  it("has no share of repeating codes on Easy, where none repeats", () => {
    const kinds = levelFactsOf(openingLines({ difficulty: "easy" })).map(
      (fact) => fact.kind,
    );

    expect(kinds).not.toContain("repeatShare");
  });

  it("doesn't warn about doubles on Easy, where no colour repeats", () => {
    const doubles = "bull.tips.doubles";

    expect(keysOf(openingLines({ difficulty: "easy" }))).not.toContain(doubles);
    expect(keysOf(openingLines({ difficulty: "hard8" }))).toContain(doubles);
  });

  it("promises two colours from four different ones on Easy, and it's true", () => {
    // Every Easy code is also a row of four different colours.
    const codes = consistentCodes("easy", []);
    let fewestShared = Infinity;
    for (const code of codes) {
      for (const row of codes) {
        const { black, white } = scoreGuess(code, row);
        fewestShared = Math.min(fewestShared, black + white);
      }
    }

    expect(fewestShared).toBe(2);
    expect(keysOf(openingLines({ difficulty: "easy" }))).toContain(
      SURE_COLORS_KEY,
    );
  });

  it("tells a learner on Easy 4 that every colour is in, not how to find them", () => {
    const easy4 = keysOf(openingLines({ difficulty: "easy4" }));
    const easy = keysOf(openingLines({ difficulty: "easy" }));

    expect(easy4).toContain(ALL_COLORS_KEY);
    expect(easy).not.toContain(ALL_COLORS_KEY);
    for (const key of [
      SURE_COLORS_KEY,
      "bull.tips.differentColors",
      "bull.tips.noMatches",
      "bull.tips.countPegs",
      "bull.tips.newColor",
    ]) {
      expect(easy4).not.toContain(key);
      expect(easy).toContain(key);
    }
    expect(easy4).toContain("bull.tips.fitClues");
  });

  it("warns about doubles on Classic 4, where four colours aren't always all in", () => {
    const keys = keysOf(openingLines({ difficulty: "classic4" }));

    expect(keys).toContain("bull.tips.doubles");
    expect(keys).not.toContain(ALL_COLORS_KEY);
  });

  it("gives no tip on Classic 4 that needs a fifth colour", () => {
    const classic4 = keysOf(openingLines({ difficulty: "classic4" }));
    const classic6 = keysOf(openingLines({ difficulty: "classic6" }));

    for (const key of ["bull.tips.differentColors", "bull.tips.newColor"]) {
      expect(classic4).not.toContain(key);
      expect(classic6).toContain(key);
    }
    // Still true there: a colour can be missing, and a row can show it.
    expect(classic4).toContain("bull.tips.noMatches");
    expect(classic4).toContain("bull.tips.countPegs");
  });

  it.each([
    "classic4",
    "classic6",
    "classic7",
    "classic8",
    "hard6",
    "hard7",
    "hard8",
  ] satisfies Difficulty[])(
    "keeps the two-colours promise off %s, where a code can miss a whole row",
    (difficulty) => {
      expect(keysOf(openingLines({ difficulty }))).not.toContain(
        SURE_COLORS_KEY,
      );
    },
  );

  it("tells careful play needs fewer guesses than the level gives", () => {
    for (const difficulty of DIFFICULTY_KEYS) {
      const { maxGuesses } = DIFFICULTIES[difficulty];
      const average = levelFactsOf(openingLines({ difficulty })).find(
        (fact) => fact.kind === "carefulAverage",
      );

      expect(average?.maxGuesses).toBe(maxGuesses);
      expect(average?.guesses).toBeLessThan(maxGuesses);
    }
  });

  it("counts the rows a Streak challenge board has left (0019)", () => {
    const maxGuesses = DIFFICULTIES.classic8.maxGuesses - 2;
    const average = levelFactsOf(
      openingLines({ difficulty: "classic8", maxGuesses }),
    ).find((fact) => fact.kind === "carefulAverage");

    expect(average?.maxGuesses).toBe(maxGuesses);
  });

  it("drops the fixed-code numbers in swap mode: the first guess never wins there", () => {
    for (const difficulty of DIFFICULTY_KEYS) {
      const lines = openingLines({ difficulty, isSwapMode: true });
      const kinds = levelFactsOf(lines).map((fact) => fact.kind);

      expect(kinds).toContain("codeCount");
      expect(kinds).not.toContain("firstGuess");
      expect(kinds).not.toContain("carefulAverage");
      expect(keysOf(lines)).not.toContain("bull.facts.perfectAverage");
    }
  });

  it("brings up your best win on the level only once you have one", () => {
    const best = { guesses: 4, elapsedMs: 42_000 };

    expect(levelFactsOf(openingLines({ best }))).toContainEqual({
      kind: "yourBest",
      ...best,
    });
    expect(
      levelFactsOf(openingLines({})).map((fact) => fact.kind),
    ).not.toContain("yourBest");
  });

  it("stops talking about the level once a guess is scored", () => {
    const lines = allLines((randomInt) =>
      pickHintLine(
        hintSituation({
          guesses: [fourCows],
          best: { guesses: 4, elapsedMs: 1 },
        }),
        null,
        randomInt,
      ),
    );

    expect(lines.every((line) => line.kind === "hint")).toBe(true);
  });
});

const NEW_PLAYER: DailyStats = {
  played: 0,
  won: 0,
  bestStreak: 0,
  distribution: [],
};

const dailySituation = (stats: DailyStats): DailySituation => ({
  dailyNumber: 3,
  msUntilNext: 5 * 3_600_000,
  stats,
  hasGuessed: false,
});

const dailyFactsOf = (lines: BullLine[]) =>
  lines.flatMap((line) => (line.kind === "daily" ? [line.fact] : []));

describe("pickDailyLine (the shield bull on the daily code)", () => {
  it("never tips or deduces: everyone solves the shared code alone", () => {
    const lines = allLines((randomInt) =>
      pickDailyLine(dailySituation(NEW_PLAYER), null, randomInt),
    );

    expect(lines.some((line) => line.kind === "hint")).toBe(false);
    expect(lines.some((line) => line.kind === "noClues")).toBe(false);
    expect(keysOf(lines).some((key) => key.startsWith("bull.tips."))).toBe(
      false,
    );
  });

  it("tells a new player how the day works, and calms them down", () => {
    const lines = allLines((randomInt) =>
      pickDailyLine(dailySituation(NEW_PLAYER), null, randomInt),
    );
    const keys = keysOf(lines);

    expect(keys.some((key) => key.startsWith("bull.calm."))).toBe(true);
    expect(dailyFactsOf(lines)).toContainEqual({
      kind: "nextCode",
      msUntilNext: 5 * 3_600_000,
    });
    expect(dailyFactsOf(lines)).toContainEqual({
      kind: "seed",
      dailyNumber: 3,
    });
    // Classic: 6 colours in 4 slots.
    expect(dailyFactsOf(lines)).toContainEqual({
      kind: "codeCount",
      codes: 1296,
    });
  });

  it("gives the odds of a first-guess win only while that guess is to come", () => {
    const firstGuess = {
      kind: "firstGuess",
      codes: consistentCodes("classic6", []).length,
    };
    const factsWhen = (hasGuessed: boolean) =>
      levelFactsOf(
        allLines((randomInt) =>
          pickDailyLine(
            { ...dailySituation(NEW_PLAYER), hasGuessed },
            null,
            randomInt,
          ),
        ),
      );

    expect(factsWhen(false)).toContainEqual(firstGuess);
    expect(factsWhen(true)).toEqual([]);
  });

  it("has no stats of yours before your first finished day", () => {
    const kinds = dailyFactsOf(
      allLines((randomInt) =>
        pickDailyLine(dailySituation(NEW_PLAYER), null, randomInt),
      ),
    ).map((fact) => fact.kind);

    expect(kinds).not.toContain("wins");
    expect(kinds).not.toContain("averageWin");
    expect(kinds).not.toContain("bestStreak");
  });

  it("averages your wins by guesses, after you've played", () => {
    // Won in 3 and in 5 guesses, lost once.
    const stats: DailyStats = {
      played: 3,
      won: 2,
      bestStreak: 1,
      distribution: [0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
    };
    const facts = dailyFactsOf(
      allLines((randomInt) =>
        pickDailyLine(dailySituation(stats), null, randomInt),
      ),
    );

    expect(facts).toContainEqual({ kind: "wins", won: 2, played: 3 });
    expect(facts).toContainEqual({ kind: "averageWin", guesses: 4 });
    expect(facts).toContainEqual({ kind: "bestStreak", days: 1 });
  });

  it("has no average while every day so far was lost", () => {
    const stats: DailyStats = { ...NEW_PLAYER, played: 2 };
    const kinds = dailyFactsOf(
      allLines((randomInt) =>
        pickDailyLine(dailySituation(stats), null, randomInt),
      ),
    ).map((fact) => fact.kind);

    expect(kinds).toContain("wins");
    expect(kinds).not.toContain("averageWin");
  });

  it("doesn't repeat the countdown just because its time moved on", () => {
    // Draws: group 1 (how the day works), then the countdown, right after the fixed lines.
    const countdown = DAILY_KEYS.length;
    const draws =
      (...choices: number[]): RandomInt =>
      (max) =>
        (choices.shift() ?? 0) % max;
    const first = pickDailyLine(
      dailySituation(NEW_PLAYER),
      null,
      draws(1, countdown),
    );
    expect(first).toMatchObject({ kind: "daily", fact: { kind: "nextCode" } });

    const aMinuteLeft = { ...dailySituation(NEW_PLAYER), msUntilNext: 60_000 };
    const second = pickDailyLine(aMinuteLeft, first, draws(1, countdown));

    expect(second).not.toMatchObject({
      kind: "daily",
      fact: { kind: "nextCode" },
    });
  });
});
