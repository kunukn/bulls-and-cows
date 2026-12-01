import { paths } from "@/app/paths";
import { ACTION_BUTTON_CLASS } from "@/components/actionButton";
import { dailyDate, dailyNumber } from "@/features/daily/daily";
import { DailyDistribution } from "@/features/daily/components/DailyDistribution";
import { DailyStats } from "@/features/daily/components/DailyStats";
import { summarize, useShownDailyResults } from "@/features/daily/store";
import { useSettings } from "@/features/game/store/settings";
import { getIntlLocale } from "@/i18n/languages";
import { cn } from "@/utils/cn";
import { formatDate, formatDuration } from "@/utils/format";
import { CalendarDays, Clock, Rows4 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { HeaderLabel } from "./HeaderLabel";

/*
 * Every daily code finished in this browser, newest first, under the stats
 * they add up to (0012). A day that was skipped or left unfinished has no
 * result, so it has no row.
 */
export function DailyHistory() {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const results = useShownDailyResults();
  const today = dailyNumber();
  const days = Object.keys(results)
    .map(Number)
    .toSorted((a, b) => b - a);
  const numberFormat = new Intl.NumberFormat(getIntlLocale(i18n.language));
  const summary = summarize(results, today);
  const todayResult = results[today];

  return (
    <>
      {/* All zeros say nothing; the empty row below explains instead. */}
      {days.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl bg-card p-3 text-center">
          <DailyStats summary={summary} />
          {/* Today's win stands out, as its row does below. */}
          <DailyDistribution
            distribution={summary.distribution}
            highlightedGuesses={todayResult?.isWon ? todayResult.guesses : null}
          />
        </div>
      )}

      <table className="w-full overflow-hidden rounded-2xl bg-card text-start text-sm">
        <thead className="bg-secondary/60 text-xs tracking-wide text-subtle uppercase">
          <tr>
            <th scope="col" className="px-3 py-2 text-start">
              {t("highScores.rank")}
            </th>
            <th scope="col" className="px-3 py-2 text-start">
              <HeaderLabel
                label={t("highScores.date")}
                icon={CalendarDays}
                isMinimalText={isMinimalText}
              />
            </th>
            <th scope="col" className="px-3 py-2 text-end">
              <HeaderLabel
                label={t("highScores.guesses")}
                icon={Rows4}
                isMinimalText={isMinimalText}
              />
            </th>
            <th scope="col" className="px-3 py-2 text-end">
              <HeaderLabel
                label={t("highScores.time")}
                icon={Clock}
                isMinimalText={isMinimalText}
              />
            </th>
          </tr>
        </thead>
        <tbody>
          {/* A row of the same table, as on the high score lists. */}
          {days.length === 0 && (
            <tr className="border-t border-secondary">
              <td
                colSpan={4}
                className="px-3 py-2 text-center text-muted-foreground"
              >
                {isMinimalText && (
                  <CalendarDays
                    aria-hidden
                    className="mx-auto block size-5 text-faint"
                  />
                )}
                <span className={isMinimalText ? "sr-only" : undefined}>
                  {t("highScores.dailyEmpty")}
                </span>
              </td>
            </tr>
          )}
          {days.map((day) => {
            const result = results[day];

            return (
              <tr
                key={day}
                aria-current={day === today ? "date" : undefined}
                className="border-t border-secondary aria-[current=date]:bg-warning/15"
              >
                <td className="px-3 py-2 text-muted-foreground tabular-nums">
                  {numberFormat.format(day)}
                </td>
                <td className="px-3 py-2 font-medium whitespace-nowrap">
                  {formatDate(dailyDate(day).getTime(), i18n.language)}
                </td>
                <td className="px-3 py-2 text-end tabular-nums">
                  {result.isWon ? (
                    numberFormat.format(result.guesses)
                  ) : (
                    // "X" for a loss, as in the shared result (0012).
                    <>
                      <span aria-hidden className="text-muted-foreground">
                        X
                      </span>
                      <span className="sr-only">{t("daily.notSolved")}</span>
                    </>
                  )}
                </td>
                <td className="px-3 py-2 text-end font-mono tabular-nums">
                  {formatDuration(result.elapsedMs)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {!todayResult && (
        <Link
          to={paths.daily}
          title={isMinimalText ? t("daily.playToday") : undefined}
          className={cn(
            ACTION_BUTTON_CLASS,
            "self-center bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-500",
          )}
        >
          {isMinimalText && <CalendarDays aria-hidden className="size-5" />}
          <span className={isMinimalText ? "sr-only" : undefined}>
            {t("daily.playToday")}
          </span>
        </Link>
      )}
    </>
  );
}
