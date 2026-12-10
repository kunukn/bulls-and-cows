/*
 * Difficulty simulator: plays many games per board size with two solvers and
 * prints how many guesses each needed.
 *
 *   node docs/research/difficulty-sim.ts [games=2000] [name filter, e.g. Hard]
 *
 * - "consistent" guesses a random code that fits all feedback so far, a proxy
 *   for a careful human.
 * - "greedy" picks, from up to 250 sampled consistent codes, the guess that
 *   splits the remaining codes into the most feedback groups: near-optimal.
 *
 * Codes are colour indices, not `Color` names, and scoring mirrors
 * `scoreGuess` in src/features/game/logic.ts with arrays instead of Maps:
 * Hard's 32,768 codes make the Map version several times slower. 2,000 games
 * per mode take about five minutes.
 */

type Config = {
  name: string;
  pegs: number;
  colors: number;
  allowRepeats: boolean;
  maxGuesses: number;
};

type Solver = "consistent" | "greedy";

const CONFIGS: Config[] = [
  { name: "Easy 4×6", pegs: 4, colors: 6, allowRepeats: false, maxGuesses: 10 },
  {
    name: "Classic 4×6",
    pegs: 4,
    colors: 6,
    allowRepeats: true,
    maxGuesses: 8,
  },
  { name: "4×7", pegs: 4, colors: 7, allowRepeats: true, maxGuesses: 10 },
  {
    name: "Classic+ 4×7",
    pegs: 4,
    colors: 7,
    allowRepeats: true,
    maxGuesses: 8,
  },
  { name: "4×8", pegs: 4, colors: 8, allowRepeats: true, maxGuesses: 10 },
  { name: "Hard 5×6", pegs: 5, colors: 6, allowRepeats: true, maxGuesses: 10 },
  { name: "Hard 5×7", pegs: 5, colors: 7, allowRepeats: true, maxGuesses: 10 },
  { name: "Hard 5×8", pegs: 5, colors: 8, allowRepeats: true, maxGuesses: 10 },
];

const SOLVERS: Solver[] = ["consistent", "greedy"];
const GREEDY_SAMPLE_SIZE = 250;

function listCodes(config: Config): number[][] {
  const codes: number[][] = [];
  const extend = (code: number[]) => {
    if (code.length === config.pegs) {
      codes.push(code.slice());

      return;
    }
    for (let color = 0; color < config.colors; color++) {
      if (!config.allowRepeats && code.includes(color)) continue;

      code.push(color);
      extend(code);
      code.pop();
    }
  };
  extend([]);

  return codes;
}

/* Feedback packed as black * 10 + white, so it can key a Set. */
function scoreCode(secret: number[], guess: number[], colors: number): number {
  let black = 0;
  const secretCounts = Array.from({ length: colors }, () => 0);
  const guessCounts = Array.from({ length: colors }, () => 0);
  for (const [index, color] of secret.entries()) {
    if (guess[index] === color) {
      black++;
    } else {
      secretCounts[color]++;
      guessCounts[guess[index]]++;
    }
  }
  let white = 0;
  for (let color = 0; color < colors; color++) {
    white += Math.min(secretCounts[color], guessCounts[color]);
  }

  return black * 10 + white;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/* AABC / AABCD with repeats, ABCD without: a standard strong opener. */
function openingGuess(config: Config): number[] {
  if (!config.allowRepeats) return [0, 1, 2, 3].slice(0, config.pegs);

  return [0, 0, 1, 2, 3].slice(0, config.pegs);
}

function pickGreedyGuess(candidates: number[][], colors: number): number[] {
  const pool =
    candidates.length > GREEDY_SAMPLE_SIZE
      ? Array.from({ length: GREEDY_SAMPLE_SIZE }, () => pickRandom(candidates))
      : candidates;
  let bestGuess = pool[0];
  let bestGroupCount = 0;
  for (const guess of pool) {
    const groups = new Set<number>();
    for (const code of candidates) groups.add(scoreCode(code, guess, colors));
    if (groups.size > bestGroupCount) {
      bestGroupCount = groups.size;
      bestGuess = guess;
    }
  }

  return bestGuess;
}

function playGame(config: Config, allCodes: number[][], solver: Solver) {
  const secret = pickRandom(allCodes);
  const solved = config.pegs * 10;
  let candidates = allCodes;
  for (let guessCount = 1; ; guessCount++) {
    let guess: number[];
    if (guessCount === 1) guess = openingGuess(config);
    else if (solver === "consistent" || candidates.length <= 2) {
      guess = pickRandom(candidates);
    } else guess = pickGreedyGuess(candidates, config.colors);

    const feedback = scoreCode(secret, guess, config.colors);
    if (feedback === solved) return guessCount;

    candidates = candidates.filter(
      (code) => scoreCode(code, guess, config.colors) === feedback,
    );
  }
}

const gameCount = Number(process.argv[2] ?? 2000);
const nameFilter = process.argv[3];

for (const config of CONFIGS.filter(
  ({ name }) => !nameFilter || name.includes(nameFilter),
)) {
  const allCodes = listCodes(config);
  for (const solver of SOLVERS) {
    const results = Array.from({ length: gameCount }, () =>
      playGame(config, allCodes, solver),
    );
    const average = results.reduce((sum, value) => sum + value, 0) / gameCount;
    const percentOver = (limit: number) =>
      (
        (100 * results.filter((value) => value > limit).length) /
        gameCount
      ).toFixed(1);
    process.stdout.write(
      [
        config.name.padEnd(12),
        `codes=${allCodes.length}`.padEnd(12),
        `rows=${config.maxGuesses}`,
        solver.padEnd(10),
        `avg=${average.toFixed(2)}`,
        `worst=${Math.max(...results)}`,
        `>6:${percentOver(6)}%`,
        `>7:${percentOver(7)}%`,
        `>8:${percentOver(8)}%`,
        `lost:${percentOver(config.maxGuesses)}%`,
      ].join(" ") + "\n",
    );
  }
}
