import { DAILY_MAX_GUESSES } from "@/features/daily/daily";
import {
  isFirstStreakRowsDay,
  streakBefore,
  useShownDailyResults,
} from "@/features/daily/store";
import { maxGuessesFor } from "@/features/game/machine";
import { useGameSelector } from "@/features/game/machine-context";
import { Flame } from "lucide-react";
import { useTranslation } from "react-i18next";

/*
 * On the first day with fewer rows (day 11 of a streak, or later for a
 * streak already past 10), before the first guess, says why the
 * board is a row short: nothing warned the player, so the surprise gets its
 * reason here (0012). Later days have the header's "6 rows" and the plug.
 */
export function StreakRowsNote() {
  const { t } = useTranslation();
  const results = useShownDailyResults();
  const dailyNumber = useGameSelector(
    (snapshot) => snapshot.context.dailyNumber,
  );
  const hasStreakRows = useGameSelector(
    (snapshot) => maxGuessesFor(snapshot.context) < DAILY_MAX_GUESSES,
  );
  const isUnstarted = useGameSelector(
    (snapshot) =>
      snapshot.matches("playing") && snapshot.context.guesses.length === 0,
  );

  if (dailyNumber === null || !hasStreakRows || !isUnstarted) return null;

  if (!isFirstStreakRowsDay(results, dailyNumber)) return null;

  return (
    <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-streak">
      <Flame aria-hidden className="size-4 shrink-0 fill-current" />
      {t("daily.streakRowsToday", {
        count: streakBefore(results, dailyNumber),
      })}
    </p>
  );
}
