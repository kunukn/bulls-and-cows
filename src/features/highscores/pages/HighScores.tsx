import { paths } from "@/app/paths";
import { DifficultyPicker } from "@/components/DifficultyPicker";
import { useShownDailyResults } from "@/features/daily/store";
import {
  DIFFICULTY_KEYS,
  isDifficulty,
  type Difficulty,
} from "@/features/game/logic";
import {
  useGameActorRef,
  useGameSelector,
} from "@/features/game/machine-context";
import { newGameEvent } from "@/features/game/newGame";
import { useSettings } from "@/features/game/store/settings";
import { ACTION_BUTTON_CLASS } from "@/components/actionButton";
import { DailyDistribution } from "@/features/daily/components/DailyDistribution";
import { DailyStats } from "@/features/daily/components/DailyStats";
import { cn } from "@/utils/cn";
import { formatDate, formatDuration } from "@/utils/format";
import {
  CalendarDays,
  Clock,
  Gamepad2,
  RotateCcw,
  Rows4,
  Trash2,
  Trophy,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router";
import { DailyHistory } from "../components/DailyHistory";
import { HeaderLabel } from "../components/HeaderLabel";
import { StatsTransfer, type FootStatus } from "../components/StatsTransfer";
import { boardKey, hasPracticeData, statsKey, useHighScores } from "../store";

const BOARD_MODES = ["normal", "swap"] as const;

type BoardMode = (typeof BOARD_MODES)[number];

/* Practice games rank on the high score lists; daily codes keep a history. */
const SCORE_VIEWS = ["practice", "daily"] as const;

type ScoreView = (typeof SCORE_VIEWS)[number];

const VIEW_ICONS: Record<ScoreView, LucideIcon> = {
  practice: Trophy,
  daily: CalendarDays,
};

// New game and Play take turns in one place, so they share one look.
const PLAY_CTA_CLASS = cn(
  ACTION_BUTTON_CLASS,
  "self-center bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-500",
);

/* The top 10 lists for practice games, per difficulty and game type. */
function PracticeScores() {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const fallback = useSettings((state) => state.difficulty);
  const param = searchParams.get("difficulty") ?? "";
  const difficulty = isDifficulty(param) ? param : fallback;
  const mode: BoardMode =
    searchParams.get("mode") === "swap" ? "swap" : "normal";
  const entries = useHighScores(
    (state) => state[boardKey(mode === "swap")][difficulty],
  );
  const stats = useHighScores(
    (state) => state[statsKey(mode === "swap")][difficulty],
  );
  const isSwapEnabled = useSettings((state) => state.isSwapEnabled);
  const hasSwapScores = useHighScores((state) =>
    DIFFICULTY_KEYS.some((key) => state.swapScores[key].length > 0),
  );
  // Swap-mode lists only matter to players who use it, or did (0013).
  const isModePickerShown = isSwapEnabled || hasSwapScores || mode === "swap";
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const actor = useGameActorRef();
  const navigate = useNavigate();
  /*
   * Offer a new game only once the current one is over, so the CTA can never
   * throw away a game in progress; until then the CTA is Play, which resumes it.
   */
  const isGameOver = useGameSelector(
    (snapshot) => snapshot.matches("won") || snapshot.matches("lost"),
  );
  // A score's id is its game's start time, so this marks the run just saved.
  const currentGameId = useGameSelector(
    (snapshot) => snapshot.context.startedAt,
  );
  // The win on the board stands out in the chart, as today's does (0012).
  const wonGuesses = useGameSelector((snapshot) =>
    snapshot.matches("won") &&
    snapshot.context.difficulty === difficulty &&
    snapshot.context.isSwapMode === (mode === "swap")
      ? snapshot.context.guesses.length
      : null,
  );

  function showBoard(next: { difficulty?: Difficulty; mode?: BoardMode }) {
    const nextMode = next.mode ?? mode;
    setSearchParams(
      {
        difficulty: next.difficulty ?? difficulty,
        ...(nextMode === "swap" && { mode: nextMode }),
      },
      { replace: true },
    );
  }

  function handlePlayAgain() {
    actor.send(newGameEvent(actor.getSnapshot().context.difficulty));
    navigate(paths.play);
  }

  return (
    <>
      <DifficultyPicker
        name="highscore-difficulty"
        legend={t("highScores.showFor")}
        value={difficulty}
        onChange={(next) => showBoard({ difficulty: next })}
      />
      {isModePickerShown && (
        <fieldset>
          <legend className="sr-only">{t("highScores.modeLegend")}</legend>
          {/* Native radio group as a segmented control, like SettingsSheet. */}
          <div className="flex rounded-lg bg-background p-1 ring-1 ring-border">
            {BOARD_MODES.map((option) => (
              <label
                key={option}
                className="flex-1 cursor-pointer rounded-md px-2 py-1.5 text-center text-sm font-medium text-subtle transition-colors ring-inset has-checked:bg-selected has-checked:text-selected-foreground has-checked:ring-2 has-checked:ring-selected-ring has-focus-visible:outline-2 has-focus-visible:outline-ring"
              >
                <input
                  type="radio"
                  name="highscore-mode"
                  value={option}
                  checked={mode === option}
                  onChange={() => showBoard({ mode: option })}
                  className="sr-only"
                />
                {t(`highScores.modes.${option}`)}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {/* All zeros say nothing, as on the daily list. */}
      {stats.played > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl bg-card p-3 text-center">
          <DailyStats summary={stats} playedIcon={Gamepad2} />
          <DailyDistribution
            distribution={stats.distribution}
            highlightedGuesses={wonGuesses}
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
                label={t("highScores.name")}
                icon={UserRound}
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
            <th scope="col" className="hidden px-3 py-2 text-end sm:table-cell">
              <HeaderLabel
                label={t("highScores.date")}
                icon={CalendarDays}
                isMinimalText={isMinimalText}
              />
            </th>
          </tr>
        </thead>
        <tbody>
          {/*
           * The empty state is a row of the same table, so the card keeps
           * the height and headings of a one-entry board.
           */}
          {entries.length === 0 && (
            <tr className="border-t border-secondary">
              <td
                colSpan={5}
                className="px-3 py-2 text-center text-muted-foreground"
              >
                {/* size-5 matches text-sm's 20px line, so the row height holds. */}
                {isMinimalText && (
                  <Trophy
                    aria-hidden
                    className="mx-auto block size-5 text-faint"
                  />
                )}
                <span className={isMinimalText ? "sr-only" : undefined}>
                  {t("highScores.empty")}
                </span>
              </td>
            </tr>
          )}
          {entries.map((entry, index) => (
            <tr
              key={entry.id}
              aria-current={entry.id === currentGameId ? "true" : undefined}
              className="border-t border-secondary aria-current:bg-warning/15"
            >
              <td className="px-3 py-2 text-muted-foreground tabular-nums">
                {index + 1}
              </td>
              <td className="px-3 py-2 font-medium wrap-anywhere">
                {entry.name}
              </td>
              <td className="px-3 py-2 text-end tabular-nums">
                {entry.guesses}
              </td>
              <td className="px-3 py-2 text-end font-mono tabular-nums">
                {formatDuration(entry.elapsedMs)}
              </td>
              <td className="hidden px-3 py-2 text-end whitespace-nowrap text-muted-foreground sm:table-cell">
                {formatDate(entry.achievedAt, i18n.language)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {isGameOver ? (
        <button
          type="button"
          onClick={handlePlayAgain}
          title={isMinimalText ? t("result.newGame") : undefined}
          className={PLAY_CTA_CLASS}
        >
          {isMinimalText && <RotateCcw aria-hidden className="size-5" />}
          <span className={isMinimalText ? "sr-only" : undefined}>
            {t("result.newGame")}
          </span>
        </button>
      ) : (
        <Link
          to={paths.play}
          title={isMinimalText ? t("nav.play") : undefined}
          className={PLAY_CTA_CLASS}
        >
          {isMinimalText && <Gamepad2 aria-hidden className="size-5" />}
          <span className={isMinimalText ? "sr-only" : undefined}>
            {t("nav.play")}
          </span>
        </Link>
      )}
    </>
  );
}

export function HighScores() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const view: ScoreView =
    searchParams.get("view") === "daily" ? "daily" : "practice";
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const isDailyEnabled = useSettings((state) => state.isDailyEnabled);
  const hasDailyResults = Object.keys(useShownDailyResults()).length > 0;
  // The daily list only matters to players who play the daily code, or did.
  const isViewPickerShown =
    isDailyEnabled || hasDailyResults || view === "daily";
  const [footStatus, setFootStatus] = useState<FootStatus>(null);
  const importButton = useRef<HTMLButtonElement>(null);
  const labels: Record<ScoreView, string> = {
    practice: t("highScores.title"),
    daily: t("daily.title"),
  };

  // Keeps the difficulty and game type, so coming back shows the same list.
  function showView(next: ScoreView) {
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        if (next === "daily") params.set("view", next);
        else params.delete("view");

        return params;
      },
      { replace: true },
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/*
       * The active trophy tab already says where you are, and so does the
       * view picker's first choice. min-h-9 matches DailyLink's height on
       * Play so the difficulty picker doesn't jump between pages.
       */}
      <h2
        className={
          isMinimalText || isViewPickerShown
            ? "sr-only"
            : "flex min-h-9 items-center text-xl font-bold"
        }
      >
        {t("highScores.title")}
      </h2>
      {isViewPickerShown && (
        <fieldset>
          <legend className="sr-only">{t("highScores.viewLegend")}</legend>
          {/* Native radio group; 36px tall, the heading's and DailyLink's height. */}
          <div className="flex rounded-lg bg-card p-1">
            {SCORE_VIEWS.map((option) => {
              const Icon = VIEW_ICONS[option];

              return (
                <label
                  key={option}
                  title={isMinimalText ? labels[option] : undefined}
                  className="flex flex-1 cursor-pointer items-center justify-center rounded-md px-2 py-1 text-center text-sm font-medium text-subtle transition-colors ring-inset has-checked:bg-selected has-checked:text-selected-foreground has-checked:ring-2 has-checked:ring-selected-ring has-focus-visible:outline-2 has-focus-visible:outline-ring"
                >
                  <input
                    type="radio"
                    name="highscore-view"
                    value={option}
                    checked={view === option}
                    onChange={() => showView(option)}
                    className="sr-only"
                  />
                  {isMinimalText && <Icon aria-hidden className="size-5" />}
                  <span className={isMinimalText ? "sr-only" : undefined}>
                    {labels[option]}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {view === "daily" ? <DailyHistory /> : <PracticeScores />}
      {/* Quiet tools at the foot: few players need them. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <StatsTransfer
          status={footStatus}
          onStatusChange={setFootStatus}
          importRef={importButton}
        />
        {/* Clearing belongs to the high score lists, not the daily list (0012). */}
        {view === "practice" && (
          <ClearScoresButton
            onCleared={() => {
              setFootStatus("cleared");
              // Clear removes itself; keep keyboard focus in the same row.
              importButton.current?.focus();
            }}
          />
        )}
      </div>
    </div>
  );
}

type ClearScoresButtonProps = {
  onCleared: () => void;
};

/* Wipes every practice list and its stats, after asking (0016). */
function ClearScoresButton({ onCleared }: ClearScoresButtonProps) {
  const { t } = useTranslation();
  const clear = useHighScores((state) => state.clear);
  const hasScores = useHighScores(hasPracticeData);
  const isMinimalText = useSettings((state) => state.isMinimalText);

  // Nothing to clear, so no button to press (0016).
  if (!hasScores) return null;

  function handleClear() {
    if (!window.confirm(t("highScores.clearConfirm"))) return;

    clear();
    onCleared();
  }

  return (
    <button
      type="button"
      onClick={handleClear}
      title={isMinimalText ? t("highScores.clear") : undefined}
      className={cn(
        "ms-auto text-sm text-muted-foreground underline-offset-2 hover:text-destructive",
        isMinimalText ? "rounded-md p-2" : "hover:underline",
      )}
    >
      {isMinimalText && <Trash2 aria-hidden className="size-5" />}
      <span className={isMinimalText ? "sr-only" : undefined}>
        {t("highScores.clear")}
      </span>
    </button>
  );
}
