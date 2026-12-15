import {
  STREAK_MAX_GUESSES,
  DAILY_MAX_GUESSES,
  LONG_STREAK_MAX_GUESSES,
  UNRECORDED_MAX_GUESSES,
} from "@/features/daily/daily";
import { useDailyResults } from "@/features/daily/store";
import { DIFFICULTIES } from "@/features/game/logic";
import { useHighScores } from "./store";
import {
  exportStats,
  importStats,
  parseStatsFile,
  statsFileName,
} from "./transfer";

function resetStores() {
  localStorage.clear();
  useDailyResults.setState(useDailyResults.getInitialState(), true);
  useHighScores.setState(useHighScores.getInitialState(), true);
}

/*
 * A file exported on another device: played there through the real store
 * actions, then this device starts over as a new player.
 */
function fileFromOtherDevice(play: () => void): string {
  resetStores();
  play();
  const text = JSON.stringify(exportStats());
  resetStores();

  return text;
}

function importText(text: string) {
  const parsed = parseStatsFile(text);
  if (!parsed) throw new Error("Not a stats file");

  importStats(parsed);
}

const daily = () => useDailyResults.getState();
const scores = () => useHighScores.getState();

beforeEach(resetStores);

describe("export", () => {
  it("writes a versioned file with each feature in its own named section", () => {
    daily().record(5, { isWon: true, guesses: 4, elapsedMs: 83_000 });
    daily().record(6, { isWon: false, guesses: 8, elapsedMs: 120_000 });
    scores().addEntry("classic6", {
      id: 1,
      name: "Ada",
      guesses: 4,
      elapsedMs: 83_000,
    });
    scores().recordGame("classic6", { id: 1, isWon: true, guesses: 4 });

    // Through JSON, as the file is written.
    const file = JSON.parse(
      JSON.stringify(exportStats(new Date("2026-12-07T10:00:00Z"))),
    );

    expect(Object.keys(file).toSorted()).toEqual([
      "daily",
      "exportedAt",
      "kind",
      "practice",
      "version",
    ]);
    expect(file).toMatchObject({
      kind: "tyrko-stats",
      version: 1,
      exportedAt: "2026-12-07T10:00:00.000Z",
    });
    // Days keyed by their number, each result an object with named fields.
    expect(file.daily).toEqual({
      results: {
        5: { isWon: true, guesses: 4, elapsedMs: 83_000 },
        6: { isWon: false, guesses: 8, elapsedMs: 120_000 },
      },
    });
    expect(Object.keys(file.practice).toSorted()).toEqual([
      "scores",
      "stats",
      "swapScores",
      "swapStats",
    ]);
    expect(file.practice.scores.classic6).toEqual([
      {
        id: 1,
        name: "Ada",
        guesses: 4,
        elapsedMs: 83_000,
        achievedAt: expect.any(Number),
      },
    ]);
    expect(file.practice.scores.easy).toEqual([]);
    expect(file.practice.stats.classic6).toMatchObject({ played: 1, won: 1 });
  });

  it("names the file after the local day", () => {
    /*
     * Just after midnight and late in the evening: the UTC date differs from
     * the local one at one end of the day or the other, east or west of UTC.
     */
    for (const hour of [0, 23]) {
      expect(statsFileName(new Date(2026, 11, 7, hour, 30))).toBe(
        "tyrko-stats-2026-12-07.json",
      );
    }
  });

  it("reads back what it wrote", () => {
    const text = fileFromOtherDevice(() => {
      daily().record(5, { isWon: true, guesses: 4, elapsedMs: 83_000 });
    });

    importText(text);

    expect(daily().results[5]).toEqual({
      isWon: true,
      guesses: 4,
      elapsedMs: 83_000,
    });
  });
});

