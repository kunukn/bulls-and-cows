import {
  getPegMark,
  isNeutralPegStyle,
  PEG_MARKS,
  PEG_STYLES,
  toPegStyle,
  useSettings,
} from "./settings";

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

test("a saved board theme the game doesn't have falls back to the default", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { boardTheme: "gunmetal" }, version: 2 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().boardTheme).toBe("neon");
});

test("a save of another version starts fresh, without an error", async () => {
  const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const { version = 0 } = useSettings.persist.getOptions();
  // Versions went down in the last refactor: old saves carry a higher one.
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { difficulty: "hard7" }, version: version + 1 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().difficulty).toBe("easy");
  expect(errorSpy).not.toHaveBeenCalled();
  expect(JSON.parse(localStorage.getItem("app:settings") ?? "{}")).toEqual(
    expect.objectContaining({ version }),
  );
  errorSpy.mockRestore();
});

test("new players start on Easy", () => {
  expect(useSettings.getState().difficulty).toBe("easy");
});

test("a saved difficulty survives rehydrate", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { difficulty: "hard7" }, version: 2 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().difficulty).toBe("hard7");
});

test("remembers Easy Mini when it was played last, through a game on Classic", () => {
  useSettings.getState().setDifficulty("easyMini");
  useSettings.getState().setDifficulty("classic7");

  expect(useSettings.getState().difficulty).toBe("classic7");
  expect(useSettings.getState().easyVariant).toBe("easyMini");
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

test("the picker's Hard segment starts Hard, with six colours, for new players (0018)", () => {
  expect(useSettings.getState().hardVariant).toBe("hard6");
});

test("remembers the Hard variant played last, through a game on Classic", () => {
  useSettings.getState().setDifficulty("hard7");
  useSettings.getState().setDifficulty("classic6");

  expect(useSettings.getState().hardVariant).toBe("hard7");
  expect(useSettings.getState().classicVariant).toBe("classic6");
});

test("a saved level the game doesn't have falls back to the defaults", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({
      state: {
        difficulty: "classicPlus",
        easyVariant: "easySmall",
        classicVariant: "classic",
        hardVariant: "hard",
      },
      version: 2,
    }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().difficulty).toBe("easy");
  expect(useSettings.getState().easyVariant).toBe("easy");
  expect(useSettings.getState().classicVariant).toBe("classic6");
  expect(useSettings.getState().hardVariant).toBe("hard6");
});

test("a saved peg style the game doesn't have falls back to the default", async () => {
  localStorage.setItem(
    "app:settings",
    JSON.stringify({ state: { pegStyle: "weather" }, version: 2 }),
  );

  await useSettings.persist.rehydrate();

  expect(useSettings.getState().pegStyle).toBe("colorPets");
});

test("new players get coloured pets", () => {
  expect(useSettings.getState().pegStyle).toBe("colorPets");
});

// Two styles sharing a mark and a colour would leave one out of the picker.
test.each(PEG_STYLES)(
  "the picker's mark and colour lead back to the peg style %s",
  (pegStyle) => {
    expect(toPegStyle(getPegMark(pegStyle), !isNeutralPegStyle(pegStyle))).toBe(
      pegStyle,
    );
  },
);

test("every mark can be had with and without colour", () => {
  for (const mark of PEG_MARKS) {
    for (const isColored of [true, false]) {
      const style = toPegStyle(mark, isColored);

      expect(getPegMark(style)).toBe(mark);
      expect(isNeutralPegStyle(style)).toBe(!isColored);
    }
  }
});
