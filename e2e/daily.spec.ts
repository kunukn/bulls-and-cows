import { expect, test, type Page } from "@playwright/test";

/* Midday, so the calendar date is the same in whatever zone the run uses. */
const DAY = new Date(2026, 11, 10, 12);
const JUST_AFTER_MIDNIGHT = new Date(2026, 11, 11, 0, 0, 5);

async function openDaily(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Daily code" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/daily");
}

/* "Daily code 18" → 18 */
async function readDailyNumber(page: Page): Promise<number> {
  const heading = page.getByRole("heading", { name: "Daily code" });
  const [, number] = /(\d+)/.exec(await heading.innerText()) ?? [];

  return Number(number);
}

async function winDaily(page: Page) {
  // The game is saved on its first event; the save holds the day's code.
  await page.getByRole("button", { name: /^Add / }).first().click();
  const secret = await page.evaluate<string[]>(
    () =>
      JSON.parse(localStorage.getItem("app:daily-game") ?? "{}").context.secret,
  );
  await page.getByRole("button", { name: "Undo" }).click();

  for (const color of secret) {
    await page.getByRole("button", { name: `Add ${color}` }).click();
  }
  await page.getByRole("button", { name: "Check" }).click();
}

test("the daily code gets one attempt and leaves practice alone", async ({
  page,
}) => {
  await page.clock.setFixedTime(DAY);
  // A practice game under way, to check the daily game doesn't replace it.
  await page.goto("/");
  await page.getByRole("button", { name: /^Add / }).first().click();
  const practiceSlot = page.getByRole("button", { name: /^Slot 1/ }).first();
  const practiceRow = await practiceSlot.getAttribute("aria-label");

  await openDaily(page);
  const hiddenCode = page.getByLabel("Secret code (hidden)");
  await expect(hiddenCode).toBeVisible();

  // No restart and no reveal while playing (0012): one tap would spoil it.
  await expect(page.getByRole("button", { name: "Give up" })).toBeHidden();

  await winDaily(page);
  const outcome = page.getByText(/Cracked in 1 guess/);
  await expect(outcome).toBeVisible();
  await expect(page.getByText(/Next code in/)).toBeVisible();
  // Game review is for practice, even switched on; the share has the counts (0014).
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name: "Game review" }).click();
  await page.keyboard.press("Escape");
  const board = page.getByLabel("Board");
  await expect(board.getByText("1,296", { exact: true })).toBeHidden();
  await expect(board.getByText("Fit your clues")).toHaveCount(0);
  // No second attempt once it's over either, and no high-score prompt.
  await expect(page.getByRole("button", { name: "New game" })).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Your name" })).toBeHidden();

  // The finished board is still there after a reload.
  await page.reload();
  await expect(outcome).toBeVisible();
  await expect(hiddenCode).toBeHidden();

  await page.getByRole("link", { name: "Practice game" }).click();
  await expect(page.getByRole("link", { name: "Daily code" })).toContainText(
    "Solved",
  );
  await expect(hiddenCode).toBeVisible();
  await expect(practiceSlot).toHaveAccessibleName(practiceRow ?? "");
});

test("the daily result's actions are as tall as the palette's", async ({
  page,
}) => {
  await page.clock.setFixedTime(DAY);
  await openDaily(page);
  // The practice page, with its own Undo, stays a moment after the URL changes.
  await readDailyNumber(page);
  const undoBox = await page
    .getByRole("button", { name: "Undo" })
    .boundingBox();
  expect(undoBox?.height).toBeGreaterThan(0);
  await winDaily(page);

  for (const action of [
    page.getByRole("button", { name: "Share" }),
    page.getByRole("link", { name: "Post on X" }),
    page.getByRole("link", { name: "Practice game" }),
  ]) {
    expect((await action.boundingBox())?.height).toBe(undoBox?.height);
  }
});

test("share copies the result without the code", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  // Take the clipboard path: whether a headless browser has a share sheet varies.
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, "share");
  });
  await page.clock.setFixedTime(DAY);
  await openDaily(page);
  const number = await readDailyNumber(page);
  await winDaily(page);

  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();

  /*
   * A win on the first guess: one line, every peg a bull (Classic: 4 of 8),
   * marked very lucky (0012).
   */
  const resultText = (winningRow: string) =>
    [
      // A first day: no streak yet, so all 8 rows (0012).
      `tyrko ${number} 1/8`,
      "",
      winningRow,
      "",
      // The main site, wherever the day was played.
      "https://www.tyrko.app/daily?share",
    ].join("\n");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toBe(resultText("⚫⚫⚫⚫ 🌈"));

  /*
   * The post links fill in the same result, ready for the player to confirm.
   * Threads gets text shapes and no marks, since its post link breaks
   * emoji (0012).
   */
  const textBySite = {
    X: resultText("⚫⚫⚫⚫ 🌈"),
    Threads: resultText("●●●●"),
    Bluesky: resultText("⚫⚫⚫⚫ 🌈"),
  };
  for (const [site, expected] of Object.entries(textBySite)) {
    const link = page.getByRole("link", { name: `Post on ${site}` });
    const href = await link.getAttribute("href");
    expect(new URL(href ?? "").searchParams.get("text")).toBe(expected);
  }
});

