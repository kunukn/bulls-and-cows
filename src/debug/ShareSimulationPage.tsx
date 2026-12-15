import { DAILY_DIFFICULTY, STREAK_MAX_GUESSES } from "@/features/daily/daily";
import { marksIn, shareText } from "@/features/daily/share";
import { rateRows, type RowRating } from "@/features/game/gameReview";
import { cryptoRandomInt, DIFFICULTIES } from "@/features/game/logic";
import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { simulateDailyGames } from "./simulateDailyGames";

/*
 * Developer page, unlinked: 100 simulated daily games and the result each
 * would share on X, to see which stories the marks tell and how often
 * (0012). The seed is in the URL, so a batch can be reloaded or passed on.
 * Copy is English only on purpose (see copilot-instructions.md).
 */

const GAME_COUNT = 100;
const DEFAULT_SEED = 1;
const { pegs: PEGS } = DIFFICULTIES[DAILY_DIFFICULTY];

/*
 * Each filter but "lost" and "unmarked" is a mark, found in the shared text
 * itself, so the counts are what readers would see. 🍀 and 🌈 count on a
 * winning row too. "Unmarked": no mark at all, the streak aside.
 */
const FILTERS = [
  { id: "all", label: "All" },
  { id: "lucky", label: "🍀 Lucky", mark: "🍀" },
  { id: "veryLucky", label: "🌈 Very lucky", mark: "🌈" },
  { id: "unlucky", label: "☔ Unlucky", mark: "☔" },
  { id: "veryUnlucky", label: "⛈️ Very unlucky", mark: "\u26C8" },
  { id: "lockedIn", label: "🎯 Locked in", mark: "🎯" },
  { id: "coinFlip", label: "🪙 Coin flip", mark: "🪙" },
  { id: "diceRoll", label: "🎲 Dice roll", mark: "🎲" },
  { id: "unmarked", label: "No mark" },
  { id: "lost", label: "Lost" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

type SharedGame = {
  number: number;
  text: string;
  // The same text with a moon after every count: a trial, not shared yet.
  moonText: string;
  isWon: boolean;
  guessCount: number;
};

/*
 * A trial: a moon after every count, fuller the fewer codes are left, so a
 * card reads as a picture of the game's progress. Codes fall about tenfold a
 * row (1,296 → ~300 → ~50 → ~8 → ~2), so the phases step by orders of
 * magnitude. 🌕 before the win says what 🎯 does, so 🎯 is left out here.
 */
const MOON_PHASES = [
  { minCodes: 101, moon: "🌑" },
  { minCodes: 11, moon: "🌒" },
  { minCodes: 4, moon: "🌓" },
  { minCodes: 2, moon: "🌔" },
] as const;
const FULL_MOON = "🌕";

function moonFor(codesLeft: number): string {
  return (
    MOON_PHASES.find(({ minCodes }) => codesLeft >= minCodes)?.moon ?? FULL_MOON
  );
}

/*
 * Adds the moons to a shared text: after the count, or after the circles
 * on the winning row, which has none. Rows start on the third line.
 */
function withMoons(
  text: string,
  rows: readonly RowRating[],
  isWon: boolean,
): string {
  const lines = text.split("\n");
  for (const [index, { codesLeft }] of rows.entries()) {
    const lineIndex = index + 2;
    const words = (lines[lineIndex] ?? "")
      .split(" ")
      .filter((word) => word !== "🎯");
    const isWinningRow = isWon && index === rows.length - 1;
    words.splice(isWinningRow ? 1 : 2, 0, moonFor(codesLeft));
    lines[lineIndex] = words.join(" ");
  }

  return lines.join("\n");
}

/*
 * A trial: drops the codes-left count from every row, leaving the circles
 * and marks. Rows start on the third line; the heading keeps its numbers.
 */
function withoutCounts(text: string): string {
  return text
    .split("\n")
    .map((line, index) =>
      index < 2
        ? line
        : line
            .split(" ")
            .filter((word) => !/^\d+$/.test(word))
            .join(" "),
    )
    .join("\n");
}

function readSeed(value: string | null): number {
  const seed = Number(value ?? DEFAULT_SEED);

  return Number.isSafeInteger(seed) && seed >= 0 ? seed : DEFAULT_SEED;
}

function readFilter(value: string | null): FilterId {
  return FILTERS.find(({ id }) => id === value)?.id ?? "all";
}

function sharedGames(seed: number): SharedGame[] {
  return simulateDailyGames(seed, GAME_COUNT).map(
    ({ guesses, isWon }, index) => {
      const rows = rateRows(DAILY_DIFFICULTY, guesses);
      const text = shareText({
        dailyNumber: index + 1,
        maxGuesses: STREAK_MAX_GUESSES,
        guesses,
        rows,
        pegs: PEGS,
        streak: 0,
        url: "",
        network: "x",
      }).trimEnd();

      return {
        number: index + 1,
        isWon,
        guessCount: guesses.length,
        text,
        moonText: withMoons(text, rows, isWon),
      };
    },
  );
}

function matches(game: SharedGame, filterId: FilterId): boolean {
  if (filterId === "all") return true;

  if (filterId === "lost") return !game.isWon;

  if (filterId === "unmarked") return marksIn(game.text).length === 0;

  const filter = FILTERS.find(({ id }) => id === filterId);

  return filter !== undefined && "mark" in filter
    ? game.text.includes(filter.mark)
    : false;
}

// Wins by the guesses they took, from 1 to the daily row limit.
function winsByGuesses(games: readonly SharedGame[]): number[] {
  const wins = Array.from({ length: STREAK_MAX_GUESSES }, () => 0);
  for (const { isWon, guessCount } of games) {
    if (isWon) wins[guessCount - 1]++;
  }

  return wins;
}

export function ShareSimulationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const seed = readSeed(searchParams.get("seed"));
  const filterId = readFilter(searchParams.get("show"));
  const hasMoons = searchParams.get("moons") === "1";
  const hasCounts = searchParams.get("counts") !== "0";
  // Expensive compute: plays and rates 100 games; filtering shouldn't redo it.
  const games = useMemo(() => sharedGames(seed), [seed]);
  const shown = games.filter((game) => matches(game, filterId));
  const wins = winsByGuesses(games);
  const winCount = games.filter(({ isWon }) => isWon).length;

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
          Share simulation
        </h2>
        <p className="text-sm text-subtle">
          {GAME_COUNT} daily games played by a careful player: every guess is a
          random code that fits all the clues so far. Each card is the text it
          would share on X. The URL keeps the seed.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-2">
          Seed
          <input
            type="number"
            min={0}
            value={seed}
            onChange={(event) => update("seed", event.target.value)}
            className="w-28 rounded-md bg-card px-2 py-1 tabular-nums"
          />
        </label>
        <button
          type="button"
          onClick={() => update("seed", String(cryptoRandomInt(2 ** 31)))}
          className="rounded-md bg-secondary px-2.5 py-1 font-semibold"
        >
          Reshuffle
        </button>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={hasMoons}
            onChange={(event) =>
              update("moons", event.target.checked ? "1" : "0")
            }
          />
          Moons (trial: 🌑 over 100 codes, 🌒 11+, 🌓 4+, 🌔 2+, 🌕 1; no 🎯)
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={hasCounts}
            onChange={(event) =>
              update("counts", event.target.checked ? "1" : "0")
            }
          />
          Codes left
        </label>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-md bg-card p-3 text-sm tabular-nums sm:grid-cols-4">
        <div>
          <dt className="text-subtle">Won</dt>
          <dd className="font-semibold">{winCount}</dd>
        </div>
        <div>
          <dt className="text-subtle">Lost</dt>
          <dd className="font-semibold">{GAME_COUNT - winCount}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-subtle">Wins by guesses (1–7)</dt>
          <dd className="font-semibold">{wins.join(" · ")}</dd>
        </div>
      </dl>
      <fieldset className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <legend className="mb-1 font-semibold text-heading">
          Show games with
        </legend>
        {FILTERS.map(({ id, label }) => (
          <label key={id} className="flex items-center gap-1.5">
            <input
              type="radio"
              name="show"
              checked={filterId === id}
              onChange={() => update("show", id)}
            />
            {label}
            <span className="text-subtle tabular-nums">
              ({games.filter((game) => matches(game, id)).length})
            </span>
          </label>
        ))}
      </fieldset>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2">
        {shown.map(({ number, text, moonText }) => {
          const cardText = hasMoons ? moonText : text;

          return (
            <li
              key={number}
              className="rounded-xl border border-border bg-card px-3 py-2.5 text-[15px] leading-snug whitespace-pre-line"
            >
              {hasCounts ? cardText : withoutCounts(cardText)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
