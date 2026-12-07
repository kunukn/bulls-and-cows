import { paths } from "@/app/paths";
import { ACTION_BUTTON_CLASS } from "@/components/actionButton";
import { dailyDate, dailyNumber } from "@/features/daily/daily";
import { DailyDistribution } from "@/features/daily/components/DailyDistribution";
import { DailyStats } from "@/features/daily/components/DailyStats";
import {
  summarize,
  useShownDailyResults,
  type DailyResults,
} from "@/features/daily/store";
import { useSettings } from "@/features/game/store/settings";
import { getIntlLocale } from "@/i18n/languages";
import { cn } from "@/utils/cn";
import { formatDate, formatDuration, formatShortDate } from "@/utils/format";
import { CalendarDays, ChevronDown, Clock, Rows4 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { HeaderLabel } from "./HeaderLabel";

/* The newest months stay open; older ones fold away so the list stays short. */
const OPEN_MONTHS = 2;

type Month = {
  /* Year and month, e.g. "2029-0" for January 2029. */
  key: string;
  /* Its first day, for naming it. */
  start: Date;
  /* Newest first, as in the list. */
  days: number[];
};

/* Days (newest first) split into calendar months, newest month first. */
function groupByMonth(days: number[]): Month[] {
  const months: Month[] = [];
  for (const day of days) {
    const date = dailyDate(day);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const current = months.at(-1);
    if (current?.key === key) {
      current.days.push(day);
    } else {
      months.push({
        key,
        start: new Date(date.getFullYear(), date.getMonth(), 1),
        days: [day],
      });
    }
  }

  return months;
}

/*
 * Every daily code finished in this browser, newest first, under the stats
 * they add up to (0012). A day that was skipped or left unfinished has no
 * result, so it has no row. Once there's more than one month, each month is
 * its own fold, and only the newest ones start open.
 */
export function DailyHistory() {
  const { t } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const results = useShownDailyResults();
  const today = dailyNumber();
  const days = Object.keys(results)
    .map(Number)
    .toSorted((a, b) => b - a);
  const months = groupByMonth(days);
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

      {months.length > 1 ? (
        <div className="flex flex-col gap-2">
          {months.map((month, index) => (
            <MonthGroup
              key={month.key}
              month={month}
              isOpenByDefault={index < OPEN_MONTHS}
              results={results}
              today={today}
            />
          ))}
        </div>
      ) : (
        <ResultsTable
          days={days}
          results={results}
          today={today}
          className="rounded-2xl bg-card"
        />
      )}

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

type MonthGroupProps = {
  month: Month;
  isOpenByDefault: boolean;
  results: DailyResults;
  today: number;
};

/* A month's days in a native fold, named with how many were solved. */
function MonthGroup({
  month,
  isOpenByDefault,
  results,
  today,
}: MonthGroupProps) {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const locale = getIntlLocale(i18n.language);
  const numberFormat = new Intl.NumberFormat(locale);
  const name = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(month.start);
  const won = month.days.filter((day) => results[day].isWon).length;
  const played = month.days.length;
  const solved = t("daily.monthSummary", { won, played });

  return (
    <details
      open={isOpenByDefault}
      className="group overflow-hidden rounded-2xl bg-card"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm [&::-webkit-details-marker]:hidden">
        <span className="font-semibold">{name}</span>
        <span
          title={isMinimalText ? solved : undefined}
          className="ms-auto text-muted-foreground tabular-nums"
        >
          {isMinimalText ? (
            <>
              <span aria-hidden>
                {numberFormat.format(won)}/{numberFormat.format(played)}
              </span>
              <span className="sr-only">{solved}</span>
            </>
          ) : (
            solved
          )}
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 text-muted-foreground group-open:rotate-180 motion-safe:transition-transform"
        />
      </summary>
      <ResultsTable
        days={month.days}
        results={results}
        today={today}
        isShortDate
      />
    </details>
  );
}

type ResultsTableProps = {
  days: number[];
  results: DailyResults;
  today: number;
  /* Inside a month the year is already said, so a row shows day and month. */
  isShortDate?: boolean;
  className?: string;
};

function ResultsTable({
  days,
  results,
  today,
  isShortDate = false,
  className,
}: ResultsTableProps) {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const numberFormat = new Intl.NumberFormat(getIntlLocale(i18n.language));
  const formatRowDate = isShortDate ? formatShortDate : formatDate;

  return (
    <table
      className={cn("w-full overflow-hidden text-start text-sm", className)}
    >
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
                {formatRowDate(dailyDate(day).getTime(), i18n.language)}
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
  );
}