test("a new day brings a new code and the streak carries on", async ({
  page,
}) => {
  await page.clock.setFixedTime(DAY);
  await openDaily(page);
  const firstNumber = await readDailyNumber(page);
  await winDaily(page);
  // Label then number, the order a screen reader meets them in.
  const stats = page.getByRole("main");
  await expect(stats).toContainText(/Streak\s*1/);

  /*
   * Midnight passes. Yesterday's board stays, to share, through a reload and
   * a return to the tab, until the player moves on (0012).
   */
  await page.clock.setFixedTime(JUST_AFTER_MIDNIGHT);
  await page.reload();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(page.getByText(/Cracked in 1 guess/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Post on X" })).toBeVisible();
  expect(await readDailyNumber(page)).toBe(firstNumber);
  await page.getByRole("button", { name: "Play today's code" }).click();

  await expect(page.getByLabel("Secret code (hidden)")).toBeVisible();
  expect(await readDailyNumber(page)).toBe(firstNumber + 1);

  await winDaily(page);
  await expect(stats).toContainText(/Streak\s*2/);
  await expect(stats).toContainText(/Played\s*2/);
});

test("a board left open for days shares the streak of its own day", async ({
  page,
}) => {
  await page.clock.setFixedTime(DAY);
  await openDaily(page);
  await winDaily(page);
  await page.clock.setFixedTime(JUST_AFTER_MIDNIGHT);
  await page.getByRole("button", { name: "Play today's code" }).click();
  const sharedNumber = await readDailyNumber(page);
  await winDaily(page);

  /*
   * Two midnights later, with the page still open: today and yesterday are
   * unplayed, so the streak now is 0, but it was 2 on the shared day.
   */
  const twoDaysLater = new Date(JUST_AFTER_MIDNIGHT);
  twoDaysLater.setDate(twoDaysLater.getDate() + 2);
  await page.clock.setFixedTime(twoDaysLater);
  const stats = page.getByRole("main");
  await expect(stats).toContainText(/Streak\s*0/);

  const href = await page
    .getByRole("link", { name: "Post on X" })
    .getAttribute("href");
  const firstLine = new URL(href ?? "").searchParams
    .get("text")
    ?.split("\n")[0];
  expect(firstLine).toBe(`tyrko ${sharedNumber} 1/7 · 🔥2`);
});

test("10 wins in a row take a row away until the streak ends", async ({
  page,
}) => {
  // Ten days won in a row, played as a player would.
  for (let day = 0; day < 10; day++) {
    await page.clock.setFixedTime(
      new Date(DAY.getFullYear(), DAY.getMonth(), DAY.getDate() + day, 12),
    );
    await page.goto("/daily");
    // Yesterday's board stays, to share, until the player moves on (0012).
    if (day > 0) {
      await page.getByRole("button", { name: "Play today's code" }).click();
    }
    await winDaily(page);
    await expect(page.getByText(/Cracked in 1 guess/)).toBeVisible();
  }
  // Day 11's 6 rows are a surprise: the 10th win doesn't announce them.
  await expect(page.getByText(/6 rows/)).toBeHidden();

  // Day 11: six rows to play, two capped and left out for screen readers.
  await page.clock.setFixedTime(
    new Date(DAY.getFullYear(), DAY.getMonth(), DAY.getDate() + 10, 12),
  );
  await page.goto("/daily");
  await page.getByRole("button", { name: "Play today's code" }).click();
  await expect(page.getByText("10 wins in a row: 6 rows today.")).toBeVisible();
  const board = page.getByRole("region", { name: "Board" });
  await expect(board.getByRole("listitem")).toHaveCount(6);

  // Six wrong rows lose the day, and the next code has all its rows again.
  await page.getByRole("button", { name: /^Add / }).first().click();
  const secret = await page.evaluate<string[]>(
    () =>
      JSON.parse(localStorage.getItem("app:daily-game") ?? "{}").context.secret,
  );
  await page.getByRole("button", { name: "Undo" }).click();
  const wrong = ["red", "orange", "yellow", "green", "cyan", "purple"].find(
    (color) => !secret.includes(color),
  );
  for (let row = 0; row < 6; row++) {
    for (let slot = 0; slot < 4; slot++) {
      await page.getByRole("button", { name: `Add ${wrong}` }).click();
    }
    await page.getByRole("button", { name: "Check" }).click();
  }

  await expect(page.getByText(/Out of guesses/)).toBeVisible();
  // The line stays through the game and after it, so the board never moves.
  await expect(page.getByText("10 wins in a row: 6 rows today.")).toBeVisible();
  await expect(
    page.getByText("The next code is back to 8 rows."),
  ).toBeVisible();
});

test("a first win takes a row away, and the day says why", async ({ page }) => {
  await page.clock.setFixedTime(DAY);
  await openDaily(page);
  const board = page.getByRole("region", { name: "Board" });
  // 8 rows are the usual day, so nothing is said of them (0012).
  await expect(board.getByRole("listitem")).toHaveCount(8);
  await expect(page.getByText(/rows today/)).toBeHidden();
  const firstDay = await board.boundingBox();
  await winDaily(page);

  await page.clock.setFixedTime(JUST_AFTER_MIDNIGHT);
  await page.getByRole("button", { name: "Play today's code" }).click();
  // The 8th row is capped, not gone: the board keeps its height.
  await expect(board.getByRole("listitem")).toHaveCount(7);
  expect((await board.boundingBox())?.height).toBe(firstDay?.height);
  await expect(
    page.getByText("A streak takes a row away: 7 rows today."),
  ).toBeVisible();
});

test("the Daily code switch hides the way in but keeps the page", async ({
  page,
}) => {
  await page.goto("/");
  const dailyLink = page.getByRole("link", { name: "Daily code" });
  await expect(dailyLink).toBeVisible();

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name: "Daily code" }).click();
  await page.keyboard.press("Escape");

  await expect(dailyLink).toBeHidden();
  await page.getByRole("button", { name: "How it works" }).click();
  await expect(page.getByRole("heading", { name: "Daily code" })).toBeHidden();
  await page.keyboard.press("Escape");

  // With no daily code played, High scores has no daily list to offer either.
  await page.getByRole("link", { name: "High scores" }).click();
  await expect(
    page.getByRole("heading", { name: "High scores" }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "Daily code" })).toHaveCount(0);

  // A shared link still opens the day's code.
  await page.goto("/daily");
  await expect(page.getByRole("heading", { name: /Daily code/ })).toBeVisible();
});

