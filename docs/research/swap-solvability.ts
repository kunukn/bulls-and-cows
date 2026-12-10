/*
 * Swap-mode solvability: is every game winnable within the row limit even
 * when the Sneaky computer swaps the code (0013)?
 *
 *   node docs/research/swap-solvability.ts [replays=200] [difficulties=classic6,classic7,hard8]
 *
 * `fourByEight` (4 pegs, 8 colours; see four-by-eight.ts) is also accepted.
 *
 * Swap mode only ever shows pins that some fixed code would also earn (the
 * pins never lie), so a strategy that beats every fixed code within N guesses
 * also beats the swapping computer within N. The script:
 *
 * 1. Builds a strategy tree (Knuth-style minimax: each guess minimises the
 *    largest group of codes left), seeded so runs are repeatable.
 * 2. Walks the tree for every possible secret and reports the worst case:
 *    an exhaustive check, not a sample.
 * 3. Replays the tree against the real `dodgeSecret` from logic.ts as a
 *    cross-check of the argument above.
 * 4. Plays a careful player (random code that fits all pins) against the real
 *    `dodgeSecret`, to show how tight the limit is for a person.
 *
 * Takes about six minutes, mostly building Hard's tree: every guess tried
 * is scored against all 32,768 codes with the game's own `scoreGuess`.
 */
import {
  DIFFICULTIES,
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

type Node = { guess: number; children: Map<number, Node> };

const POOL_SIZE = 400;

/* Mulberry32: a tiny seeded generator, so the tree is the same every run. */
function createRandom(seed: number) {
  let state = seed;

  return (max: number) => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);

    return Math.floor((((value ^ (value >>> 14)) >>> 0) / 4294967296) * max);
  };
}

/* Compared left to right, like `isRankedHigher` in logic.ts. */
function isRankedLower(a: readonly number[], b: readonly number[]): boolean {
  for (const [index, value] of a.entries()) {
    if (value !== b[index]) return value < b[index];
  }

  return false;
}

function listCodes(difficulty: Difficulty): Color[][] {
  const palette = paletteFor(difficulty);
  const { pegs } = DIFFICULTIES[difficulty];
  const codes: Color[][] = [];
  for (let number = 0; number < palette.length ** pegs; number++) {
    const code: Color[] = [];
    let rest = number;
    for (let slot = 0; slot < pegs; slot++) {
      code.push(palette[rest % palette.length]);
      rest = Math.floor(rest / palette.length);
    }
    codes.push(code);
  }

  return codes;
}

function buildStrategy(difficulty: Difficulty) {
  const codes = listCodes(difficulty);
  const { pegs } = DIFFICULTIES[difficulty];
  const random = createRandom(2026);
  const solved = pegs * 10;
  /* Pins packed as black * 10 + white; a full table makes scoring a lookup. */
  const packedScore = (a: number, b: number) => {
    const { black, white } = scoreGuess(codes[a], codes[b]);

    return black * 10 + white;
  };
  const scoreCache = new Map<number, Int8Array>();
  const scoresFor = (guess: number) => {
    let row = scoreCache.get(guess);
    if (!row) {
      row = Int8Array.from(codes, (_, index) => packedScore(guess, index));
      scoreCache.set(guess, row);
    }

    return row;
  };

  const split = (guess: number, candidates: number[]) => {
    const scores = scoresFor(guess);
    const groups = new Map<number, number[]>();
    for (const code of candidates) {
      const key = scores[code];
      const group = groups.get(key);
      if (group) group.push(code);
      else groups.set(key, [code]);
    }

    return groups;
  };

  const pickGuess = (candidates: number[]) => {
    const pool =
      candidates.length <= POOL_SIZE
        ? [
            ...candidates,
            ...Array.from({ length: 50 }, () => random(codes.length)),
          ]
        : [
            ...Array.from(
              { length: POOL_SIZE / 2 },
              () => candidates[random(candidates.length)],
            ),
            ...Array.from({ length: POOL_SIZE / 2 }, () =>
              random(codes.length),
            ),
          ];
    const candidateSet = new Set(candidates);
    let best = pool[0];
    let bestRank = [Infinity, 1, 0];
    for (const guess of pool) {
      const groups = split(guess, candidates);
      let largest = 0;
      for (const group of groups.values()) {
        largest = Math.max(largest, group.length);
      }
      // Lower wins: smallest worst group, then a guess that can win, then more groups.
      const rank = [largest, candidateSet.has(guess) ? 0 : 1, -groups.size];
      if (isRankedLower(rank, bestRank)) {
        best = guess;
        bestRank = rank;
      }
    }

    return best;
  };

  const opener = codes.findIndex((code) => {
    const palette = paletteFor(difficulty);
    const aabcd = [0, 0, 1, 2, 3].slice(0, pegs).map((index) => palette[index]);

    return code.every((color, index) => color === aabcd[index]);
  });

  const build = (candidates: number[], guess: number): Node => {
    const children = new Map<number, Node>();
    for (const [key, group] of split(guess, candidates)) {
      if (key === solved) continue;

      children.set(
        key,
        build(group, group.length === 1 ? group[0] : pickGuess(group)),
      );
    }

    return { guess, children };
  };

  const root = build(
    codes.map((_, index) => index),
    opener,
  );

  return { codes, root, packedScore, solved };
}

