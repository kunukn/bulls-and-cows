/*
 * Renders the itch.io cover image (630×500, the size itch recommends) into
 * .temp/itch-cover.png for the hand upload in Edit game → Cover image.
 *
 *   pnpm itch:cover
 *
 * Browse grids show the cover at 315×250, where small text is unreadable, so
 * it carries only the logo, the name and a close-up of the real board: the
 * hidden code and big coloured pegs with their clues. The pitch belongs in
 * itch's "Short description or tagline" field, which the grid prints below.
 */
import { chromium, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
import { TILE_COLOR } from "../src/components/icons/bullMark.ts";
import { bullSvg, CARD_BACKGROUND, playStory } from "./preview-scene.ts";

const OUTPUT = ".temp/itch-cover.png";
const COVER = { width: 630, height: 500 };

/* Where the board sits; it runs off the bottom edge. */
const BOARD_FRAME = { x: 32, y: 124, width: COVER.width - 64 };
const BOARD_HEIGHT = COVER.height - BOARD_FRAME.y;

/* Desktop size (the `desk` variant needs ≥640×800) for the larger pegs. */
const APP_VIEWPORT = { width: 1280, height: 1000 };

async function captureBoard(page: Page): Promise<Buffer> {
  await playStory(page);

  const board = page.getByRole("region", { name: "Board" });
  const box = await board.boundingBox();
  if (!box) throw new Error("Board not found");

  const scale = BOARD_FRAME.width / box.width;

  return page.screenshot({
    clip: {
      x: box.x,
      y: box.y,
      width: box.width,
      height: BOARD_HEIGHT / scale,
    },
  });
}

function coverHtml(boardImage: Buffer): string {
  return `<!doctype html>
<html><head><style>
  * { box-sizing: border-box; margin: 0; }
  body {
    width: ${COVER.width}px; height: ${COVER.height}px; overflow: hidden;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    color: #f1f5f9;
    background: ${CARD_BACKGROUND};
    position: relative;
  }
  .brand {
    position: absolute; top: 28px; left: 0; right: 0;
    display: flex; align-items: center; justify-content: center; gap: 18px;
  }
  .tile {
    width: 72px; height: 72px; border-radius: 18px; background: ${TILE_COLOR};
    display: grid; place-items: center;
    border: 1px solid rgb(148 163 184 / 0.25);
    box-shadow: 0 0 32px rgb(34 211 238 / 0.3);
  }
  h1 { font-size: 64px; font-weight: 800; letter-spacing: -0.035em; line-height: 1; }
  .board {
    position: absolute; left: ${BOARD_FRAME.x}px; top: ${BOARD_FRAME.y}px;
    width: ${BOARD_FRAME.width}px; height: ${BOARD_HEIGHT}px; overflow: hidden;
    border-radius: 18px 18px 0 0;
    box-shadow: 0 0 48px rgb(34 211 238 / 0.18), 0 24px 64px rgb(0 0 0 / 0.5);
  }
  .board img { display: block; width: 100%; }
</style></head><body>
  <div class="brand"><div class="tile">${bullSvg(48)}</div><h1>Tyr &amp; Ko</h1></div>
  <div class="board"><img src="data:image/png;base64,${boardImage.toString("base64")}"></div>
</body></html>`;
}

const server = await createServer({
  logLevel: "error",
  server: { port: 5199, strictPort: false },
});
await server.listen();
const url = server.resolvedUrls?.local[0];
const browser = await chromium.launch();

try {
  if (!url) throw new Error("Vite didn't report a URL");

  // Reduced motion: no peg caught mid-drop, no bull caught mid-blink.
  const appPage = await browser.newPage({
    viewport: APP_VIEWPORT,
    deviceScaleFactor: 3,
    locale: "en-US",
    reducedMotion: "reduce",
  });
  await appPage.goto(url);
  const boardImage = await captureBoard(appPage);

  const coverPage = await browser.newPage({ viewport: COVER });
  await coverPage.setContent(coverHtml(boardImage));
  await coverPage.evaluate(() => document.fonts.ready);
  mkdirSync(".temp", { recursive: true });
  writeFileSync(OUTPUT, await coverPage.screenshot());
  console.log(`Wrote ${OUTPUT}`);
} finally {
  await browser.close();
  await server.close();
}
