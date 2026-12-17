import { useHighScores } from "@/features/highscores/store";
import { DIFFICULTIES } from "./logic";
import { newGameEvent } from "./newGame";
import { useSettings } from "./store/settings";
import { LONG_STREAK_CAP_WINS, STREAK_CAP_WINS } from "./streakRows";

const fullRows = DIFFICULTIES.classic8.maxGuesses;

// Each game's own id: the store counts a repeated id only once.
let gameId = 0;

/* Wins in a row on Classic 8, through the store's own counting. */
function winInARow(count: number) {
  for (let game = 0; game < count; game++) {
    gameId++;
    useHighScores
      .getState()
      .recordGame("classic8", { id: gameId, isWon: true, guesses: 4 });
  }
}

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
  useHighScores.setState(useHighScores.getInitialState(), true);
});

describe("newGameEvent", () => {
  it("deals every row while Streak challenge is off", () => {
    winInARow(LONG_STREAK_CAP_WINS);

    expect(newGameEvent("classic8").maxGuesses).toBeUndefined();
  });

  it("caps rows from the streak once Streak challenge is on", () => {
    useSettings.getState().setStreakRowsEnabled(true);
    expect(newGameEvent("classic8").maxGuesses).toBe(fullRows);

    winInARow(STREAK_CAP_WINS);
    expect(newGameEvent("classic8").maxGuesses).toBe(fullRows - 1);

    winInARow(LONG_STREAK_CAP_WINS - STREAK_CAP_WINS);
    expect(newGameEvent("classic8").maxGuesses).toBe(fullRows - 2);
  });

  it("gives every row back after a loss", () => {
    useSettings.getState().setStreakRowsEnabled(true);
    winInARow(LONG_STREAK_CAP_WINS);
    useHighScores.getState().recordGame("classic8", {
      id: ++gameId,
      isWon: false,
      guesses: fullRows,
    });

    expect(newGameEvent("classic8").maxGuesses).toBe(fullRows);
  });

  it("reads the Sneaky computer's own streak, not the normal one", () => {
    useSettings.getState().setStreakRowsEnabled(true);
    winInARow(LONG_STREAK_CAP_WINS);
    useSettings.getState().setSwapEnabled(true);

    const event = newGameEvent("classic8");
    expect(event.isSwapMode).toBe(true);
    expect(event.maxGuesses).toBe(fullRows);
  });

  it("counts each level's streak apart", () => {
    useSettings.getState().setStreakRowsEnabled(true);
    winInARow(LONG_STREAK_CAP_WINS);

    expect(newGameEvent("classic6").maxGuesses).toBe(
      DIFFICULTIES.classic6.maxGuesses,
    );
  });
});
