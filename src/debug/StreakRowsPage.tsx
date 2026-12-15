import { COLUMN_WIDTH_CLASS } from "@/components/layout/Layout";
import {
  DAILY_DIFFICULTY,
  DAILY_MAX_GUESSES,
  dailyMaxGuesses,
  dailyNumber,
  NO_STREAK_MAX_GUESSES,
  STREAK_MAX_GUESSES,
} from "@/features/daily/daily";
import {
  DailyResultsOverride,
  type DailyResults,
} from "@/features/daily/store";
import { cryptoRandomInt, scoreGuess, type Color } from "@/features/game/logic";
import { gameMachine } from "@/features/game/machine";
import {
  GameActorProvider,
  useGameSelector,
} from "@/features/game/machine-context";
import { Play } from "@/features/game/pages/Play";
import { cn } from "@/utils/cn";
import { useState } from "react";

/*
 * Developer page, unlinked: the daily code's rows by streak (0012): 6 for a
 * player on a long streak, from the first day's note to a win and a loss,
 * and 8 for a player with no streak. A made-up code and made-up results through DailyResultsOverride, so
 * today's real code is never shown or used up and nothing is saved. Copy is
 * English only on purpose (see copilot-instructions.md).
 */

const COLOR_BY_LETTER: Record<string, Color> = {
  r: "red",
  o: "orange",
  y: "yellow",
  g: "green",
  c: "cyan",
  p: "purple",
};

// "cryc" → cyan, red, yellow, cyan. Classic colours only.
const toPegs = (letters: string): Color[] =>
  [...letters].map((letter) => COLOR_BY_LETTER[letter]);

// Made up, so the page never shows today's real code.
const SECRET = toPegs("cryc");

type Scenario = {
  id: string;
  label: string;
  status: "playing" | "won" | "lost";
  rows: string[];
  maxGuesses: number;
  // Days won in a row before today.
  streakBefore: number;
};

const SCENARIOS: Scenario[] = [
  {
    id: "first-day",
    label: "Day 11: the first day with 6 rows, before the first guess",
    status: "playing",
    rows: [],
    maxGuesses: STREAK_MAX_GUESSES,
    streakBefore: 10,
  },
  {
    id: "day-twenty",
    label: "Day 20: 6 rows, before the first guess (streak 19)",
    status: "playing",
    rows: [],
    maxGuesses: STREAK_MAX_GUESSES,
    streakBefore: 19,
  },
  {
    id: "under-way",
    label: "6 rows, 3 guesses in (streak 24)",
    status: "playing",
    rows: ["rroo", "yycc", "cyrc"],
    maxGuesses: STREAK_MAX_GUESSES,
    streakBefore: 24,
  },
  {
    id: "won",
    label: "Won in 4 on 6 rows (streak 31)",
    status: "won",
    rows: ["rroo", "yycc", "cyrc", "cryc"],
    maxGuesses: STREAK_MAX_GUESSES,
    streakBefore: 30,
  },
  {
    id: "won-last",
    label: "Won on the 6th row",
    status: "won",
    rows: ["rroo", "yygg", "ccpp", "rycg", "yrcc", "cryc"],
    maxGuesses: STREAK_MAX_GUESSES,
    streakBefore: 14,
  },
  {
    id: "lost",
    label: "Lost on 6 rows: the next code gets an extra row",
    status: "lost",
    rows: ["rroo", "yygg", "ccpp", "rycg", "yrcc", "crcg"],
    maxGuesses: STREAK_MAX_GUESSES,
    streakBefore: 15,
  },
  {
    id: "tenth",
    label: "10th win in a row, on 7 rows: says nothing of the next day",
    status: "won",
    rows: ["rroo", "yycc", "cyrc", "cryc"],
    maxGuesses: DAILY_MAX_GUESSES,
    streakBefore: 9,
  },
  {
    id: "seven",
    label: "7 rows, streak 5, to compare",
    status: "playing",
    rows: ["rroo"],
    maxGuesses: DAILY_MAX_GUESSES,
    streakBefore: 5,
  },
  {
    id: "lost-seven",
    label: "Lost on 7 rows (streak 4): the next code gets an extra row",
    status: "lost",
    rows: ["rroo", "yygg", "ccpp", "rycg", "yrcc", "crcg", "ycrc"],
    maxGuesses: DAILY_MAX_GUESSES,
    streakBefore: 4,
  },
  {
    id: "extra-row",
    label: "No streak: 8 rows, before the first guess",
    status: "playing",
    rows: [],
    maxGuesses: NO_STREAK_MAX_GUESSES,
    streakBefore: 0,
  },
  {
    id: "extra-row-won",
    label: "No streak: won on the 8th row",
    status: "won",
    rows: ["rroo", "yygg", "ccpp", "rycg", "yrcc", "crcg", "ycrc", "cryc"],
    maxGuesses: NO_STREAK_MAX_GUESSES,
    streakBefore: 0,
  },
  {
    id: "extra-row-lost",
    label: "No streak: lost on 8 rows, the next code keeps its extra row",
    status: "lost",
    rows: ["rroo", "yygg", "ccpp", "rycg", "yrcc", "crcg", "ycrc", "rcyc"],
    maxGuesses: NO_STREAK_MAX_GUESSES,
    streakBefore: 0,
  },
];

