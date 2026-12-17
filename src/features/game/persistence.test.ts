import {
  UNRECORDED_MAX_GUESSES,
  DAILY_MAX_GUESSES,
} from "@/features/daily/daily";
import { createActor } from "xstate";
import { DIFFICULTIES } from "./logic";
import { gameMachine, maxGuessesFor } from "./machine";
import { GAME_STORAGE_KEY, loadGame, saveGame } from "./persistence";

const sequence = (values: number[]) => {
  let index = 0;

  return () => values[index++ % values.length];
};

/*
 * A save as `saveGame` writes it for a fresh Classic game, with `context`
 * fields overridden; each case breaks exactly one thing.
 */
function stored(context: object, save: object = {}) {
  return JSON.stringify({
    version: 1,
    value: "playing",
    context: {
      difficulty: "classic6",
      secret: ["red", "cyan", "green", "yellow"],
      guesses: [],
      current: [null, null, null, null],
      target: 0,
      placed: [],
      startedAt: 0,
      finishedAt: 0,
      dailyNumber: null,
      isSwapMode: false,
      ...context,
    },
    ...save,
  });
}

/* Scored rows that never win. */
function rowsOf(count: number) {
  return Array.from({ length: count }, () => ({
    pegs: ["red", "red", "red", "red"],
    black: 1,
    white: 0,
  }));
}

beforeEach(() => localStorage.clear());

describe("game persistence", () => {
  it("restores an in-progress game after a reload", () => {
    const actor = createActor(gameMachine, {
      input: { difficulty: "classic6", randomInt: sequence([0, 4, 3, 2]) },
    }).start();
    actor.subscribe(saveGame);
    for (const color of ["cyan", "red", "green", "yellow"] as const) {
      actor.send({ type: "ADD_PEG", color });
    }
    actor.send({ type: "SUBMIT" });
    actor.send({ type: "ADD_PEG", color: "red" });

    const restored = createActor(gameMachine, {
      input: { difficulty: "easy" },
      snapshot: loadGame(),
    }).start();
    const { context, value } = restored.getSnapshot();

    expect(value).toBe("playing");
    expect(context.difficulty).toBe("classic6");
    expect(context.secret).toEqual(["red", "cyan", "green", "yellow"]);
    expect(context.guesses).toHaveLength(1);
    expect(context.current).toEqual(["red", null, null, null]);
    expect(context.startedAt).toBe(actor.getSnapshot().context.startedAt);

    // randomInt is re-attached, so starting a new game still works.
    restored.send({ type: "NEW_GAME" });
    expect(restored.getSnapshot().context.guesses).toEqual([]);
  });

  it("loads a complete save, the baseline the cases below each break", () => {
    localStorage.setItem(GAME_STORAGE_KEY, stored({}));

    expect(loadGame()?.value).toBe("playing");
  });

  it("restores swap mode", () => {
    const actor = createActor(gameMachine, {
      input: { difficulty: "classic6", isSwapMode: true },
    }).start();
    saveGame(actor.getSnapshot());

    expect(loadGame()!.context.isSwapMode).toBe(true);
  });

  it("restores a capped practice game's rows (0019)", () => {
    const rows = DIFFICULTIES.classic6.maxGuesses - 2;
    const actor = createActor(gameMachine, {
      input: { difficulty: "classic6", practiceMaxGuesses: rows },
    }).start();
    saveGame(actor.getSnapshot());

    expect(maxGuessesFor(loadGame()!.context)).toBe(rows);
  });

  it("gives a save from before Streak challenge every row", () => {
    localStorage.setItem(GAME_STORAGE_KEY, stored({}));

    expect(maxGuessesFor(loadGame()!.context)).toBe(
      DIFFICULTIES.classic6.maxGuesses,
    );
  });

  it("keeps a saved slot target", () => {
    const actor = createActor(gameMachine, {
      input: { difficulty: "classic6", randomInt: sequence([0]) },
    }).start();
    actor.subscribe(saveGame);
    actor.send({ type: "SELECT_SLOT", index: 3 });
    actor.send({ type: "ADD_PEG", color: "green" });

    const { context } = loadGame()!;

    expect(context.target).toBe(0);
    expect(context.placed).toEqual([3]);
  });

  it("restores a finished game in its final state", () => {
    const actor = createActor(gameMachine, {
      input: { difficulty: "classic6", randomInt: sequence([0, 4, 3, 2]) },
    }).start();
    actor.subscribe(saveGame);
    for (const color of ["red", "cyan", "green", "yellow"] as const) {
      actor.send({ type: "ADD_PEG", color });
    }
    actor.send({ type: "SUBMIT" });

    expect(loadGame()?.value).toBe("won");
  });

  it.each([
    ["nothing saved", null],
    ["invalid JSON", "{"],
    ["an old version", stored({}, { version: 0 })],
    ["a secret of the wrong length", stored({ secret: ["red"] })],
    [
      "a colour outside the difficulty's palette",
      stored({ secret: ["red", "cyan", "green", "blue"] }),
    ],
    [
      "a daily number that isn't a whole number",
      stored({ dailyNumber: "today" }),
    ],
    ["a missing field", stored({ isSwapMode: undefined })],
    [
      "a game in play with every row used",
      stored({ guesses: rowsOf(DIFFICULTIES.classic6.maxGuesses) }),
    ],
    [
      "a daily game in play with every daily row used",
      stored({ guesses: rowsOf(UNRECORDED_MAX_GUESSES), dailyNumber: 3 }),
    ],
    [
      "a daily row count the rules never deal",
      stored({ dailyNumber: 3, dailyMaxGuesses: DAILY_MAX_GUESSES + 1 }),
    ],
    [
      "a practice row count Streak challenge never deals",
      stored({ practiceMaxGuesses: DIFFICULTIES.classic6.maxGuesses - 3 }),
    ],
    [
      "a capped game in play with every capped row used",
      stored({
        practiceMaxGuesses: DIFFICULTIES.classic6.maxGuesses - 2,
        guesses: rowsOf(DIFFICULTIES.classic6.maxGuesses - 2),
      }),
    ],
  ])("starts fresh given %s", (_label, stored) => {
    if (stored !== null) localStorage.setItem(GAME_STORAGE_KEY, stored);

    expect(loadGame()).toBeUndefined();
  });
});
