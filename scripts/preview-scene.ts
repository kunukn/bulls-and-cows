/*
 * The shared scene behind the marketing images (social-preview, itch-cover):
 * an Easy game with five guesses closing in on the code, plus the card
 * background and the bull mark, so every image tells the same story.
 */
import type { Page } from "@playwright/test";
import {
  BULL_PATHS,
  BULL_STROKE_WIDTH,
  BULL_VIEWBOX,
} from "../src/components/icons/bullMark.ts";
import {
  DIFFICULTIES,
  paletteFor,
  scoreGuess,
  type Color,
} from "../src/features/game/logic.ts";

const DIFFICULTY = "easy";

/* Bulls and cows per guess, closing in on the code; none of them wins. */
const CLUE_STORY = [
  { black: 0, white: 2 },
  { black: 1, white: 1 },
  { black: 1, white: 2 },
  { black: 2, white: 1 },
  { black: 2, white: 2 },
];

/* Dark navy with a faint cyan grid and two soft glows. */
export const CARD_BACKGROUND = `
  radial-gradient(600px 400px at 10% 0%, rgb(34 211 238 / 0.10), transparent 70%),
  radial-gradient(500px 300px at 15% 100%, rgb(168 85 247 / 0.12), transparent 70%),
  linear-gradient(rgb(34 211 238 / 0.06) 1px, transparent 1px) 0 0 / 48px 48px,
  linear-gradient(90deg, rgb(34 211 238 / 0.06) 1px, transparent 1px) 0 0 / 48px 48px,
  #0b1120`;

/* Small seeded PRNG (mulberry32), so the guesses vary but runs are stable. */
function createRandom(seed: number) {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/* Every guess the difficulty allows: no repeats on Easy. */
function listGuesses(palette: Color[], length: number): Color[][] {
  if (length === 0) return [[]];

  const guesses: Color[][] = [];
  for (const color of palette) {
    const rest = palette.filter((other) => other !== color);
    for (const tail of listGuesses(rest, length - 1)) {
      guesses.push([color, ...tail]);
    }
  }

  return guesses;
}

/* One guess per clue in CLUE_STORY, picked from a shuffled list for variety. */
function pickGuesses(secret: Color[]): Color[][] {
  const { pegs } = DIFFICULTIES[DIFFICULTY];
  const random = createRandom(7);
  const candidates = listGuesses(paletteFor(DIFFICULTY), pegs)
    .map((guess) => ({ guess, order: random() }))
    .toSorted((a, b) => a.order - b.order)
    .map(({ guess }) => guess);

  return CLUE_STORY.map(({ black, white }) => {
    const match = candidates.find((guess) => {
      const feedback = scoreGuess(secret, guess);

      return feedback.black === black && feedback.white === white;
    });
    if (!match) throw new Error(`No guess scores ${black}B ${white}W`);

    return match;
  });
}

/*
 * Plays the story into a freshly loaded app, then parks the mouse and scrolls
 * to the top so no hover state or offset ends up in the screenshot.
 */
export async function playStory(page: Page) {
  await page.getByRole("radio", { name: /^Easy/ }).check();

  const palette = paletteFor(DIFFICULTY);
  // The game is saved on its first event, with its secret (as in e2e).
  await page.keyboard.press("1");
  await page.keyboard.press("Backspace");
  const secret = await page.evaluate<Color[]>(
    () => JSON.parse(localStorage.getItem("app:game") ?? "{}").context.secret,
  );

  for (const guess of pickGuesses(secret)) {
    for (const color of guess) {
      await page.keyboard.press(String(palette.indexOf(color) + 1));
    }
    await page.keyboard.press("Enter");
  }

  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
}

export function bullSvg(size: number): string {
  const paths = BULL_PATHS.map((d) => `<path d="${d}"/>`).join("");

  return `<svg width="${size}" height="${size}" viewBox="${BULL_VIEWBOX}" fill="none" stroke="#f1f5f9" stroke-width="${BULL_STROKE_WIDTH}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
