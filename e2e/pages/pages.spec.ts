import { expect, test } from "@playwright/test";

/*
 * GitHub Pages serves the site from a subfolder and answers only addresses
 * that have a file, so a page must open and reload on a hash address, and
 * nothing may load from outside the subfolder.
 */
test("high scores open from the game and survive a reload", async ({
  page,
  baseURL,
}) => {
  const outsideRequests: string[] = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL!)) {
      outsideRequests.push(request.url());
    }
  });
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  // The preview server answers a missing file with index.html, so check the type.
  const sound = page.waitForResponse(/\/sounds\/win\.mp3$/);
  await page.goto("./");
  expect((await sound).headers()["content-type"]).toContain("audio/");

  await page.getByRole("link", { name: "High scores" }).click();
  const heading = page.getByRole("heading", { name: "High scores" });
  await expect(page).toHaveURL(`${baseURL}#/highscores`);
  await expect(heading).toBeVisible();

  await page.reload();
  await expect(heading).toBeVisible();

  expect(outsideRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});

/* The mirror must not compete with tyrko.app in search results. */
test("search engines are told not to index the mirror", async ({ request }) => {
  const html = await (await request.get("./")).text();

  expect(html).toMatch(/<meta name="robots" content="noindex"\s*\/?>/);
});
