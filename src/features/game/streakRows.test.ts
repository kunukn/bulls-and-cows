import { DIFFICULTIES, DIFFICULTY_KEYS, type Difficulty } from "./logic";
import {
  isPracticeRowCount,
  LONG_STREAK_CAP_WINS,
  practiceRows,
  STREAK_CAP_WINS,
} from "./streakRows";

/*
 * The fewest rows that perfect play needs, from research
 * (docs/research/2026-12-17-streak-rows.md, 2026-12-18-easy-4.md,
 * 2026-12-18-classic-4.md): the spec every cap must meet.
 */
const ALWAYS_WINNABLE_WITHIN: Record<Difficulty, number> = {
  easy4: 5,
  easy: 5,
  easyMini: 5,
  classic4: 4,
  classic6: 5,
  classic7: 6,
  classic8: 6,
  hard6: 6,
  hard7: 7,
  hard8: 8,
};

describe("practiceRows", () => {
  it("caps no row before the streak reaches the first step", () => {
    expect(practiceRows("classic8", false, 0)).toBe(8);
    expect(practiceRows("classic8", false, STREAK_CAP_WINS - 1)).toBe(8);
  });

  it("caps one row from the first step and two from the long one", () => {
    expect(practiceRows("classic8", false, STREAK_CAP_WINS)).toBe(7);
    expect(practiceRows("classic8", false, LONG_STREAK_CAP_WINS - 1)).toBe(7);
    expect(practiceRows("classic8", false, LONG_STREAK_CAP_WINS)).toBe(6);
    expect(practiceRows("hard8", false, LONG_STREAK_CAP_WINS + 20)).toBe(8);
  });

  it.each(["easy4", "easyMini"] as const)(
    "caps one row at most on %s, where two would leave too few to win",
    (level) => {
      expect(practiceRows(level, false, STREAK_CAP_WINS)).toBe(5);
      expect(practiceRows(level, false, LONG_STREAK_CAP_WINS)).toBe(5);
    },
  );

  it("caps one row at most against the Sneaky computer", () => {
    expect(practiceRows("classic8", true, STREAK_CAP_WINS)).toBe(7);
    expect(practiceRows("classic8", true, LONG_STREAK_CAP_WINS + 20)).toBe(7);
  });

  it.each(DIFFICULTY_KEYS)("keeps every %s board always winnable", (level) => {
    for (const isSwapMode of [false, true]) {
      const tightest = practiceRows(level, isSwapMode, 1000);
      expect(tightest).toBeGreaterThanOrEqual(ALWAYS_WINNABLE_WITHIN[level]);
      expect(tightest).toBeLessThan(DIFFICULTIES[level].maxGuesses);
    }
  });
});

describe("isPracticeRowCount", () => {
  it.each(["easy4", "easyMini"] as const)(
    "takes no row count below the one practiceRows deals on %s",
    (level) => {
      expect(isPracticeRowCount(level, 5)).toBe(true);
      expect(isPracticeRowCount(level, 4)).toBe(false);
    },
  );
});
