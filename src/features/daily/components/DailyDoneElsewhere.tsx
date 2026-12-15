import { dailyNumber, UNRECORDED_MAX_GUESSES } from "@/features/daily/daily";
import { summarize, useShownDailyResults } from "@/features/daily/store";
import { OutcomeMessage } from "@/features/game/components/ResultPanel";
import { useSettings } from "@/features/game/store/settings";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DailyDistribution } from "./DailyDistribution";
import {
  NextDailyCountdown,
  NextRowsNote,
  PlayTodayButton,
  PracticeLink,
} from "./DailyResultPanel";
import { DailyStats } from "./DailyStats";

type Props = {
  number: number;
  onPlayNext: () => void;
};

/*
 * A daily code with a result but no board here: brought by Import, which
 * carries results, not boards (0017), or left by a lost save. Shown in place
 * of the board, so the day reads as done and isn't dealt again (0012). The
 * finished panel minus sharing, which needs the guesses.
 */
export function DailyDoneElsewhere({ number, onPlayNext }: Props) {
  const { t } = useTranslation();
  const results = useShownDailyResults();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const [now, setNow] = useState(() => new Date());

  // Drives the countdown, and notices midnight while the panel is open.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);

    return () => clearInterval(id);
  }, []);

  const result = results[number];
  if (!result) return null;

  const today = dailyNumber(now);
  const isNextReady = today > number;
  const summary = summarize(results, today);

  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl bg-card p-4 text-center">
      {result.isWon ? (
        <OutcomeMessage
          isWon
          hasGivenUp={false}
          guesses={result.guesses}
          elapsedMs={result.elapsedMs}
          isMinimalText={isMinimalText}
        />
      ) : (
        // OutcomeMessage's loss line points at a revealed code this page lacks.
        <p className="text-lg font-semibold">{t("daily.notSolved")}</p>
      )}
      <p className="text-sm text-muted-foreground">
        {t("daily.playedElsewhere")}
      </p>

      <NextRowsNote
        results={results}
        day={number}
        maxGuesses={result.maxGuesses ?? UNRECORDED_MAX_GUESSES}
      />

      {isNextReady && <PlayTodayButton onClick={onPlayNext} />}

      <DailyStats summary={summary} />

      <DailyDistribution
        distribution={summary.distribution}
        highlightedGuesses={result.isWon ? result.guesses : null}
      />

      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        {!isNextReady && <NextDailyCountdown now={now} />}
        <div className="ms-auto flex gap-2">
          <PracticeLink />
        </div>
      </div>
    </section>
  );
}
