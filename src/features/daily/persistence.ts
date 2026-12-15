import { elapsedMs, gameMachine, maxGuessesFor } from "@/features/game/machine";
import { loadGame, saveGame } from "@/features/game/persistence";
import type { SnapshotFrom } from "xstate";
import { dailyMaxGuessesFor, useDailyResults } from "./store";

export const DAILY_GAME_STORAGE_KEY = "app:daily-game";

type GameSnapshot = SnapshotFrom<typeof gameMachine>;

/* The daily game has its own save, so it never replaces a practice game. */
export function saveDailyGame(snapshot: GameSnapshot): void {
  saveGame(snapshot, DAILY_GAME_STORAGE_KEY);
}

/*
 * Today's saved game, in progress or finished. A finished one is what keeps
 * the day to a single attempt. Yesterday's finished game is kept too, so its
 * result can still be shared until the player starts today's code (0012).
 * An unfinished or older save is left behind. Until the first guess, today's
 * board takes the rows the streak gives now; after it they stay, so an
 * import mid-game can't add or take away a row (0012).
 */
export function loadDailyGame(today: number): GameSnapshot | undefined {
  const snapshot = loadGame(DAILY_GAME_STORAGE_KEY);
  if (!snapshot) return undefined;

  const { dailyNumber, guesses } = snapshot.context;
  const isPlaying = snapshot.matches("playing");
  if (dailyNumber === today && isPlaying && guesses.length === 0) {
    return gameMachine.resolveState({
      value: snapshot.value,
      context: {
        ...snapshot.context,
        dailyMaxGuesses: dailyMaxGuessesFor(today),
      },
    });
  }

  const isYesterdayFinished = dailyNumber === today - 1 && !isPlaying;

  return dailyNumber === today || isYesterdayFinished ? snapshot : undefined;
}

/*
 * Today has a result but no finished board in this browser, so the code must
 * not be dealt again (0012). Mostly a day brought by Import, which carries
 * results, not boards (0017); also a finished board whose save was lost. A
 * board started here and left unfinished doesn't count: the try is used.
 */
export function isPlayedElsewhere(today: number): boolean {
  if (!useDailyResults.getState().results[today]) return false;

  const snapshot = loadGame(DAILY_GAME_STORAGE_KEY);
  const isFinishedHere =
    snapshot?.context.dailyNumber === today && !snapshot.matches("playing");

  return !isFinishedHere;
}

/* Adds a finished daily game to the stats; a game in progress is ignored. */
export function recordDailyResult(snapshot: GameSnapshot): void {
  const { dailyNumber, guesses } = snapshot.context;
  if (dailyNumber === null || snapshot.matches("playing")) return;

  useDailyResults.getState().record(dailyNumber, {
    isWon: snapshot.matches("won"),
    guesses: guesses.length,
    elapsedMs: elapsedMs(snapshot.context),
    maxGuesses: maxGuessesFor(snapshot.context),
  });
}
