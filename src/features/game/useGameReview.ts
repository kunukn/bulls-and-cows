import { reviewGame, type GameReview } from "@/features/game/gameReview";
import type { Difficulty, ScoredRow } from "@/features/game/logic";
import { useGameSelector } from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";

type CachedReview = {
  difficulty: Difficulty;
  guesses: readonly ScoredRow[];
  isWon: boolean;
  review: GameReview;
};

/*
 * The board and the result panel both show the review. On Hard it filters
 * 32,768 codes per guess, so they share the last one worked out rather than
 * each working it out on render. A new game brings a new guesses array.
 */
let cached: CachedReview | null = null;

function cachedReview(
  difficulty: Difficulty,
  guesses: readonly ScoredRow[],
  isWon: boolean,
): GameReview {
  if (
    cached?.guesses !== guesses ||
    cached.difficulty !== difficulty ||
    cached.isWon !== isWon
  ) {
    cached = {
      difficulty,
      guesses,
      isWon,
      review: reviewGame(difficulty, guesses, isWon),
    };
  }

  return cached.review;
}

/*
 * The finished practice game's review, or null: during play, on the daily
 * code (its share carries the counts), or with Game review off (0014).
 */
export function useGameReview(): GameReview | null {
  const isEnabled = useSettings((state) => state.isGameReviewEnabled);
  const { difficulty, guesses, dailyNumber } = useGameSelector(
    (snapshot) => snapshot.context,
  );
  const isPlaying = useGameSelector((snapshot) => snapshot.matches("playing"));
  const isWon = useGameSelector((snapshot) => snapshot.matches("won"));

  if (!isEnabled || isPlaying || dailyNumber !== null) return null;

  return cachedReview(difficulty, guesses, isWon);
}
