import { expect, test, type Locator, type Page } from "@playwright/test";

/*
 * Relative luminance (0 dark … 1 light) of an element's background colour.
 * Painted to a 1px canvas so any CSS colour format reads as RGB, and the
 * tests survive palette tweaks instead of pinning an exact oklch() value.
 */
function getBackgroundLightness(locator: Locator): Promise<number> {
  return locator.evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No 2D canvas context");

    context.fillStyle = getComputedStyle(element).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;

    return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  });
}

/* Starts a practice game and wins it in one guess, with the secret it saved. */
async function winNewGame(page: Page) {
  // The game is saved on its first event; a new game writes one with its secret.
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "New game" }).click();
  const secret = await page.evaluate<string[]>(
    () => JSON.parse(localStorage.getItem("app:game") ?? "{}").context.secret,
  );

  for (const color of secret) {
    await page.getByRole("button", { name: `Add ${color}` }).click();
  }
  await page.getByRole("button", { name: "Check" }).click();
}

test("starts a game and scores the first guess", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByLabel("Secret code (hidden)")).toBeVisible();

  const checkButton = page.getByRole("button", { name: "Check" });
  await expect(checkButton).toBeDisabled();

  // Auto check is off by default (0008): a full row waits for Check.
  for (const color of ["red", "cyan", "green", "yellow"]) {
    await page.getByRole("button", { name: `Add ${color}` }).click();
  }
  // Screen-reader summary of the scored row, e.g. "1 bull, 2 cows".
  const rowSummary = page
    .getByLabel("Board")
    .getByText(/bulls?, \d+ cows?|No matches/);
  await expect(checkButton).toBeEnabled();
  await expect(rowSummary).toHaveCount(0);

  await checkButton.click();
  await expect(rowSummary).toBeAttached();
});

test("Auto check checks a row that is already full, and hides Check", async ({
  page,
}) => {
  await page.goto("/");

  const checkButton = page.getByRole("button", { name: "Check" });
  const autoCheckSwitch = page.getByRole("switch", { name: "Auto check" });
  const rowSummaries = page
    .getByLabel("Board")
    .getByText(/bulls?, \d+ cows?|No matches/);

  async function fillRow() {
    for (const color of ["red", "cyan", "green", "yellow"]) {
      await page.getByRole("button", { name: `Add ${color}` }).click();
    }
  }

  async function switchAutoCheck() {
    await page.getByRole("button", { name: "Settings" }).click();
    await autoCheckSwitch.click();
    await page.keyboard.press("Escape");
  }

  // A row filled first: switching Auto check on checks it (0008).
  await fillRow();
  await expect(checkButton).toBeEnabled();
  await switchAutoCheck();
  await expect(rowSummaries).toHaveCount(1);
  await expect(checkButton).toBeHidden();

  // From here the last peg checks the row.
  await fillRow();
  await expect(rowSummaries).toHaveCount(2);

  // Switched on away from the game: the full row is checked on the way back.
  await switchAutoCheck();
  await fillRow();
  await page.getByRole("link", { name: "High scores" }).click();
  await switchAutoCheck();
  await expect(autoCheckSwitch).toBeHidden();
  await page.goto("/");
  await expect(rowSummaries).toHaveCount(3);
  await expect(checkButton).toBeHidden();
});

test("game menu restarts without revealing the code", async ({ page }) => {
  await page.goto("/");

  const firstSlot = page.getByRole("button", { name: /^Slot 1/ }).first();
  await page.getByRole("button", { name: "Add red" }).click();
  await expect(firstSlot).toHaveAccessibleName(/^Slot 1: red/);

  // Opening the menu is the confirm step; New game acts at once.
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "New game" }).click();

  await expect(firstSlot).toHaveAccessibleName("Slot 1, empty");
  await expect(page.getByLabel("Secret code (hidden)")).toBeVisible();
});

