import { DIFFICULTIES } from "@/features/game/logic";
import {
  MAX_ENTRIES,
  qualifies,
  useHighScores,
  type HighScoreEntry,
  type PracticeResult,
} from "./store";

function entry(overrides: Partial<HighScoreEntry>): HighScoreEntry {
  return {
    id: Math.random(),
    name: "Ada",
    guesses: 5,
    elapsedMs: 60_000,
    achievedAt: 1,
    ...overrides,
  };
}

let nextGameId = 1;

/* A finished game, each with its own id, as `finishedAt` gives in the app. */
function game(isWon: boolean, guesses: number): PracticeResult {
  return { id: nextGameId++, isWon, guesses };
}

beforeEach(() => {
  localStorage.clear();
  useHighScores.setState(useHighScores.getInitialState(), true);
});

describe("high scores", () => {
  it("ranks by guesses, then time", () => {
    const { addEntry } = useHighScores.getState();
    addEntry(
      "classic6",
      entry({ name: "slow", guesses: 4, elapsedMs: 90_000 }),
    );
    addEntry(
      "classic6",
      entry({ name: "more", guesses: 6, elapsedMs: 10_000 }),
    );
    addEntry(
      "classic6",
      entry({ name: "fast", guesses: 4, elapsedMs: 30_000 }),
    );

    const names = useHighScores.getState().scores.classic6.map((e) => e.name);

    expect(names).toEqual(["fast", "slow", "more"]);
  });

  it("keeps difficulties separate", () => {
    useHighScores.getState().addEntry("hard8", entry({}));

    expect(useHighScores.getState().scores.hard8).toHaveLength(1);
    expect(useHighScores.getState().scores.classic6).toHaveLength(0);
  });

  it("keeps swap-mode wins on their own board (0013)", () => {
    useHighScores.getState().addEntry("classic6", entry({}), true);

    expect(useHighScores.getState().swapScores.classic6).toHaveLength(1);
    expect(useHighScores.getState().scores.classic6).toHaveLength(0);
  });

  it("gives a save from before swap mode an empty swap board", async () => {
    localStorage.setItem(
      "app:highscores",
      JSON.stringify({
        state: { scores: { easy: [], classic: [entry({})], hard: [] } },
        version: 1,
      }),
    );

    await useHighScores.persist.rehydrate();

    expect(useHighScores.getState().scores.classic6).toHaveLength(1);
    expect(useHighScores.getState().swapScores.classic6).toEqual([]);
  });

  it("gives a save from before Classic 7 an empty Classic 7 list", async () => {
    localStorage.setItem(
      "app:highscores",
      JSON.stringify({
        state: {
          scores: { easy: [], classic: [entry({})], hard: [] },
          swapScores: { easy: [], classic: [], hard: [entry({})] },
        },
        version: 1,
      }),
    );

    await useHighScores.persist.rehydrate();

    const { scores, swapScores } = useHighScores.getState();

    expect(scores.classic6).toHaveLength(1);
    expect(scores.classic7).toEqual([]);
    expect(swapScores.hard8).toHaveLength(1);
    expect(swapScores.classic7).toEqual([]);
  });

  it("truncates to the top entries", () => {
    const { addEntry } = useHighScores.getState();
    for (let index = 0; index < MAX_ENTRIES + 3; index++) {
      addEntry("easy", entry({ guesses: index + 1 }));
    }
    const entries = useHighScores.getState().scores.easy;

    expect(entries).toHaveLength(MAX_ENTRIES);
    expect(entries.at(-1)?.guesses).toBe(MAX_ENTRIES);
  });

  it("ignores a duplicate run id", () => {
    const { addEntry } = useHighScores.getState();
    addEntry("easy", entry({ id: 42 }));
    addEntry("easy", entry({ id: 42 }));

    expect(useHighScores.getState().scores.easy).toHaveLength(1);
  });

  it("qualifies only runs that beat the worst of a full board", () => {
    const full = Array.from({ length: MAX_ENTRIES }, () =>
      entry({ guesses: 5, elapsedMs: 60_000 }),
    );

    expect(qualifies([], { guesses: 10, elapsedMs: 1 })).toBe(true);
    expect(qualifies(full, { guesses: 4, elapsedMs: 99_000 })).toBe(true);
    expect(qualifies(full, { guesses: 5, elapsedMs: 59_000 })).toBe(true);
    expect(qualifies(full, { guesses: 5, elapsedMs: 60_000 })).toBe(false);
    expect(qualifies(full, { guesses: 6, elapsedMs: 1 })).toBe(false);
  });
});

