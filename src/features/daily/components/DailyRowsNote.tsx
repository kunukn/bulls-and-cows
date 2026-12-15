import {
  DAILY_MAX_GUESSES,
  dailyNumber,
  NO_STREAK_MAX_GUESSES,
} from "@/features/daily/daily";
import { maxGuessesFor } from "@/features/game/machine";
import { useGameSelector } from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { getIntlLocale } from "@/i18n/languages";
import { cn } from "@/utils/cn";
import { Flame, Rows3 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

/*
 * On every day whose rows differ from the usual 7, says so, for the whole
 * game and after it, so the board never moves (0012). A long streak's row
 * fewer gets the streak's flame; nothing warns of it the day before, so day
 * 11 is a surprise and the header's flame beside it shows why. A day with
 * no streak gets an extra row, said plainly. Not when the page opens on
 * yesterday's board kept to share: it isn't today's code. Minimal text shows
 * a rows icon and the count, the words kept for screen readers and the
 * tooltip, as the level picker's counts do.
 */
export function DailyRowsNote() {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const maxGuesses = useGameSelector((snapshot) =>
    maxGuessesFor(snapshot.context),
  );
  const day = useGameSelector((snapshot) => snapshot.context.dailyNumber);
  // Read once at mount, so midnight can't move the board under a game.
  const [openedDay] = useState(() => dailyNumber());

  if (maxGuesses === DAILY_MAX_GUESSES || day === null || day < openedDay) {
    return null;
  }

  const isExtraRow = maxGuesses === NO_STREAK_MAX_GUESSES;
  const text = isExtraRow
    ? t("daily.extraRowToday")
    : t("daily.rowsToday", { count: maxGuesses });

  return (
    <p
      title={isMinimalText ? text : undefined}
      className={cn(
        "flex items-center justify-center gap-1.5 text-sm font-medium",
        isExtraRow ? "text-muted-foreground" : "text-streak",
      )}
    >
      {!isExtraRow && (
        <Flame aria-hidden className="size-4 shrink-0 fill-current" />
      )}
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
        <>
          {isExtraRow && <Rows3 aria-hidden className="size-4 shrink-0" />}
          {text}
        </>
      )}
    </p>
  );
}
