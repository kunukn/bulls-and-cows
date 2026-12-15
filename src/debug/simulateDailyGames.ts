import {
  DAILY_DIFFICULTY,
  STREAK_MAX_GUESSES,
  seededRandomInt,
} from "@/features/daily/daily";
import {
  consistentCodes,
  DIFFICULTIES,
  generateSecret,
  isScoredLike,
  scoreGuess,
  type Color,
  type ScoredRow,
} from "@/features/game/logic";

export type SimulatedGame = {
  secret: Color[];
  guesses: ScoredRow[];
  isWon: boolean;
};

/*
 * Daily games played by a careful but plain player: every guess, the first
 * one too, is a random code that fits all the clues so far. Close enough to
 * a human to show which stories a shared result tells, and how often; the
 * luck cutoffs in share.ts were tuned against the same player. Seeded, so a
 * seed always plays the same games.
 */
export function simulateDailyGames(
  seed: number,
  count: number,
): SimulatedGame[] {
  const randomInt = seededRandomInt(seed);
  const allCodes = consistentCodes(DAILY_DIFFICULTY, []);
  const { pegs } = DIFFICULTIES[DAILY_DIFFICULTY];

  return Array.from({ length: count }, () => {
    const secret = generateSecret(DAILY_DIFFICULTY, randomInt);
    const guesses: ScoredRow[] = [];
    let possible = allCodes;
    // A streak day's rows, as in the share-marks research note.
    while (guesses.length < STREAK_MAX_GUESSES) {
      const guess = possible[randomInt(possible.length)];
      const row = { pegs: guess, ...scoreGuess(secret, guess) };
      guesses.push(row);
      if (row.black === pegs) break;

      possible = possible.filter((code) => isScoredLike(code, row));
    }

    return { secret, guesses, isWon: guesses.at(-1)?.black === pegs };
  });
}
