import { DAILY_MAX_GUESSES } from "@/features/daily/daily";
import { maxGuessesFor } from "@/features/game/machine";
import { useGameSelector } from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { getIntlLocale } from "@/i18n/languages";
import { Flame, Rows3 } from "lucide-react";
import { useTranslation } from "react-i18next";

/*
 * On every day with fewer rows, before the first guess, says the board is a
 * row short. Nothing warns of it the day before, so day 11 is a surprise;
 * the header's flame beside it shows why (0012). Gone once play starts, like
 * the board's start hint. Minimal text shows a rows icon and the count, the
 * words kept for screen readers and the tooltip, as the level picker's
 * counts do.
 */
export function StreakRowsNote() {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const maxGuesses = useGameSelector((snapshot) =>
    maxGuessesFor(snapshot.context),
  );
  const isUnstarted = useGameSelector(
    (snapshot) =>
      snapshot.matches("playing") && snapshot.context.guesses.length === 0,
  );

  if (maxGuesses >= DAILY_MAX_GUESSES || !isUnstarted) return null;

  const text = t("daily.rowsToday", { count: maxGuesses });

  return (
    <p
      title={isMinimalText ? text : undefined}
      className="flex items-center justify-center gap-1.5 text-sm font-medium text-streak"
    >
      <Flame aria-hidden className="size-4 shrink-0 fill-current" />
      {isMinimalText ? (
        <>
          <Rows3 aria-hidden className="size-4 shrink-0" />
          <span aria-hidden className="tabular-nums">
            {new Intl.NumberFormat(getIntlLocale(i18n.language)).format(
              maxGuesses,
            )}
          </span>
          <span className="sr-only">{text}</span>
        </>
      ) : (
        text
      )}
    </p>
  );
}
