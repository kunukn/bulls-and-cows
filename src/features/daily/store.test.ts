import {
  DAILY_MAX_GUESSES,
  dailyMaxGuesses,
  STREAK_MAX_GUESSES,
  STREAK_ROWS_FROM_DAYS,
} from "./daily";
import {
  isFirstStreakRowsDay,
  streakBefore,
  summarize,
  useDailyResults,
  type DailyResult,
} from "./store";

const win = (guesses = 4): DailyResult => ({
  isWon: true,
  guesses,
  elapsedMs: 60_000,
});

const loss: DailyResult = {
  isWon: false,
  guesses: DAILY_MAX_GUESSES,
  elapsedMs: 60_000,
};

/* Records through the store, then reads the stats as the panel does. */
function summaryAfter(days: Record<number, DailyResult>, today: number) {
  for (const [day, result] of Object.entries(days)) {
    useDailyResults.getState().record(Number(day), result);
  }

  return summarize(useDailyResults.getState().results, today);
}

beforeEach(() => {
  localStorage.clear();
  useDailyResults.setState(useDailyResults.getInitialState(), true);
});

describe("daily stats", () => {
  it("starts a new player at zero", () => {
    expect(summaryAfter({}, 1)).toMatchObject({
      played: 0,
      won: 0,
      currentStreak: 0,
      bestStreak: 0,
    });
  });

  it("counts today's win in the streak", () => {
    const summary = summaryAfter({ 3: win(), 4: win(), 5: win() }, 5);

    expect(summary.currentStreak).toBe(3);
  });

  it("keeps the streak alive while today is still unplayed", () => {
    const summary = summaryAfter({ 3: win(), 4: win() }, 5);

    expect(summary.currentStreak).toBe(2);
  });

  it("ends the streak after a missed day", () => {
    expect(summaryAfter({ 3: win(), 4: win() }, 6).currentStreak).toBe(0);
  });

  it("starts the streak again after a gap", () => {
    const summary = summaryAfter({ 1: win(), 2: win(), 4: win() }, 4);

    expect(summary.currentStreak).toBe(1);
  });

  it("ends the streak on a loss", () => {
    expect(summaryAfter({ 3: win(), 4: loss }, 4).currentStreak).toBe(0);
  });

  it("remembers the best streak after it ends", () => {
    const summary = summaryAfter(
      { 1: win(), 2: win(), 3: win(), 4: loss, 5: win(), 6: win() },
      6,
    );

    expect(summary.bestStreak).toBe(3);
    expect(summary.currentStreak).toBe(2);
  });

  it("counts played days and wins separately", () => {
    const summary = summaryAfter({ 1: win(), 2: loss, 3: win() }, 3);

    expect(summary.played).toBe(3);
    expect(summary.won).toBe(2);
  });

  it("spreads wins by guess count and leaves losses out", () => {
    const { distribution } = summaryAfter(
      { 1: win(3), 2: win(3), 3: win(5), 4: loss },
      4,
    );

    expect(distribution).toHaveLength(DAILY_MAX_GUESSES);
    // Index 0 is a first-guess win.
    expect(distribution[2]).toBe(2);
    expect(distribution[4]).toBe(1);
    expect(distribution.reduce((sum, wins) => sum + wins, 0)).toBe(3);
  });

  it("keeps a day's first result: one attempt per code", () => {
    const { record } = useDailyResults.getState();
    record(7, loss);
    record(7, win());

    expect(useDailyResults.getState().results[7]).toEqual(loss);
  });
});

/* Days 1–10 won: day 11 is the first with a row fewer (0012). */
describe("streak rows", () => {
  const tenWins = Object.fromEntries(
    Array.from({ length: STREAK_ROWS_FROM_DAYS }, (_, index) => [
      index + 1,
      win(),
    ]),
  );

  it("counts the wins before a day, not the day itself", () => {
    expect(streakBefore(tenWins, 11)).toBe(10);
    expect(streakBefore(tenWins, 10)).toBe(9);
    expect(streakBefore({ ...tenWins, 11: win() }, 11)).toBe(10);
  });

  it("is broken by a loss or a missed day", () => {
    expect(streakBefore({ ...tenWins, 10: loss }, 11)).toBe(0);
    expect(streakBefore(tenWins, 12)).toBe(0);
  });

  it("takes a row away from the 10th win in a row, and gives it back after", () => {
    expect(dailyMaxGuesses(streakBefore(tenWins, 10))).toBe(DAILY_MAX_GUESSES);
    expect(dailyMaxGuesses(streakBefore(tenWins, 11))).toBe(STREAK_MAX_GUESSES);
    expect(dailyMaxGuesses(streakBefore({ ...tenWins, 11: loss }, 12))).toBe(
      DAILY_MAX_GUESSES,
    );
  });
});

describe("the first day with a row fewer", () => {
  const wins = (from: number, to: number, maxGuesses?: number) =>
    Object.fromEntries(
      Array.from({ length: to - from + 1 }, (_, index) => [
        from + index,
        { ...win(), ...(maxGuesses && { maxGuesses }) },
      ]),
    );

  it("is day 11 of a streak, and not day 12", () => {
    const tenWins = wins(1, 10, DAILY_MAX_GUESSES);

    expect(isFirstStreakRowsDay(tenWins, 10)).toBe(false);
    expect(isFirstStreakRowsDay(tenWins, 11)).toBe(true);
    expect(
      isFirstStreakRowsDay(
        { ...tenWins, 11: { ...win(), maxGuesses: STREAK_MAX_GUESSES } },
        12,
      ),
    ).toBe(false);
  });

  it("is later for a streak already past 10 when the rule came", () => {
    // Saved before the rule: no row count on any day.
    expect(isFirstStreakRowsDay(wins(1, 20), 21)).toBe(true);
  });
});