test("Game review marks a finished practice game, and counts codes where there's room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/");
  // The game is saved on its first event; a new game writes one with its secret.
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "New game" }).click();
  const secret = await page.evaluate<string[]>(
    () => JSON.parse(localStorage.getItem("app:game") ?? "{}").context.secret,
  );
  // Easy never repeats, so the code rotated by one can't win.
  const rotated = [...secret.slice(1), secret[0]];
  for (let row = 0; row < 2; row++) {
    for (const color of rotated) {
      await page.getByRole("button", { name: `Add ${color}` }).click();
    }
    await page.getByRole("button", { name: "Check" }).click();
  }

  const board = page.getByLabel("Board");
  // Easy allows 6 × 5 × 4 × 3 codes: the count beside the secret row.
  const startNote = board.getByText("360", { exact: true });
  // The second guess repeats the first, so it ruled nothing out (0014).
  const wastedNote = board.getByText(/^= \d+$/);
  const secondRow = board.getByRole("listitem").nth(1);
  const summary = page.getByRole("list", { name: "Game review" });
  await expect(startNote).toBeHidden();

  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "Reveal code" }).click();
  // Off for new players: the switch at the bottom of Settings turns it on.
  await expect(page.getByLabel("Secret code (hidden)")).toBeHidden();
  await expect(summary).toBeHidden();
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name: "Game review" }).click();
  await page.keyboard.press("Escape");
  await expect(startNote).toBeVisible();
  await expect(wastedNote).toBeVisible();
  await expect(secondRow).toContainText("Nothing new");
  await expect(summary).toContainText(/Fit your clues\s*1/);
  await expect(summary).toContainText(/Nothing new\s*1/);

  // Narrower, the margin can't fit "32,768": the marks and summary stay.
  await page.setViewportSize({ width: 599, height: 900 });
  await expect(startNote).toBeHidden();
  await expect(secondRow).toContainText("Nothing new");
  await expect(summary).toBeVisible();
});

test("high scores offer Play mid-game and a new game once it is over", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "High scores" }).click();
  const main = page.getByRole("main");
  const newGame = main.getByRole("button", { name: "New game" });
  // Mid-game, New game would throw the game in progress away; Play resumes it.
  await expect(newGame).toBeHidden();

  await main.getByRole("link", { name: "Play" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/");
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "Reveal code" }).click();
  await expect(page.getByLabel("Secret code (hidden)")).toBeHidden();

  await page.getByRole("link", { name: "High scores" }).click();
  await newGame.click();

  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.hash);
  await expect(page.getByLabel("Secret code (hidden)")).toBeVisible();
});

test("High scores counts every finished practice game, once (0016)", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "High scores" }).click();
  const main = page.getByRole("main");
  // All zeros say nothing, so a new player sees no stats.
  await expect(main).not.toContainText(/Played/);
  // Nor anything to clear or export; Import is how a new device starts.
  const clearAll = page.getByRole("button", { name: "Clear all scores" });
  const exportStats = page.getByRole("button", { name: "Export" });
  await expect(clearAll).toBeHidden();
  await expect(exportStats).toBeHidden();
  await expect(page.getByRole("button", { name: "Import" })).toBeVisible();

  await main.getByRole("link", { name: "Play" }).click();
  // A win counts without a saved name, and a give-up counts as a loss.
  await winNewGame(page);
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "Reveal code" }).click();
  await page.getByRole("link", { name: "High scores" }).click();

  await expect(main).toContainText(/Played\s*2/);
  await expect(main).toContainText(/Win rate\s*50%/);
  await expect(main).toContainText(/Best streak\s*1/);

  // The lost game is still on the board after a reload, and isn't recounted.
  await page.reload();
  await expect(main).toContainText(/Played\s*2/);
  await expect(exportStats).toBeVisible();

  // Clearing belongs to the practice lists, not the daily one (0012).
  const views = page.getByRole("group", { name: "Choose a list" });
  await views.getByText("Daily code", { exact: true }).click();
  await expect(clearAll).toBeHidden();
  await views.getByText("High scores", { exact: true }).click();

  page.once("dialog", (dialog) => dialog.accept());
  await clearAll.click();
  await expect(main).not.toContainText(/Played/);
  await expect(clearAll).toBeHidden();
  await expect(exportStats).toBeHidden();
});