function main() {
  const replayCount = Number(process.argv[2] ?? 200);
  const difficulties = (process.argv[3] ?? "classic6,classic7,hard8")
    .split(",")
    // Old notes name levels by their old ids.
    .map(toCurrentDifficultyId) as Difficulty[];
  const random = createRandom(7);
  for (const difficulty of difficulties) {
    const { maxGuesses } = DIFFICULTIES[difficulty];
    const { codes, root, packedScore, solved } = buildStrategy(difficulty);

    // 2. Exhaustive: every fixed secret.
    const histogram = new Map<number, number>();
    for (let secret = 0; secret < codes.length; secret++) {
      let node = root;
      let guessCount = 1;
      while (packedScore(node.guess, secret) !== solved) {
        const next = node.children.get(packedScore(node.guess, secret));
        if (!next) throw new Error(`Tree has no branch for secret ${secret}`);

        node = next;
        guessCount++;
      }
      histogram.set(guessCount, (histogram.get(guessCount) ?? 0) + 1);
    }
    const worst = Math.max(...histogram.keys());
    const distribution = [...histogram.entries()]
      .toSorted(([a], [b]) => a - b)
      .map(([guesses, count]) => `${guesses}:${count}`)
      .join(" ");

    // 3. The same tree against the real swapping computer.
    let swapWorst = 0;
    for (let game = 0; game < replayCount; game++) {
      let secret = generateSecret(difficulty, random);
      const rows: ScoredRow[] = [];
      let node = root;
      for (;;) {
        const guess = codes[node.guess];
        secret = dodgeSecret(difficulty, rows, guess, secret);
        const pins = scoreGuess(secret, guess);
        rows.push({ pegs: guess, ...pins });
        if (pins.black === DIFFICULTIES[difficulty].pegs) break;

        const next = node.children.get(pins.black * 10 + pins.white);
        if (!next) throw new Error("dodgeSecret gave pins no fixed code gives");

        node = next;
      }
      swapWorst = Math.max(swapWorst, rows.length);
    }

    // 4. A careful player against the real swapping computer.
    const carefulResults: number[] = [];
    for (let game = 0; game < replayCount; game++) {
      let secret = generateSecret(difficulty, random);
      const rows: ScoredRow[] = [];
      let candidates = codes;
      for (;;) {
        const guess =
          rows.length === 0
            ? codes[root.guess]
            : candidates[random(candidates.length)];
        secret = dodgeSecret(difficulty, rows, guess, secret);
        const pins = scoreGuess(secret, guess);
        rows.push({ pegs: guess, ...pins });
        if (pins.black === DIFFICULTIES[difficulty].pegs) break;

        candidates = candidates.filter((code) => {
          const { black, white } = scoreGuess(code, guess);

          return black === pins.black && white === pins.white;
        });
      }
      carefulResults.push(rows.length);
    }
    const carefulAverage =
      carefulResults.reduce((sum, value) => sum + value, 0) /
      carefulResults.length;
    const carefulOver = (limit: number) =>
      carefulResults.filter((value) => value > limit).length;

    process.stdout.write(
      [
        `${difficulty} (${maxGuesses} rows)`,
        `  strategy, all ${codes.length} codes: worst=${worst} [${distribution}]`,
        `  strategy vs dodgeSecret, ${replayCount} games: worst=${swapWorst}`,
        `  careful player vs dodgeSecret, ${replayCount} games: avg=${carefulAverage.toFixed(2)} worst=${Math.max(...carefulResults)} over 8: ${carefulOver(8)} over 9: ${carefulOver(9)} over 10: ${carefulOver(10)}`,
        "",
      ].join("\n"),
    );
  }
}

main();
