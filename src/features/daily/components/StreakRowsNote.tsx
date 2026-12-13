import { DAILY_MAX_GUESSES } from "@/features/daily/daily";
import { maxGuessesFor } from "@/features/game/machine";
import { useGameSelector } from "@/features/game/machine-context";
import { Flame } from "lucide-react";
import { useTranslation } from "react-i18next";

/*
 * On every day with fewer rows, before the first guess, says the board is a
 * row short. Nothing warns of it the day before, so day 11 is a surprise;
 * the header's flame beside it shows why (0012). Gone once play starts, like
 * the board's start hint.
 */
export function StreakRowsNote() {
  const { t } = useTranslation();
  const maxGuesses = useGameSelector((snapshot) =>
    maxGuessesFor(snapshot.context),
  );
  const isUnstarted = useGameSelector(
    (snapshot) =>
      snapshot.matches("playing") && snapshot.context.guesses.length === 0,
  );

  if (maxGuesses >= DAILY_MAX_GUESSES || !isUnstarted) return null;

  return (
    <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-streak">
      <Flame aria-hidden className="size-4 shrink-0 fill-current" />
      {t("daily.rowsToday", { count: maxGuesses })}
    </p>
  );
}