test("a finished daily code is listed under High scores", async ({ page }) => {
  await page.clock.setFixedTime(DAY);
  await openDaily(page);
  const number = await readDailyNumber(page);

  // Before the day is finished the list is empty and points at today's code.
  await page.getByRole("link", { name: "High scores" }).click();
  const views = page.getByRole("group", { name: "Choose a list" });
  // The radio input is visually hidden; click its label like a player would.
  await views.getByText("Daily code", { exact: true }).click();
  await expect(page.getByText(/No daily codes yet/)).toBeVisible();
  await page.getByRole("link", { name: "Play today's code" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/daily");

  await winDaily(page);
  await expect(page.getByText(/Cracked in 1 guess/)).toBeVisible();
  await page.getByRole("link", { name: "High scores" }).click();
  await views.getByText("Daily code", { exact: true }).click();

  // DAY's date, with the day's number and the single guess it took.
  const row = page.getByRole("row", { name: /Dec 10, 2026/ });
  await expect(row.getByRole("cell").first()).toHaveText(String(number));
  await expect(row.getByRole("cell").nth(2)).toHaveText("1");
  await expect(row).toHaveAttribute("aria-current", "date");
  // The stats the list adds up to, there before and after the day's game.
  await expect(page.getByRole("main")).toContainText(/Played\s*1/);
  await expect(
    page.getByRole("link", { name: "Play today's code" }),
  ).toBeHidden();
  /*
   * One attempt a day: the list offers no way to wipe it and start over.
   * With practice scores the daily list still hides it (game.spec.ts).
   */
  await expect(page.getByRole("button", { name: /Clear/ })).toBeHidden();

  // The choice is in the address, so a reload keeps the daily list.
  await page.reload();
  await expect(row).toBeVisible();

  await views.getByText("High scores", { exact: true }).click();
  await expect(row).toBeHidden();
  // No practice game yet, so nothing to clear; the daily code still exports.
  await expect(page.getByRole("button", { name: /Clear/ })).toBeHidden();
  await expect(page.getByRole("button", { name: "Export" })).toBeVisible();
});

test("a reader can look up the shared marks before playing", async ({
  page,
}) => {
  await page.clock.setFixedTime(DAY);
  await openDaily(page);

  await page.getByRole("button", { name: "How it works" }).click();
  const help = page.getByRole("dialog");
  await expect(
    help.getByRole("heading", { name: "Shared results" }),
  ).toBeVisible();
  // Every mark, as a reader may have seen any of them.
  for (const meaning of ["A lucky break", "Bad luck", "Days won in a row"]) {
    await expect(help.getByText(meaning, { exact: true })).toBeVisible();
  }
});

test("after a win, the player can preview the post and its marks", async ({
  page,
}) => {
  await page.clock.setFixedTime(DAY);
  await openDaily(page);
  const number = await readDailyNumber(page);
  await winDaily(page);

  await page.getByRole("button", { name: "What the marks mean" }).click();
  const help = page.getByRole("dialog");
  // A first-guess win: one row, marked very lucky (0012).
  await expect(help.getByText(`tyrko ${number} 1/8`)).toBeVisible();
  // The score's example has the post's own rows.
  await expect(help.getByText("4/8", { exact: true })).toBeVisible();
  await expect(
    help.getByText("A very lucky break", { exact: true }),
  ).toBeVisible();
  // Only the marks this post shows.
  await expect(help.getByText("Bad luck", { exact: true })).toHaveCount(0);
});