test("the High scores switch turns the name prompt off and on", async ({
  page,
}) => {
  await page.goto("/");
  await winNewGame(page);

  const nameField = page.getByRole("textbox", { name: "Your name" });
  const highScoresSwitch = page.getByRole("switch", { name: "High scores" });
  await expect(nameField).toBeVisible();

  await page.getByRole("button", { name: "Settings" }).click();
  await highScoresSwitch.click();
  await page.keyboard.press("Escape");

  await expect(nameField).toBeHidden();
  await expect(page.getByRole("button", { name: "New game" })).toBeVisible();

  // The same win can still be saved once the switch is back on.
  await page.getByRole("button", { name: "Settings" }).click();
  await highScoresSwitch.click();
  await page.keyboard.press("Escape");

  await expect(nameField).toBeVisible();
});

test("a typed name turns New game into Play without saving, without a jump", async ({
  page,
}) => {
  await page.goto("/");
  const undoButton = page.getByRole("button", { name: "Undo" });
  await expect(undoButton).toBeVisible();
  const undoBox = await undoButton.boundingBox();
  await winNewGame(page);

  const nameField = page.getByRole("textbox", { name: "Your name" });
  const newGame = page.getByRole("button", { name: "New game" });
  const playWithoutSaving = page.getByRole("button", {
    name: "Play without saving",
  });
  // An empty field promises nothing, so the usual button stays.
  await expect(nameField).toHaveValue("");
  await expect(newGame).toBeVisible();
  const emptyBox = await newGame.boundingBox();
  const saveBox = await page
    .getByRole("button", { name: "Save score" })
    .boundingBox();
  expect(emptyBox?.height).toBe(saveBox?.height);
  // The dock's actions keep one height from the palette to the result panel.
  expect(undoBox?.height).toBeGreaterThan(0);
  expect(saveBox?.height).toBe(undoBox?.height);
  expect((await nameField.boundingBox())?.height).toBe(saveBox?.height);

  // A name beside a plain New game reads as "save and carry on".
  await nameField.fill("Ada");
  await expect(newGame).toBeHidden();
  const namedBox = await playWithoutSaving.boundingBox();
  expect(namedBox?.height).toBe(emptyBox?.height);
  expect(namedBox?.y).toBe(emptyBox?.y);

  await playWithoutSaving.click();

  await expect(page.getByLabel("Secret code (hidden)")).toBeVisible();
  await page.getByRole("link", { name: "High scores" }).click();
  await expect(page.getByText("No scores yet")).toBeVisible();
});

test("New game with the suggested name emptied stops suggesting it (0010)", async ({
  page,
}) => {
  await page.goto("/");
  await winNewGame(page);
  const nameField = page.getByRole("textbox", { name: "Your name" });
  await nameField.fill("Ada");
  await page.getByRole("button", { name: "Save score" }).click();
  await expect(page.getByRole("cell", { name: "Ada" })).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await winNewGame(page);
  await expect(nameField).toHaveValue("Ada");

  // Skipping one score keeps the name for the next.
  await page.getByRole("button", { name: "Play without saving" }).click();
  await winNewGame(page);
  await expect(nameField).toHaveValue("Ada");

  await nameField.fill("");
  await page.getByRole("button", { name: "New game" }).click();
  await winNewGame(page);
  await expect(nameField).toHaveValue("");
});

test("saving a score leaves for High scores without flashing the saved panel", async ({
  page,
}) => {
  await page.goto("/");
  await winNewGame(page);
  await page.getByRole("textbox", { name: "Your name" }).fill("Ada");
  /*
   * The score is recorded a frame before the route changes. Watch every DOM
   * update in between: the panel's saved look must never be among them.
   */
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.body.textContent?.includes("Score saved")) {
        document.body.dataset.sawSavedPanel = "true";
      }
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });

  await page.getByRole("button", { name: "Save score" }).click();

  await expect(page.getByRole("cell", { name: "Ada" })).toBeVisible();
  expect(
    await page.evaluate(() => document.body.dataset.sawSavedPanel),
  ).toBeUndefined();
});

