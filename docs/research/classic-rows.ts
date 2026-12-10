/*
 * Classic's and Classic+'s row limits: how many guesses a careful player
 * needs, with a fixed code and against the Sneaky computer (0013).
 *
 *   node docs/research/classic-rows.ts [fixedGames=20000] [swapGames=2000] [difficulties=classic6,classic7]
 *
 * `fourByEight` (4 pegs, 8 colours; see four-by-eight.ts) is also accepted.
 *
 * The careful player opens with AABC, then always guesses a random code that
 * fits every pin so far. Scoring and swapping use the game's own `scoreGuess`
 * and `dodgeSecret`. Takes about a minute.
 */
import {
  dodgeSecret,
  generateSecret,
  paletteFor,
  scoreGuess,
  type Color,
  type Difficulty,
  type ScoredRow,
  toCurrentDifficultyId,
} from "../../src/features/game/logic.ts";
import "./four-by-eight.ts";

const PEGS = 4;

function listCodes(difficulty: Difficulty): Color[][] {
  const palette = paletteFor(difficulty);
  const codes: Color[][] = [];
  for (let number = 0; number < palette.length ** PEGS; number++) {
    const code: Color[] = [];
    let rest = number;
    for (let slot = 0; slot < PEGS; slot++) {
      code.push(palette[rest % palette.length]);
      rest = Math.floor(rest / palette.length);
    }
    codes.push(code);
  }

  return codes;
}

const randomInt = (max: number) => Math.floor(Math.random() * max);

function playCarefully(
  difficulty: Difficulty,
  allCodes: Color[][],
  isSwap: boolean,
): number {
  const palette = paletteFor(difficulty);
  const opener = [palette[0], palette[0], palette[1], palette[2]];
  let secret = generateSecret(difficulty, randomInt);
  let candidates = allCodes;
  const rows: ScoredRow[] = [];
  for (;;) {
    const guess =
      rows.length === 0 ? opener : candidates[randomInt(candidates.length)];
    if (isSwap) secret = dodgeSecret(difficulty, rows, guess, secret);

    const pins = scoreGuess(secret, guess);
    rows.push({ pegs: guess, ...pins });
    if (pins.black === PEGS) return rows.length;

    candidates = candidates.filter((code) => {
      const { black, white } = scoreGuess(code, guess);

      return black === pins.black && white === pins.white;
    });
  }
}

function describe(label: string, results: number[]): string {
  const counts = new Map<number, number>();
  for (const guesses of results) {
    counts.set(guesses, (counts.get(guesses) ?? 0) + 1);
  }
  const average =
    results.reduce((sum, value) => sum + value, 0) / results.length;
  const spread = [...counts.entries()]
    .toSorted(([a], [b]) => a - b)
    .map(
      ([guesses, count]) =>
        `${guesses}:${((100 * count) / results.length).toFixed(2)}%`,
    )
    .join(" ");

  return `${label} games=${results.length} avg=${average.toFixed(2)} ${spread}\n`;
}

const fixedGames = Number(process.argv[2] ?? 20_000);
const swapGames = Number(process.argv[3] ?? 2000);
const difficulties = (process.argv[4] ?? "classic6,classic7")
  .split(",")
  // Old notes name levels by their old ids.
  .map(toCurrentDifficultyId) as Difficulty[];

for (const difficulty of difficulties) {
  const allCodes = listCodes(difficulty);
  process.stdout.write(
    describe(
      `${difficulty} fixed`,
      Array.from({ length: fixedGames }, () =>
        playCarefully(difficulty, allCodes, false),
      ),
    ),
  );
  process.stdout.write(
    describe(
      `${difficulty} swap `,
      Array.from({ length: swapGames }, () =>
        playCarefully(difficulty, allCodes, true),
      ),
    ),
  );
}
