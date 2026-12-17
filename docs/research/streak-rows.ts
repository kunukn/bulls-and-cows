/*
 * Streak rows: how often a careful player loses each level with one or two
 * rows fewer than its limit, with a fixed code and against the Sneaky
 * computer (0013).
 *
 *   node docs/research/streak-rows.ts [fixedGames=5000] [swapGames=1000] [difficulties=all]
 *
 * The careful player opens with AABC (AABCD on 5 pegs, ABCD on Easy), then
 * always guesses a random code that fits every pin so far. Scoring and
 * swapping use the game's own `scoreGuess` and `dodgeSecret`. Hard 8 against
 * the Sneaky computer is the slow part: about ten minutes for 1,000 games.
 */
import {
  DIFFICULTIES,
  DIFFICULTY_KEYS,
  dodgeSecret,
  generateSecret,
  paletteFor,
  scoreGuess,
  type Color,
  type Difficulty,
  type ScoredRow,
} from "../../src/features/game/logic.ts";

function listCodes(difficulty: Difficulty): Color[][] {
  const palette = paletteFor(difficulty);
  const { pegs, allowRepeats } = DIFFICULTIES[difficulty];
  const codes: Color[][] = [];
  for (let number = 0; number < palette.length ** pegs; number++) {
    const code: Color[] = [];
    let rest = number;
    for (let slot = 0; slot < pegs; slot++) {
      code.push(palette[rest % palette.length]);
      rest = Math.floor(rest / palette.length);
    }
    if (allowRepeats || new Set(code).size === pegs) codes.push(code);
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
  const { pegs, allowRepeats } = DIFFICULTIES[difficulty];
  const opener = (allowRepeats ? [0, 0, 1, 2, 3] : [0, 1, 2, 3, 4])
    .slice(0, pegs)
    .map((index) => palette[index]);
  let secret = generateSecret(difficulty, randomInt);
  let candidates = allCodes;
  const rows: ScoredRow[] = [];
  for (;;) {
    const guess =
      rows.length === 0 ? opener : candidates[randomInt(candidates.length)];
    if (isSwap) secret = dodgeSecret(difficulty, rows, guess, secret);

    const pins = scoreGuess(secret, guess);
    rows.push({ pegs: guess, ...pins });
    if (pins.black === pegs) return rows.length;

    candidates = candidates.filter((code) => {
      const { black, white } = scoreGuess(code, guess);

      return black === pins.black && white === pins.white;
    });
  }
}

function describe(difficulty: Difficulty, label: string, results: number[]) {
  const { maxGuesses } = DIFFICULTIES[difficulty];
  const average =
    results.reduce((sum, value) => sum + value, 0) / results.length;
  const lossAt = (rows: number) =>
    `${rows} rows ${(
      (100 * results.filter((guesses) => guesses > rows).length) /
      results.length
    ).toFixed(2)}%`;

  return `${difficulty} ${label} games=${results.length} avg=${average.toFixed(2)} worst=${Math.max(...results)} | loses at ${[0, 1, 2, 3].map((fewer) => lossAt(maxGuesses - fewer)).join(", ")}\n`;
}

const fixedGames = Number(process.argv[2] ?? 5000);
const swapGames = Number(process.argv[3] ?? 1000);
const difficulties = (process.argv[4]?.split(",") ??
  DIFFICULTY_KEYS) as Difficulty[];

for (const difficulty of difficulties) {
  const allCodes = listCodes(difficulty);
  for (const [label, games, isSwap] of [
    ["fixed", fixedGames, false],
    ["swap ", swapGames, true],
  ] as const) {
    process.stdout.write(
      describe(
        difficulty,
        label,
        Array.from({ length: games }, () =>
          playCarefully(difficulty, allCodes, isSwap),
        ),
      ),
    );
  }
}