/* The same kind of snapshot loadGame() restores, numbered as today. */
function scenarioGame({ status, rows, maxGuesses }: Scenario) {
  const now = Date.now();
  const elapsedMs = 60_000 * Math.max(rows.length, 1);

  return gameMachine.resolveState({
    value: status,
    context: {
      difficulty: DAILY_DIFFICULTY,
      secret: SECRET,
      guesses: rows.map((row) => {
        const pegs = toPegs(row);

        return { pegs, ...scoreGuess(SECRET, pegs) };
      }),
      current: SECRET.map(() => null),
      target: 0,
      placed: [],
      startedAt: rows.length === 0 ? 0 : now - elapsedMs,
      finishedAt: status === "playing" ? 0 : now,
      randomInt: cryptoRandomInt,
      dailyNumber: dailyNumber(),
      dailyMaxGuesses: maxGuesses,
      isSwapMode: false,
    },
  });
}

/* Wins on each of the days before today, with a spread of guess counts. */
function madeUpResults(streakBefore: number): DailyResults {
  const today = dailyNumber();
  const results: DailyResults = {};
  for (let day = today - streakBefore; day < today; day++) {
    const daysAgo = today - day;
    results[day] = {
      isWon: true,
      guesses: 3 + (daysAgo % 3),
      elapsedMs: 120_000,
      // Each day's rows by the wins before it: 8 on the first, 6 from the 11th.
      maxGuesses: dailyMaxGuesses(streakBefore - daysAgo),
    };
  }

  return results;
}

/*
 * The made-up days, plus today's result once the board is finished, also
 * when it is played to the end here: the panel reads the streak from them.
 */
function ScenarioPlay({ scenario }: { scenario: Scenario }) {
  const outcome = useGameSelector((snapshot) =>
    snapshot.matches("playing")
      ? null
      : `${snapshot.matches("won") ? "won" : "lost"}:${snapshot.context.guesses.length}`,
  );
  const results = madeUpResults(scenario.streakBefore);
  if (outcome) {
    const [status, guesses] = outcome.split(":");
    results[dailyNumber()] = {
      isWon: status === "won",
      guesses: Number(guesses),
      elapsedMs: 240_000,
      maxGuesses: scenario.maxGuesses,
    };
  }

  return (
    <DailyResultsOverride value={results}>
      <Play />
    </DailyResultsOverride>
  );
}

export function StreakRowsPage() {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  // Bumped by Start over: the provider reads its snapshot once.
  const [round, setRound] = useState(0);
  const scenario =
    SCENARIOS.find(({ id }) => id === scenarioId) ?? SCENARIOS[0];

  return (
    <div className="flex flex-col gap-4 pb-12">
      <meta name="robots" content="noindex" />
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight text-heading">
          Streak rows
        </h2>
        <p className="text-sm text-subtle">
          From a 10-day streak, the daily code has 6 rows: the 7th is capped,
          the header turns ember and a line above the board says the rows. With
          no streak it has 8 rows, and a line says the extra row. A loss says
          the next code gets an extra row. A made-up code and streak; the board
          can be played, and nothing is saved. Change the board theme in
          Settings to see the cap in each material.
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold text-heading">
          Scenario
        </legend>
        <div className="flex flex-col gap-1">
          {SCENARIOS.map(({ id, label }) => (
            <label key={id} className="flex items-center gap-1.5 text-sm">
              <input
                type="radio"
                name="scenario"
                value={id}
                checked={id === scenarioId}
                onChange={() => setScenarioId(id)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={() => setRound((previous) => previous + 1)}
        className="w-fit rounded-md bg-card px-2.5 py-1 text-sm"
      >
        Start over
      </button>

      {/*
       * The game keeps a player's column, centred in the wide debug column,
       * so it looks as on the daily page.
       */}
      <div className={cn("mx-auto w-full", COLUMN_WIDTH_CLASS)}>
        <GameActorProvider
          key={`${scenario.id}-${round}`}
          options={{ snapshot: scenarioGame(scenario) }}
        >
          <ScenarioPlay scenario={scenario} />
        </GameActorProvider>
      </div>
    </div>
  );
}
