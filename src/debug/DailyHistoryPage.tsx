import {
  dailyNumber,
  DAILY_DIFFICULTY,
  seededRandomInt,
} from "@/features/daily/daily";
import {
  DailyResultsOverride,
  type DailyResults,
} from "@/features/daily/store";
import { DailyHistory } from "@/features/highscores/components/DailyHistory";
import { DIFFICULTIES } from "@/features/game/logic";
import { useSearchParams } from "react-router";

/*
 * Developer page, unlinked: the High scores daily list for a player with a
 * made-up history, to try the month folds with hundreds of days. Read
 * through DailyResultsOverride, never written to the saved results. Copy is
 * English only on purpose (see copilot-instructions.md).
 */

const DEFAULT_DAYS = 600;
const MAX_DAYS = 2000;
const DAY_PRESETS = [5, 40, 100, 365, 750];

/* Out of 100: most wins take 4 or 5 guesses, as for a practised player. */
const GUESS_WEIGHTS = [1, 3, 12, 30, 30, 16, 6, 2];
const WIN_PERCENT = 90;

/*
 * One result a day for the given number of days, ending today or yesterday.
 * Seeded from the day, so a reload or another count keeps each day's result.
 */
function madeUpResults(days: number, isTodayFinished: boolean): DailyResults {
  const { maxGuesses } = DIFFICULTIES[DAILY_DIFFICULTY];
  const lastDay = isTodayFinished ? dailyNumber() : dailyNumber() - 1;
  const results: DailyResults = {};
  for (let day = lastDay - days + 1; day <= lastDay; day++) {
    const randomInt = seededRandomInt(day);
    const isWon = randomInt(100) < WIN_PERCENT;
    let roll = randomInt(100);
    let guesses = 1;
    while (guesses < maxGuesses && roll >= GUESS_WEIGHTS[guesses - 1]) {
      roll -= GUESS_WEIGHTS[guesses - 1];
      guesses++;
    }
    results[day] = {
      isWon,
      guesses: isWon ? guesses : maxGuesses,
      elapsedMs: 40_000 + randomInt(300_000),
    };
  }

  return results;
}

function readDays(value: string | null): number {
  const days = Number(value ?? DEFAULT_DAYS);

  return Number.isFinite(days)
    ? Math.min(Math.max(Math.round(days), 0), MAX_DAYS)
    : DEFAULT_DAYS;
}

export function DailyHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const days = readDays(searchParams.get("days"));
  const isTodayFinished = searchParams.get("today") !== "0";
  const results = madeUpResults(days, isTodayFinished);

  function update(key: string, value: string) {
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        params.set(key, value);

        return params;
      },
      { replace: true },
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-12">
      <meta name="robots" content="noindex" />
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight text-heading">
          Daily history
        </h2>
        <p className="text-sm text-subtle">
          The High scores daily list for a made-up player who played every day.
          Nothing is saved; the URL keeps your choices.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-sm">
          Days played
          <input
            type="number"
            min={0}
            max={MAX_DAYS}
            value={days}
            onChange={(event) => update("days", event.target.value)}
            className="w-24 rounded-md bg-card px-2 py-1 tabular-nums"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {DAY_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={preset === days}
              onClick={() => update("days", String(preset))}
              className="rounded-md bg-card px-2.5 py-1 text-sm tabular-nums aria-pressed:bg-secondary aria-pressed:font-semibold"
            >
              {preset}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={isTodayFinished}
            onChange={(event) =>
              update("today", event.target.checked ? "1" : "0")
            }
          />
          Today's code finished
        </label>
      </div>

      <DailyResultsOverride value={results}>
        <DailyHistory />
      </DailyResultsOverride>
    </div>
  );
}
