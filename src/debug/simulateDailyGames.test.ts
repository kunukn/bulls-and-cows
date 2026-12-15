import { STREAK_MAX_GUESSES } from "@/features/daily/daily";
import { scoreGuess } from "@/features/game/logic";
import { expect, test } from "vitest";
import { simulateDailyGames } from "./simulateDailyGames";

test("a seed always plays the same games; another seed, others", () => {
  expect(simulateDailyGames(7, 5)).toEqual(simulateDailyGames(7, 5));
  expect(simulateDailyGames(8, 5)).not.toEqual(simulateDailyGames(7, 5));
});

const games = simulateDailyGames(1, 50);

test("every row is scored against the game's own secret", () => {
  for (const { secret, guesses } of games) {
    for (const { pegs, black, white } of guesses) {
      expect(scoreGuess(secret, pegs)).toEqual({ black, white });
    }
  }
});

test("a won game ends on its code", () => {
  for (const { secret, guesses } of games.filter(({ isWon }) => isWon)) {
    expect(guesses.at(-1)?.pegs).toEqual(secret);
  }
});

test("a lost game uses every row", () => {
  for (const { guesses } of games.filter(({ isWon }) => !isWon)) {
    expect(guesses).toHaveLength(STREAK_MAX_GUESSES);
  }
});

test("each guess fits every clue before it, as the player keeps them", () => {
  for (const { guesses } of games) {
    for (const [index, { pegs }] of guesses.entries()) {
      for (const earlier of guesses.slice(0, index)) {
        expect(scoreGuess(pegs, earlier.pegs)).toEqual({
          black: earlier.black,
          white: earlier.white,
        });
      }
    }
  }
});
