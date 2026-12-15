import { paletteFor, type Color } from "@/features/game/logic";
import { gameMachine, maxGuessesFor } from "@/features/game/machine";
import { GAME_STORAGE_KEY, loadGame } from "@/features/game/persistence";
import { createActor } from "xstate";
import {
  DAILY_DIFFICULTY,
  STREAK_MAX_GUESSES,
  UNRECORDED_MAX_GUESSES,
  dailyGameInput,
  dailySecret,
  nextDailyEvent,
  DAILY_MAX_GUESSES,
  LONG_STREAK_MAX_GUESSES,
} from "./daily";
import {
  DAILY_GAME_STORAGE_KEY,
  isPlayedElsewhere,
  loadDailyGame,
  recordDailyResult,
  saveDailyGame,
} from "./persistence";
import { useDailyResults } from "./store";

const TODAY = 5;

/* A daily game wired the way DailyMachineProvider wires it. */
function startDailyGame(number = TODAY) {
  const actor = createActor(gameMachine, {
    input: dailyGameInput(number),
    snapshot: loadDailyGame(number),
  }).start();
  actor.subscribe((snapshot) => {
    saveDailyGame(snapshot);
    recordDailyResult(snapshot);
  });

  return actor;
}

function guess(actor: ReturnType<typeof startDailyGame>, colors: Color[]) {
  for (const color of colors) actor.send({ type: "ADD_PEG", color });
  actor.send({ type: "SUBMIT" });
}

/* A full row that can't win: the secret with its first peg swapped. */
function wrongGuess(number = TODAY): Color[] {
  const [first, ...rest] = dailySecret(number);
  const other = paletteFor(DAILY_DIFFICULTY).find((color) => color !== first);

  return [other ?? first, ...rest];
}

beforeEach(() => {
  localStorage.clear();
  useDailyResults.setState(useDailyResults.getInitialState(), true);
});

describe("daily game save", () => {
  it("restores today's game after a reload", () => {
    const actor = startDailyGame();
    guess(actor, wrongGuess());

    const { context, value } = startDailyGame().getSnapshot();

    expect(value).toBe("playing");
    expect(context.guesses).toHaveLength(1);
    expect(context.secret).toEqual(dailySecret(TODAY));
    expect(context.dailyNumber).toBe(TODAY);
  });

  it("keeps a finished day finished: no second attempt after a reload", () => {
    guess(startDailyGame(), dailySecret(TODAY));

    const restored = startDailyGame();
    restored.send({ type: "NEW_GAME" });

    expect(restored.getSnapshot().value).toBe("won");
  });

  it("starts fresh the next day when the last game wasn't finished", () => {
    guess(startDailyGame(), wrongGuess());

    const { context } = startDailyGame(TODAY + 1).getSnapshot();

    expect(context.guesses).toHaveLength(0);
    expect(context.secret).toEqual(dailySecret(TODAY + 1));
  });

  it("keeps yesterday's finished game, to share, until today's code starts", () => {
    guess(startDailyGame(), dailySecret(TODAY));

    const tomorrow = startDailyGame(TODAY + 1);
    expect(tomorrow.getSnapshot().value).toBe("won");
    expect(tomorrow.getSnapshot().context.dailyNumber).toBe(TODAY);

    // Play today's code replaces it, and a reload doesn't bring it back.
    tomorrow.send(nextDailyEvent(TODAY + 1));
    const { value, context } = startDailyGame(TODAY + 1).getSnapshot();

    expect(value).toBe("playing");
    expect(context.dailyNumber).toBe(TODAY + 1);
    expect(context.secret).toEqual(dailySecret(TODAY + 1));
  });

  it("lets a finished game older than yesterday go", () => {
    guess(startDailyGame(), dailySecret(TODAY));

    const { value, context } = startDailyGame(TODAY + 2).getSnapshot();

    expect(value).toBe("playing");
    expect(context.dailyNumber).toBe(TODAY + 2);
  });

  it("leaves the practice game's save alone", () => {
    guess(startDailyGame(), wrongGuess());

    expect(localStorage.getItem(GAME_STORAGE_KEY)).toBeNull();
    expect(loadGame()).toBeUndefined();
  });
});

