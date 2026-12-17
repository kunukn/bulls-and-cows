import { statsKey, useHighScores } from "@/features/highscores/store";
import type { Difficulty } from "./logic";
import type { GameEvent } from "./machine";
import { useSettings } from "./store/settings";
import { practiceRows } from "./streakRows";

/*
 * Rows for the next practice game on a level, in a mode: capped by the
 * streak that game counts towards while Streak challenge is on (0019),
 * otherwise undefined for every row. Read when the game is dealt, after the
 * last game's result is already in the stats.
 */
export function nextPracticeRows(
  difficulty: Difficulty,
  isSwapMode: boolean,
): number | undefined {
  if (!useSettings.getState().isStreakRowsEnabled) return undefined;

  const { currentStreak } =
    useHighScores.getState()[statsKey(isSwapMode)][difficulty];

  return practiceRows(difficulty, isSwapMode, currentStreak);
}

/* A new practice game on `difficulty`, in the mode and rows the settings say. */
export function newGameEvent(
  difficulty: Difficulty,
): Extract<GameEvent, { type: "NEW_GAME" }> {
  const isSwapMode = useSettings.getState().isSwapEnabled;

  return {
    type: "NEW_GAME",
    difficulty,
    isSwapMode,
    maxGuesses: nextPracticeRows(difficulty, isSwapMode),
  };
}
