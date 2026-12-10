import { useSettings } from "./settings";

/* Each test starts as a new player: no save, store back to its defaults. */
beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
});

test("starts dark and mirrors the scheme onto <html>", () => {
  expect(useSettings.getState().colorScheme).toBe("dark");
  expect(document.documentElement.dataset.colorScheme).toBe("dark");
});

test("auto check is off for new players (0008)", () => {
  expect(useSettings.getState().isAutoSubmit).toBe(false);
});

test("high scores are on for new players", () => {
  expect(useSettings.getState().isHighScoresEnabled).toBe(true);
});

test("hints are on for new players (0011)", () => {
  expect(useSettings.getState().isHintsEnabled).toBe(true);
});

test("the daily code is on for new players (0012)", () => {
  expect(useSettings.getState().isDailyEnabled).toBe(true);
});

test("swap mode is off for new players (0013)", () => {
  expect(useSettings.getState().isSwapEnabled).toBe(false);
});

test("game review is off for new players (0014)", () => {
  expect(useSettings.getState().isGameReviewEnabled).toBe(false);
});

test("switching to light updates <html>", () => {
  useSettings.getState().setColorScheme("light");

  expect(document.documentElement.dataset.colorScheme).toBe("light");
});

test("moves a saved Metal board to Felt", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { boardTheme: "gunmetal" }, version: 0 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().boardTheme).toBe("felt");
});

test("new players start on Easy", () => {
  expect(useSettings.getState().difficulty).toBe("easy");
});

test("a saved difficulty survives rehydrate", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { difficulty: "hard7" }, version: 3 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().difficulty).toBe("hard7");
});

test("a save from before the level ids were renamed keeps its levels", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({
      state: { difficulty: "classicPlus", classicVariant: "classicPlusPlus" },
      version: 2,
    }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().difficulty).toBe("classic7");
  expect(useSettings.getState().classicVariant).toBe("classic8");
});

test("the picker's Classic segment starts Classic for new players (0018)", () => {
  expect(useSettings.getState().classicVariant).toBe("classic6");
});

test("remembers the Classic variant played last, through a game on Hard", () => {
  useSettings.getState().setDifficulty("classic8");
  useSettings.getState().setDifficulty("hard8");

  expect(useSettings.getState().difficulty).toBe("hard8");
  expect(useSettings.getState().classicVariant).toBe("classic8");
});

test("a save from before the picker remembered a variant keeps its difficulty", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { difficulty: "classicPlus" }, version: 2 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().difficulty).toBe("classic7");
  expect(useSettings.getState().classicVariant).toBe("classic6");
});

test("the picker's Hard segment starts Hard, with six colours, for new players (0018)", () => {
  expect(useSettings.getState().hardVariant).toBe("hard6");
});

test("remembers the Hard variant played last, through a game on Classic", () => {
  useSettings.getState().setDifficulty("hard7");
  useSettings.getState().setDifficulty("classic6");

  expect(useSettings.getState().hardVariant).toBe("hard7");
  expect(useSettings.getState().classicVariant).toBe("classic6");
});

test("a player on Hard before it became a family keeps Hard 8 in the picker", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { difficulty: "hard" }, version: 2 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().difficulty).toBe("hard8");
  expect(useSettings.getState().hardVariant).toBe("hard8");
});

test("pegs show colour only for new players", () => {
  expect(useSettings.getState().pegStyle).toBe("color");
});

test("moves a saved Shapes switch to the colour + shape peg style", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { isPegShapes: true }, version: 1 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().pegStyle).toBe("colorShape");
  expect(useSettings.getState()).not.toHaveProperty("isPegShapes");
});
