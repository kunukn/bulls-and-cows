import { paths } from "@/app/paths";
import {
  DAILY_MAX_GUESSES,
  dailyDate,
  dailyNumber,
  LONG_STREAK_MAX_GUESSES,
} from "@/features/daily/daily";
import { summarize, useShownDailyResults } from "@/features/daily/store";
import { useSettings } from "@/features/game/store/settings";
import { getIntlLocale } from "@/i18n/languages";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";
import { DailyCalendarIcon } from "@/features/daily/components/DailyCalendarIcon";
import { ArrowLeft, Flame } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

type Props = {
  number: number;
  /* The board's rows; 6 on a long streak's day (0012). */
  maxGuesses?: number;
};

/*
 * Names the day's code where the practice page has its difficulties, at the
 * picker's height so the board doesn't jump. It looks like the picker's
 * selected level, since the daily is what's being played; "1 try", the streak
 * and a way back set it apart from the practice page. The board itself shows
 * the pegs and colours (0012).
 */
export function DailyHeader({ number, maxGuesses = DAILY_MAX_GUESSES }: Props) {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const results = useShownDailyResults();
  const { currentStreak } = summarize(results, dailyNumber());
  const numberFormat = new Intl.NumberFormat(getIntlLocale(i18n.language));
  const title = t("daily.numbered", { number });
  const date = formatDate(dailyDate(number).getTime(), i18n.language);
  const practiceLabel = t("daily.backToPractice");
  /*
   * A long streak's day: an ember ring and flame. The rows are said once,
   * in the line above the board (0012).
   */
  const isLongStreakDay = maxGuesses <= LONG_STREAK_MAX_GUESSES;

  return (
    <header className="rounded-lg bg-card p-1">
      <div
        className={cn(
          "grid grid-cols-[auto_1fr_auto] items-center gap-x-2.5 rounded-md bg-selected px-2 py-1.5 ring-2 ring-selected-ring ring-inset",
          isLongStreakDay && "ring-streak/70",
        )}
      >
        <DailyCalendarIcon className="row-span-2 size-5" />
        <h2
          className="text-sm leading-5 font-semibold text-selected-foreground"
          title={isMinimalText ? title : undefined}
        >
          {isMinimalText ? (
            <>
              <span aria-hidden className="tabular-nums">
                {numberFormat.format(number)}
              </span>
              <span className="sr-only">{title}</span>
            </>
          ) : (
            title
          )}
        </h2>
        <div className="flex items-center gap-3 text-xs">
          {currentStreak > 0 && (
            <span
              title={t("daily.streak")}
              className={cn(
                "flex items-center gap-1 font-semibold tabular-nums",
                isLongStreakDay && "text-streak",
              )}
            >
              <Flame
                aria-hidden
                className={cn("size-4", isLongStreakDay && "fill-current")}
              />
              <span className="sr-only">{t("daily.streak")}</span>
              {numberFormat.format(currentStreak)}
            </span>
          )}
          <Link
            to={paths.play}
            title={isMinimalText ? practiceLabel : undefined}
            className="relative flex items-center gap-1 rounded-sm font-medium text-subtle transition-colors after:absolute after:-inset-x-3 after:-inset-y-3.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ArrowLeft aria-hidden className="size-4 rtl:-scale-x-100" />
            <span className={isMinimalText ? "sr-only" : undefined}>
              {practiceLabel}
            </span>
          </Link>
        </div>
        <p className="col-span-2 flex flex-wrap items-center gap-x-1.5 text-xs leading-4 text-subtle">
          <span>{date}</span>
          {!isMinimalText && (
            <>
              <span aria-hidden>·</span>
              <span className="font-medium text-foreground">
                {t("daily.oneTry")}
              </span>
            </>
          )}
        </p>
      </div>
    </header>
  );
}