test("the Swap badge marks a swap-mode game from the next game on", async ({
  page,
}) => {
  await page.goto("/");
  const badge = page.getByText("Swap", { exact: true });
  // The game is saved on its first event; a new game writes one with its secret.
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "New game" }).click();
  const secret = await page.evaluate<string[]>(
    () => JSON.parse(localStorage.getItem("app:game") ?? "{}").context.secret,
  );

  // Easy never repeats, so the code rotated by one is a guess that can't win.
  for (const color of [...secret.slice(1), secret[0]]) {
    await page.getByRole("button", { name: `Add ${color}` }).click();
  }
  await page.getByRole("button", { name: "Check" }).click();
  await expect(
    page.getByLabel("Board").getByText(/bulls?, \d+ cows?|No matches/),
  ).toBeAttached();

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name: "Sneaky computer" }).click();
  await page.keyboard.press("Escape");
  // A guess is checked, so the switch waits for the next game (0013).
  await expect(badge).toBeHidden();

  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "New game" }).click();

  await expect(badge).toBeVisible();
});

test("explains the rules from the How it works button", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "How it works" }).click();

  const help = page.getByRole("dialog");
  await expect(help.getByText("How to play")).toBeVisible();
  await expect(help.getByText("Difficulties")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(help).toBeHidden();
});

/* Lines only the hint bull says after a guess: a deduction, or "not enough clues". */
const HINT_LINE =
  /in the code|^The code has|^Slot \d|^Look for|appears (twice|more than once)|your clues?|^Your row|^Only one code|not enough clues/;

test("the header bull chats and the shield bull helps with the game", async ({
  page,
}) => {
  await page.goto("/");
  const headerBull = page.getByRole("button", { name: "Ask Tyr" });
  const bubble = page.getByRole("dialog", { name: "Tyr says" });

  await headerBull.click();
  await expect(bubble).toBeVisible();
  const firstLine = await bubble.innerText();

  // A second click keeps the bubble open with a different line.
  await headerBull.click();
  await expect(bubble).toBeVisible();
  await expect(bubble).not.toHaveText(firstLine);

  await page.keyboard.press("Escape");
  await expect(bubble).toBeHidden();

  // Colours every difficulty shares.
  for (const color of ["red", "cyan", "green", "yellow"]) {
    await page.getByRole("button", { name: `Add ${color}` }).click();
  }
  await page.getByRole("button", { name: "Check" }).click();
  await expect(
    page.getByLabel("Board").getByText(/bulls?, \d+ cows?|No matches/),
  ).toBeAttached();

  // Mid-game the header bull still only chats: hints are the shield bull's job.
  for (let click = 0; click < 5; click++) {
    await headerBull.click();
    await expect(bubble).not.toHaveText(HINT_LINE);
  }
  await page.keyboard.press("Escape");
  await expect(bubble).toBeHidden();

  await page.getByRole("button", { name: /^(New )?hint$/i }).click();
  await expect(bubble).toHaveText(HINT_LINE);
});

test("the shield bull lights up for a new hint and can be switched off", async ({
  page,
}) => {
  await page.goto("/");
  // The game is saved on its first event; a new game writes one with its secret.
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "New game" }).click();
  const secret = await page.evaluate<string[]>(
    () => JSON.parse(localStorage.getItem("app:game") ?? "{}").context.secret,
  );
  await expect(page.getByRole("button", { name: "Hint" })).toBeVisible();

  // Easy never repeats, so the code rotated by one is all cows: colours proven.
  for (const color of [...secret.slice(1), secret[0]]) {
    await page.getByRole("button", { name: `Add ${color}` }).click();
  }
  await page.getByRole("button", { name: "Check" }).click();
  const newHint = page.getByRole("button", { name: "New hint" });
  await expect(newHint).toBeVisible();

  // Asking Tyr marks it seen.
  await newHint.click();
  await expect(page.getByRole("dialog", { name: "Tyr says" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Hint" })).toBeVisible();

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name: "Game hints" }).click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: /^(New )?hint$/i }),
  ).toBeHidden();
});