describe("import merging", () => {
  it("adds the other device's days and keeps this device's result for a day both played", () => {
    const text = fileFromOtherDevice(() => {
      daily().record(10, { isWon: true, guesses: 3, elapsedMs: 50_000 });
      daily().record(11, { isWon: true, guesses: 6, elapsedMs: 90_000 });
    });
    daily().record(11, { isWon: false, guesses: 8, elapsedMs: 200_000 });
    daily().record(12, { isWon: true, guesses: 5, elapsedMs: 70_000 });

    importText(text);

    expect(daily().results).toEqual({
      10: { isWon: true, guesses: 3, elapsedMs: 50_000 },
      // One try per daily code: the result already here stands.
      11: { isWon: false, guesses: 8, elapsedMs: 200_000 },
      12: { isWon: true, guesses: 5, elapsedMs: 70_000 },
    });
  });

  it("combines high score lists, each run once, cut back to the best ten", () => {
    const text = fileFromOtherDevice(() => {
      for (let id = 1; id <= 8; id++) {
        scores().addEntry("classic6", {
          id,
          name: "Phone",
          guesses: 3 + (id % 4),
          elapsedMs: id * 1_000,
        });
      }
    });
    // Run 1 is on both devices, as after an earlier import.
    scores().addEntry("classic6", {
      id: 1,
      name: "Phone",
      guesses: 4,
      elapsedMs: 1_000,
    });
    for (const [id, guesses] of [
      [101, 4],
      [102, 2],
      [103, 3],
      [104, 4],
    ]) {
      scores().addEntry("classic6", {
        id,
        name: "Laptop",
        guesses,
        elapsedMs: id * 1_000,
      });
    }

    importText(text);

    const list = scores().scores.classic6;
    expect(list).toHaveLength(10);
    expect(new Set(list.map((entry) => entry.id)).size).toBe(10);
    // Fewest guesses first, as on any high score list.
    const guesses = list.map((entry) => entry.guesses);
    expect(guesses).toEqual(guesses.toSorted((a, b) => a - b));
    // The best run of all came from this device (2 guesses) and still leads.
    expect(list[0]).toMatchObject({ id: 102, guesses: 2 });
  });

  it("keeps whichever device played more practice games, per difficulty", () => {
    const text = fileFromOtherDevice(() => {
      for (let id = 1; id <= 5; id++) {
        scores().recordGame("classic6", { id, isWon: id !== 3, guesses: 4 });
      }
      scores().recordGame("easy", { id: 6, isWon: true, guesses: 5 });
    });
    for (let id = 11; id <= 13; id++) {
      scores().recordGame("classic6", { id, isWon: true, guesses: 4 });
    }
    scores().recordGame("easy", { id: 14, isWon: true, guesses: 3 });
    scores().recordGame("easy", { id: 15, isWon: false, guesses: 10 });

    importText(text);

    // Classic: 5 games there beat 3 here. Easy: 2 here beat 1 there.
    expect(scores().stats.classic6).toMatchObject({ played: 5, won: 4 });
    expect(scores().stats.easy).toMatchObject({ played: 2, won: 1 });
  });

  it("changes nothing when the same file is imported again", () => {
    const text = fileFromOtherDevice(() => {
      daily().record(10, { isWon: true, guesses: 3, elapsedMs: 50_000 });
      scores().addEntry("hard8", {
        id: 1,
        name: "Phone",
        guesses: 6,
        elapsedMs: 9_000,
      });
      scores().recordGame("hard8", { id: 1, isWon: true, guesses: 6 });
    });
    daily().record(12, { isWon: true, guesses: 5, elapsedMs: 70_000 });

    importText(text);
    const once = { daily: daily().results, practice: scores() };
    importText(text);

    expect(daily().results).toEqual(once.daily);
    expect(scores().scores).toEqual(once.practice.scores);
    expect(scores().stats).toEqual(once.practice.stats);
  });

  it("keeps swap-mode lists and stats apart from normal ones", () => {
    const text = fileFromOtherDevice(() => {
      scores().addEntry(
        "classic6",
        { id: 1, name: "Phone", guesses: 5, elapsedMs: 9_000 },
        true,
      );
    });

    importText(text);

    expect(scores().swapScores.classic6).toHaveLength(1);
    expect(scores().scores.classic6).toEqual([]);
  });
});