describe("daily results", () => {
  it("records a win with its guess count", () => {
    const actor = startDailyGame();
    guess(actor, wrongGuess());
    guess(actor, dailySecret(TODAY));

    expect(useDailyResults.getState().results[TODAY]).toMatchObject({
      isWon: true,
      guesses: 2,
    });
  });

  it("records the rows of a day dealt short by a long streak (0012)", () => {
    const actor = createActor(gameMachine, {
      input: dailyGameInput(TODAY, LONG_STREAK_MAX_GUESSES),
    }).start();
    actor.subscribe(recordDailyResult);
    for (let turn = 0; turn < LONG_STREAK_MAX_GUESSES; turn++) {
      guess(actor, wrongGuess());
    }

    expect(useDailyResults.getState().results[TODAY]).toEqual({
      isWon: false,
      guesses: LONG_STREAK_MAX_GUESSES,
      elapsedMs: expect.any(Number),
      maxGuesses: LONG_STREAK_MAX_GUESSES,
    });
  });

  it("restores a day with 8 rows while its 8th guess is left (0012)", () => {
    const actor = createActor(gameMachine, {
      input: dailyGameInput(TODAY, DAILY_MAX_GUESSES),
    }).start();
    actor.subscribe(saveDailyGame);
    for (let turn = 0; turn < DAILY_MAX_GUESSES - 1; turn++) {
      guess(actor, wrongGuess());
    }

    const restored = loadDailyGame(TODAY);

    expect(restored?.value).toBe("playing");
    expect(restored && maxGuessesFor(restored.context)).toBe(DAILY_MAX_GUESSES);
  });

  /* Dealt with a streak's 7 rows, then opened by a player without one. */
  function saveStreakBoard() {
    const actor = createActor(gameMachine, {
      input: dailyGameInput(TODAY, STREAK_MAX_GUESSES),
    }).start();
    actor.subscribe(saveDailyGame);

    return actor;
  }

  it("gives an unguessed board the rows the streak gives now, pegs kept (0012)", () => {
    const [color] = wrongGuess();
    saveStreakBoard().send({ type: "ADD_PEG", color });

    const restored = loadDailyGame(TODAY);

    expect(restored && maxGuessesFor(restored.context)).toBe(DAILY_MAX_GUESSES);
    expect(restored?.context.current[0]).toBe(color);
  });

  it("keeps a board's rows from the first guess on (0012)", () => {
    guess(saveStreakBoard(), wrongGuess());

    const restored = loadDailyGame(TODAY);

    expect(restored && maxGuessesFor(restored.context)).toBe(
      STREAK_MAX_GUESSES,
    );
  });

  it("restores a save from before streak rows with 7 rows", () => {
    guess(startDailyGame(), wrongGuess());
    const saved = JSON.parse(localStorage.getItem(DAILY_GAME_STORAGE_KEY)!);
    delete saved.context.dailyMaxGuesses;
    localStorage.setItem(DAILY_GAME_STORAGE_KEY, JSON.stringify(saved));

    const restored = loadDailyGame(TODAY);

    expect(restored && maxGuessesFor(restored.context)).toBe(
      UNRECORDED_MAX_GUESSES,
    );
  });

  it("records nothing while the game is in progress", () => {
    guess(startDailyGame(), wrongGuess());

    expect(useDailyResults.getState().results).toEqual({});
  });

  it("records running out of guesses as a loss", () => {
    const actor = startDailyGame();
    for (let row = 0; row < DAILY_MAX_GUESSES; row++) {
      guess(actor, wrongGuess());
    }

    expect(useDailyResults.getState().results[TODAY]).toMatchObject({
      isWon: false,
      guesses: DAILY_MAX_GUESSES,
    });
  });

  it("records revealing the code as a loss", () => {
    startDailyGame().send({ type: "GIVE_UP" });

    expect(useDailyResults.getState().results[TODAY]?.isWon).toBe(false);
  });
});

/* Import brings a day's result but never its board (0017). */
describe("a day played elsewhere", () => {
  const IMPORTED = { isWon: true, guesses: 4, elapsedMs: 60_000 };

  it("is today's result with no board for it here", () => {
    useDailyResults.getState().record(TODAY, IMPORTED);

    expect(isPlayedElsewhere(TODAY)).toBe(true);
  });

  it("is today's imported result over a board started here and left", () => {
    guess(startDailyGame(), wrongGuess());
    useDailyResults.getState().record(TODAY, IMPORTED);

    expect(isPlayedElsewhere(TODAY)).toBe(true);
  });

  it("isn't a day finished on this browser's board", () => {
    guess(startDailyGame(), dailySecret(TODAY));

    expect(isPlayedElsewhere(TODAY)).toBe(false);
  });

  it("isn't a day without a result", () => {
    guess(startDailyGame(), wrongGuess());

    expect(isPlayedElsewhere(TODAY)).toBe(false);
  });

  it("is still today's imported result when yesterday's board is kept to share", () => {
    guess(startDailyGame(TODAY - 1), dailySecret(TODAY - 1));
    useDailyResults.getState().record(TODAY, IMPORTED);

    expect(isPlayedElsewhere(TODAY)).toBe(true);
  });
});
