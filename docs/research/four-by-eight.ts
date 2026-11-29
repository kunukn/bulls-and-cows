/*
 * A 4-peg, 8-colour level the game does not ship, registered at runtime so
 * the research scripts can measure it with the game's own `paletteFor`,
 * `generateSecret` and `dodgeSecret`. Every one of those reads `DIFFICULTIES`
 * when called, so adding a key here is enough. It only exists inside the
 * script's process; the app never imports this file.
 *
 * Eight colours means the first eight in tier order: Classic+ plus blue.
 */
import {
  DIFFICULTIES,
  type Difficulty,
  type DifficultyConfig,
} from "../../src/features/game/logic.ts";

export const FOUR_BY_EIGHT = "fourByEight" as Difficulty;

(DIFFICULTIES as Record<string, DifficultyConfig>)[FOUR_BY_EIGHT] = {
  pegs: 4,
  colors: 8,
  maxGuesses: 8,
  allowRepeats: true,
};