describe("reading a file", () => {
  it("refuses text that isn't a stats file, or one from a newer version", () => {
    const valid = JSON.parse(JSON.stringify(exportStats()));

    expect(parseStatsFile("not json")).toBeNull();
    expect(parseStatsFile("[]")).toBeNull();
    expect(
      parseStatsFile(JSON.stringify({ ...valid, kind: "something-else" })),
    ).toBeNull();
    expect(
      parseStatsFile(JSON.stringify({ ...valid, version: valid.version + 1 })),
    ).toBeNull();
  });

  it("refuses a file that's missing a section or has one of the wrong type", () => {
    const valid = JSON.parse(JSON.stringify(exportStats()));
    const broken = [
      { kind: valid.kind, version: valid.version },
      { ...valid, daily: undefined },
      { ...valid, daily: "every day" },
      { ...valid, daily: { results: [] } },
      { ...valid, practice: undefined },
      { ...valid, practice: { ...valid.practice, stats: "many" } },
      { ...valid, practice: { ...valid.practice, swapScores: undefined } },
    ];

    for (const file of broken) {
      expect(parseStatsFile(JSON.stringify(file))).toBeNull();
    }
    // The file they were all made from is fine.
    expect(parseStatsFile(JSON.stringify(valid))).not.toBeNull();
  });

  it("ignores sections and fields it doesn't know, so a newer file still imports", () => {
    const file = JSON.parse(
      fileFromOtherDevice(() => {
        daily().record(10, { isWon: true, guesses: 3, elapsedMs: 50_000 });
      }),
    );
    file.achievements = { firstWin: true };
    file.daily.results[10].hintsUsed = 2;

    importText(JSON.stringify(file));

    expect(daily().results[10]).toMatchObject({
      isWon: true,
      guesses: 3,
      elapsedMs: 50_000,
    });
  });

  it("drops a guess count the level's rows don't allow, so every win has a bar", () => {
    // Hand-written: no real export holds these.
    const entry = { name: "Ada", elapsedMs: 9_000, achievedAt: 1 };
    const text = JSON.stringify({
      kind: "tyrko-stats",
      version: 1,
      daily: {
        results: {
          10: { isWon: true, guesses: UNRECORDED_MAX_GUESSES, elapsedMs: 1 },
          11: {
            isWon: true,
            guesses: UNRECORDED_MAX_GUESSES + 1,
            elapsedMs: 1,
          },
        },
      },
      practice: {
        scores: {
          classic6: [
            { ...entry, id: 1, guesses: DIFFICULTIES.classic6.maxGuesses },
            { ...entry, id: 2, guesses: DIFFICULTIES.classic6.maxGuesses + 1 },
          ],
        },
        swapScores: {},
        stats: {
          classic6: {
            played: 1,
            won: 1,
            currentStreak: 1,
            bestStreak: 1,
            distribution: [0, 0, 0, 1],
          },
        },
        swapStats: {},
      },
    });

    importText(text);

    expect(Object.keys(daily().results)).toEqual(["10"]);
    expect(scores().scores.classic6.map(({ id }) => id)).toEqual([1]);
    expect(scores().stats.classic6.played).toBe(0);
  });

  it("checks a daily guess count against that day's own rows (0012)", () => {
    // Hand-written: the row counts are the case under test.
    const result = (guesses: number, maxGuesses: number) => ({
      isWon: true,
      guesses,
      elapsedMs: 1,
      maxGuesses,
    });
    const text = JSON.stringify({
      kind: "tyrko-stats",
      version: 1,
      daily: {
        results: {
          10: result(LONG_STREAK_MAX_GUESSES, LONG_STREAK_MAX_GUESSES),
          11: result(STREAK_MAX_GUESSES, LONG_STREAK_MAX_GUESSES),
          12: result(3, 5),
          13: result(DAILY_MAX_GUESSES, DAILY_MAX_GUESSES),
          14: result(3, DAILY_MAX_GUESSES + 1),
        },
      },
      practice: { scores: {}, swapScores: {}, stats: {}, swapStats: {} },
    });

    importText(text);

    expect(Object.keys(daily().results)).toEqual(["10", "13"]);
  });

  it("drops a broken day or entry and keeps the rest", () => {
    // Hand-written: a corrupt file is the case under test.
    const text = JSON.stringify({
      kind: "tyrko-stats",
      version: 1,
      daily: {
        results: {
          10: { isWon: true, guesses: 3, elapsedMs: 50_000 },
          11: { isWon: "yes", guesses: 3, elapsedMs: 50_000 },
          soon: { isWon: true, guesses: 3, elapsedMs: 50_000 },
        },
      },
      practice: {
        scores: {
          classic6: [
            { id: 1, name: "Ada", guesses: 4, elapsedMs: 9_000, achievedAt: 1 },
            { id: 2, name: "Bob", guesses: -1, elapsedMs: 9_000 },
          ],
        },
        swapScores: {},
        stats: { classic6: { played: "many" } },
        swapStats: {},
      },
    });

    importText(text);

    expect(Object.keys(daily().results)).toEqual(["10"]);
    expect(scores().scores.classic6.map((entry) => entry.id)).toEqual([1]);
    expect(scores().stats.classic6.played).toBe(0);
  });
});
