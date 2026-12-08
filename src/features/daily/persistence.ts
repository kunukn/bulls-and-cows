import { elapsedMs, type gameMachine } from "@/features/game/machine";
import { loadGame, saveGame } from "@/features/game/persistence";
import type { SnapshotFrom } from "xstate";
import { useDailyResults } from "./store";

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
 * An unfinished or older save is left behind.
 */
export function loadDailyGame(today: number): GameSnapshot | undefined {
  const snapshot = loadGame(DAILY_GAME_STORAGE_KEY);
  if (!snapshot) return undefined;

  const { dailyNumber } = snapshot.context;
  const isYesterdayFinished =
    dailyNumber === today - 1 && !snapshot.matches("playing");

  return dailyNumber === today || isYesterdayFinished ? snapshot : undefined;
}

/*
 * Today has a result but no finished board in this browser: Import brings a
 * day's result, not its board (0017), so the code was played somewhere else
 * and must not be dealt again (0012). A board started here and left
 * unfinished doesn't count: the day's one try is already used.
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
  });
}
