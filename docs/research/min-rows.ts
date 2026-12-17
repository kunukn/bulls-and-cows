/*
 * The fewest rows that are always winnable, per level.
 *
 *   node docs/research/min-rows.ts [level:rows,...=classic6:5,classic7:6,classic8:6] [branch=60]
 *
 * For each level:rows, searches for a strategy that cracks every code within
 * that many guesses: some guess must leave every pin group solvable in one
 * guess fewer. A strategy found proves the limit winnable, swap mode
 * included (0013: the swapping computer only shows pins a fixed code would).
 * None found is a proof only when no step was cut to its best `branch`
 * guesses; the result line says which.
 *
 * On a level without repeats (Easy), guesses are limited to codes without
 * repeats too, so a strategy found holds whichever guesses the game accepts.
 */
import {
  DIFFICULTIES,
  paletteFor,
  scoreGuess,
  type Color,
  type Difficulty,
} from "../../src/features/game/logic.ts";

const [, , spec = "classic6:5,classic7:6,classic8:6"] = process.argv;
const BRANCH = Number(process.argv[3] ?? 60);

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

for (const item of spec.split(",")) {
  const [difficulty, rowsText] = item.split(":") as [Difficulty, string];
  const rows = Number(rowsText);
  const started = Date.now();
  const codes = listCodes(difficulty);
  const count = codes.length;
  const { pegs } = DIFFICULTIES[difficulty];
  const solved = pegs * 10;
  const table = new Int8Array(count * count);
  for (let a = 0; a < count; a++) {
    for (let b = a; b < count; b++) {
      const { black, white } = scoreGuess(codes[a], codes[b]);
      table[a * count + b] = table[b * count + a] = black * 10 + white;
    }
  }

  let wasCut = false;
  let nodes = 0;
  /*
   * Most codes a set can hold and still be solved in `depth` guesses: one
   * guess wins outright, every other pin result needs its own subtree.
   */
  const groupCount = new Set(table).size;
  const maxSize = (depth: number): number => {
    if (depth <= 1) return Math.max(depth, 0);

    return 1 + (groupCount - 1) * maxSize(depth - 1);
  };

  const partition = (guess: number, set: number[]) => {
    const groups = new Map<number, number[]>();
    const offset = guess * count;
    for (const code of set) {
      const key = table[offset + code];
      const group = groups.get(key);
      if (group) group.push(code);
      else groups.set(key, [code]);
    }

    return groups;
  };

  const solve = (set: number[], depth: number): boolean => {
    nodes++;
    if (set.length === 1) return depth >= 1;
    if (set.length > maxSize(depth)) return false;
    if (depth === 2) {
      /* Needs a guess that splits every code apart. */
      for (let guess = 0; guess < count; guess++) {
        const groups = partition(guess, set);
        if (groups.size === set.length) return true;
      }

      return false;
    }

    const limit = maxSize(depth - 1);
    const ranked: {
      guess: number;
      largest: number;
      isCandidate: number;
      size: number;
    }[] = [];
    const candidates = new Set(set);
    for (let guess = 0; guess < count; guess++) {
      const groups = partition(guess, set);
      let largest = 0;
      for (const [key, group] of groups) {
        if (key !== solved) largest = Math.max(largest, group.length);
      }
      if (largest > limit) continue;

      ranked.push({
        guess,
        largest,
        isCandidate: candidates.has(guess) ? 0 : 1,
        size: -groups.size,
      });
    }
    ranked.sort(
      (a, b) =>
        a.largest - b.largest ||
        a.size - b.size ||
        a.isCandidate - b.isCandidate,
    );
    if (ranked.length > BRANCH) wasCut = true;

    for (const { guess } of ranked.slice(0, BRANCH)) {
      const groups = [...partition(guess, set)]
        .filter(([key]) => key !== solved)
        .map(([, group]) => group)
        .sort((a, b) => b.length - a.length);
      if (groups.every((group) => solve(group, depth - 1))) return true;
    }

    return false;
  };

  /*
   * Opening guesses up to colour and slot symmetry: every code with the same
   * repeat shape (AAAB, AABC, ...) opens equally well, so try one of each.
   */
  const palette = paletteFor(difficulty);
  const patterns = new Map<string, number>();
  for (let index = 0; index < count; index++) {
    const counts = [...new Set(codes[index])]
      .map((color) => codes[index].filter((other) => other === color).length)
      .toSorted()
      .join("");
    if (!patterns.has(counts)) patterns.set(counts, index);
  }

  const all = codes.map((_, index) => index);
  let winner: string | null = null;
  for (const [shape, guess] of patterns) {
    const groups = [...partition(guess, all)]
      .filter(([key]) => key !== solved)
      .map(([, group]) => group)
      .sort((a, b) => b.length - a.length);
    if (groups.every((group) => solve(group, rows - 1))) {
      winner = codes[guess].map((color) => palette.indexOf(color)).join("");
      process.stdout.write(`  opener ${shape} works\n`);
      break;
    }
    process.stdout.write(`  opener ${shape}: no strategy found\n`);
  }

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  process.stdout.write(
    `${difficulty} in ${rows} rows: ${
      winner
        ? `ALWAYS WINNABLE (proof found, opener ${winner})`
        : `no strategy found${wasCut ? " (search cut, not a proof)" : " (exhaustive)"}`
    } — ${nodes} nodes, ${seconds}s\n`,
  );
}