describe("practice stats (0016)", () => {
  it("counts wins and losses, and wins by number of guesses", () => {
    const { recordGame } = useHighScores.getState();
    recordGame("classic6", game(true, 4));
    recordGame("classic6", game(false, 8));
    recordGame("classic6", game(true, 3));
    recordGame("classic6", game(true, 4));

    const stats = useHighScores.getState().stats.classic6;

    expect(stats.played).toBe(4);
    expect(stats.won).toBe(3);
    expect(stats.distribution.slice(0, 5)).toEqual([0, 0, 1, 2, 0]);
  });

  it("gives every guess count up to the row limit a bar", () => {
    useHighScores.getState().recordGame("hard8", game(true, 2));

    expect(useHighScores.getState().stats.hard8.distribution).toHaveLength(
      DIFFICULTIES.hard8.maxGuesses,
    );
  });

  it("counts a loss that used no rows, as a give-up on a blank board", () => {
    useHighScores.getState().recordGame("easy", game(false, 0));

    const stats = useHighScores.getState().stats.easy;

    expect(stats.played).toBe(1);
    expect(stats.won).toBe(0);
  });

  it("ends the streak on a loss and keeps the best one", () => {
    const { recordGame } = useHighScores.getState();
    recordGame("easy", game(true, 5));
    recordGame("easy", game(true, 5));
    recordGame("easy", game(false, 10));
    recordGame("easy", game(true, 5));

    const stats = useHighScores.getState().stats.easy;

    expect(stats.currentStreak).toBe(1);
    expect(stats.bestStreak).toBe(2);
  });

  it("counts a game once, however often it is reported", () => {
    const { recordGame } = useHighScores.getState();
    const finished = game(true, 5);
    recordGame("classic6", finished);
    recordGame("classic6", finished);

    expect(useHighScores.getState().stats.classic6.played).toBe(1);
  });

  it("keeps difficulties and swap mode apart", () => {
    const { recordGame } = useHighScores.getState();
    recordGame("hard8", game(true, 6));
    recordGame("classic6", game(true, 6), true);

    const { stats, swapStats } = useHighScores.getState();

    expect(stats.hard8.played).toBe(1);
    expect(stats.classic6.played).toBe(0);
    expect(swapStats.classic6.played).toBe(1);
    expect(swapStats.hard8.played).toBe(0);
  });

  it("clears with the scores, without counting the shown game again", () => {
    const { recordGame, clear } = useHighScores.getState();
    const finished = game(true, 5);
    recordGame("classic6", finished);
    clear();
    recordGame("classic6", finished);

    expect(useHighScores.getState().stats.classic6.played).toBe(0);
  });

  it("moves a save from before the level ids were renamed onto the new ids", async () => {
    localStorage.setItem(
      "app:highscores",
      JSON.stringify({
        state: {
          scores: { classicPlusPlus: [entry({})] },
          swapScores: { hard: [entry({})] },
          stats: {
            classicPlus: {
              played: 3,
              won: 3,
              currentStreak: 3,
              bestStreak: 3,
              distribution: [0, 0, 0, 3, 0, 0, 0, 0],
            },
          },
          swapStats: {},
        },
        version: 1,
      }),
    );

    await useHighScores.persist.rehydrate();

    const { scores, swapScores, stats } = useHighScores.getState();

    expect(scores.classic8).toHaveLength(1);
    expect(swapScores.hard8).toHaveLength(1);
    expect(stats.classic7.played).toBe(3);
    expect(Object.keys(scores)).not.toContain("classicPlusPlus");
  });

  it("gives a save from before practice stats empty stats", async () => {
    localStorage.setItem(
      "app:highscores",
      JSON.stringify({
        state: {
          scores: { easy: [], classic: [entry({})], classicPlus: [], hard: [] },
        },
        version: 1,
      }),
    );

    await useHighScores.persist.rehydrate();

    const { scores, stats, swapStats } = useHighScores.getState();

    expect(scores.classic6).toHaveLength(1);
    expect(stats.classic6.played).toBe(0);
    expect(swapStats.hard8.played).toBe(0);
  });
});
