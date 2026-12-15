import {
  DAILY_MAX_GUESSES,
  dailyNumber,
  LONG_STREAK_FROM_DAYS,
  LONG_STREAK_MAX_GUESSES,
} from "@/features/daily/daily";
import { useIsStreakDay } from "@/features/daily/store";
import { maxGuessesFor } from "@/features/game/machine";
import { useGameSelector } from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { getIntlLocale } from "@/i18n/languages";
import { Flame, Rows3 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

/*
 * On a day with fewer rows than the usual 8, says how many and that the
 * streak is why, so the missing rows don't look like a bug (0012). Shown for
 * the whole game and after it, so the board never moves; the wording holds
 * after a loss too. Not when the page opens on yesterday's board kept to
 * share: it isn't today's code. Minimal text shows a rows icon and the
 * count, the words kept for screen readers and the tooltip, as the level
 * picker's counts do.
 */
export function DailyRowsNote() {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const maxGuesses = useGameSelector((snapshot) =>
    maxGuessesFor(snapshot.context),
  );
  const day = useGameSelector((snapshot) => snapshot.context.dailyNumber);
  const isStreakDay = useIsStreakDay(day);
  // Read once at mount, so midnight can't move the board under a game.
  const [openedDay] = useState(() => dailyNumber());

  const isPastDay = day !== null && day < openedDay;
  if (maxGuesses >= DAILY_MAX_GUESSES || !isStreakDay || isPastDay) {
    return null;
  }

  const text =
    maxGuesses <= LONG_STREAK_MAX_GUESSES
      ? t("daily.rowsLongStreak", {
          days: LONG_STREAK_FROM_DAYS,
          rows: maxGuesses,
        })
      : t("daily.rowsStreak", { rows: maxGuesses });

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