test("light mode lightens the app but not the board", async ({ page }) => {
  await page.goto("/");
  const body = page.locator("body");
  const board = page.getByLabel("Board");
  expect(await getBackgroundLightness(body)).toBeLessThan(0.5);
  const boardBackground = await board.evaluate(
    (element) => getComputedStyle(element).backgroundImage,
  );

  await page.getByRole("button", { name: "Settings" }).click();
  // The radio input is visually hidden; click its label like a player would.
  await page
    .getByRole("group", { name: "Appearance" })
    .getByText("Light", { exact: true })
    .click();
  await page.keyboard.press("Escape");

  await expect(page.locator("html")).toHaveAttribute(
    "data-color-scheme",
    "light",
  );
  await expect.poll(() => getBackgroundLightness(body)).toBeGreaterThan(0.5);
  expect(
    await board.evaluate(
      (element) => getComputedStyle(element).backgroundImage,
    ),
  ).toBe(boardBackground);
});

test("pet pegs keep their colour until it is turned off, and the choice is kept", async ({
  page,
}) => {
  await page.goto("/");
  const red = page.getByRole("button", { name: "Add red" });
  const yellow = page.getByRole("button", { name: "Add yellow" });
  const pegs = page.getByRole("group", { name: "Pegs" });
  const colorSwitch = pegs.getByRole("switch", { name: "Colour" });

  await page.getByRole("button", { name: "Settings" }).click();
  // The radio input is visually hidden; click its label like a player would.
  await pegs.getByText("Pets", { exact: true }).click();
  // The drawer hides the page from role queries, so close it to measure.
  await page.keyboard.press("Escape");
  expect(await getBackgroundLightness(red)).not.toBe(
    await getBackgroundLightness(yellow),
  );

  await page.getByRole("button", { name: "Settings" }).click();
  await colorSwitch.click();
  await page.keyboard.press("Escape");
  await page.reload();

  await expect(red).toBeVisible();
  expect(await getBackgroundLightness(red)).toBe(
    await getBackgroundLightness(yellow),
  );
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("radio", { name: "Pets" })).toBeChecked();
  await expect(colorSwitch).not.toBeChecked();
});

test("plain pegs turn into different greys without colour, and the choice is kept", async ({
  page,
}) => {
  await page.goto("/");
  const red = page.getByRole("button", { name: "Add red" });
  const orange = page.getByRole("button", { name: "Add orange" });
  const pegs = page.getByRole("group", { name: "Pegs" });
  const colorSwitch = pegs.getByRole("switch", { name: "Colour" });

  await page.getByRole("button", { name: "Settings" }).click();
  // The radio input is visually hidden; click its label like a player would.
  await pegs.getByText("Plain", { exact: true }).click();
  await colorSwitch.click();
  await page.reload();

  // Zero chroma: no hue is left to tell the pegs apart (0004).
  await expect(red).toHaveCSS("background-color", /^oklch\(\S+ 0 0\)$/);
  await expect(orange).toHaveCSS("background-color", /^oklch\(\S+ 0 0\)$/);
  expect(await getBackgroundLightness(red)).toBeLessThan(
    await getBackgroundLightness(orange),
  );
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("radio", { name: "Plain" })).toBeChecked();
  await expect(colorSwitch).not.toBeChecked();
});

test("printing is light even in dark mode", async ({ page }) => {
  await page.goto("/");
  await page.emulateMedia({ media: "print" });

  await expect(page.locator("html")).toHaveAttribute(
    "data-color-scheme",
    "dark",
  );
  await expect
    .poll(() => getBackgroundLightness(page.locator("body")))
    .toBeGreaterThan(0.5);
});

test("the level picker's menu goes straight to Classic 8, asking once before it drops a game", async ({
  page,
}) => {
  await page.goto("/");
  const variantButton = page.getByRole("button", { name: "Classic variant" });
  const classic8 = page.getByRole("menuitemradio", { name: /^Classic 8/ });
  const confirm = page.getByRole("alertdialog");
  const rowSummary = page
    .getByLabel("Board")
    .getByText(/bulls?, \d+ cows?|No matches/);
  // Blue is the colour Classic 8 adds; Easy doesn't have it.
  const blue = page.getByRole("button", { name: "Add blue" });

  for (const color of ["red", "cyan", "green", "yellow"]) {
    await page.getByRole("button", { name: `Add ${color}` }).click();
  }
  await page.getByRole("button", { name: "Check" }).click();
  await expect(rowSummary).toBeAttached();

  await variantButton.click();
  await classic8.click();
  await expect(confirm).toHaveCount(1);
  await confirm.getByRole("button", { name: "Cancel" }).click();

  await expect(confirm).toHaveCount(0);
  await expect(rowSummary).toBeAttached();
  await expect(page.getByRole("radio", { name: /^Easy/ })).toBeChecked();
  await expect(blue).toHaveCount(0);

  await variantButton.click();
  await classic8.click();
  await confirm.getByRole("button", { name: "Abandon" }).click();

  await expect(page.getByRole("radio", { name: /^Classic 8/ })).toBeChecked();
  await expect(blue).toBeVisible();
  await expect(rowSummary).toHaveCount(0);
});

/*
 * Japanese has the widest names, Russian the next widest, and every family
 * showing its longest variant is the widest row. Which Easy name is longest
 * depends on the language (0018).
 */
for (const [language, easyVariant] of [
  ["ja", "easy4"],
  ["ja", "easyMini"],
  ["ru", "easy4"],
  ["ru", "easyMini"],
] as const) {
  test(`the level picker keeps every name whole on a 360px phone (${language}, ${easyVariant})`, async ({
    page,
  }) => {
    await page.addInitScript(
      ([savedLanguage, savedVariant]) => {
        localStorage.setItem("app:language", JSON.stringify(savedLanguage));
        localStorage.setItem(
          "app:settings",
          JSON.stringify({
            state: {
              difficulty: "hard8",
              easyVariant: savedVariant,
              classicVariant: "classic8",
              hardVariant: "hard8",
            },
            version: 2,
          }),
        );
      },
      [language, easyVariant] as const,
    );
    await page.setViewportSize({ width: 600, height: 900 });
    await page.goto("/");
    const picker = page
      .getByRole("group")
      .filter({ has: page.getByRole("radio") });
    const roomyHeight = (await picker.boundingBox())?.height;

    await page.setViewportSize({ width: 360, height: 900 });

    // No name folds onto a second line, and nothing is pushed off the side.
    expect((await picker.boundingBox())?.height).toBe(roomyHeight);
    expect(
      await picker.evaluate(
        (element) =>
          element.scrollWidth <= element.clientWidth &&
          document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}

test("Streak challenge caps a row after 3 wins in a row, and a loss gives it back (0019)", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name: "Streak challenge" }).click();
  await page.keyboard.press("Escape");

  const board = page.getByRole("region", { name: "Board" });
  const streak = page.getByTitle("Streak");
  // A new player starts on Easy, with every row.
  await expect(board.getByRole("listitem")).toHaveCount(10);
  await expect(streak).toBeHidden();

  for (let win = 1; win <= 3; win++) {
    if (win > 1) await page.getByRole("button", { name: "New game" }).click();
    await winNewGame(page);
    await expect(streak).toContainText(String(win));
  }

  // Nine rows to play; the capped one is left out for screen readers.
  await page.getByRole("button", { name: "New game" }).click();
  await expect(board.getByRole("listitem")).toHaveCount(9);

  // A reload keeps the board's rows.
  await page.reload();
  await expect(board.getByRole("listitem")).toHaveCount(9);

  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("menuitem", { name: "Reveal code" }).click();
  await expect(streak).toBeHidden();
  await page.getByRole("button", { name: "New game" }).click();
  await expect(board.getByRole("listitem")).toHaveCount(10);
});
