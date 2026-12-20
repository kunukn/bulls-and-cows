import { DAILY_MAX_GUESSES } from "@/features/daily/daily";
import { useIsStreakDay } from "@/features/daily/store";
import { DIFFICULTIES } from "@/features/game/logic";
import { maxGuessesFor } from "@/features/game/machine";
import {
  useGameActorRef,
  useGameSelector,
} from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { useGameSounds } from "@/features/game/useGameSounds";
import { useGameReview } from "@/features/game/useGameReview";
import { useHasNewHint } from "@/features/game/useHasNewHint";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/cn";
import { GuessRow } from "./GuessRow";
import { PluggedRow } from "./PluggedRow";
import { SecretTray } from "./SecretTray";
import { useActiveRow } from "./useActiveRow";

// Without repeats (Easy), the start hint is where the player learns the rule.
const START_HINT_KEYS = {
  repeats: { manual: "game.startHint", auto: "game.startHintAuto" },
  distinct: {
    manual: "game.startHintDistinct",
    auto: "game.startHintDistinctAuto",
  },
} as const;

/* Classic's rows: the most that fit the big: step on a portrait iPad Air. */
const SHORT_BOARD_MAX_ROWS = 8;

/* The rows a board would have without a streak's caps. */
function uncappedRowCount({
  isPractice,
  isCapped,
  maxGuesses,
  rowCount,
}: {
  isPractice: boolean;
  isCapped: boolean;
  maxGuesses: number;
  rowCount: number;
}): number {
  if (!isCapped) return rowCount;

  return isPractice ? maxGuesses : DAILY_MAX_GUESSES;
}

export function Board() {
  const { t } = useTranslation();
  const actor = useGameActorRef();
  useGameSounds();
  const {
    difficulty,
    guesses,
    current,
    secret,
    target,
    dailyNumber,
    dailyMaxGuesses,
    practiceMaxGuesses,
  } = useGameSelector((snapshot) => snapshot.context);
  const isPlaying = useGameSelector((snapshot) => snapshot.matches("playing"));
  const isWon = useGameSelector((snapshot) => snapshot.matches("won"));
  const { pegs, allowRepeats, maxGuesses } = DIFFICULTIES[difficulty];
  // A finished board saved under a higher row limit keeps all its rows.
  const rowCount = Math.max(
    maxGuessesFor({
      difficulty,
      dailyNumber,
      dailyMaxGuesses,
      practiceMaxGuesses,
    }),
    guesses.length,
  );
  /*
   * A streak's daily code, or a practice game capped by Streak challenge,
   * has fewer rows: the missing ones stay on the board, capped, so the
   * board keeps its height and shows what was taken away (0012, 0019).
   */
  const isStreakDay = useIsStreakDay(dailyNumber);
  const pluggedRowCount = Math.max(
    uncappedRowCount({
      isPractice: dailyNumber === null,
      isCapped: practiceMaxGuesses !== null || isStreakDay,
      maxGuesses,
      rowCount,
    }) - rowCount,
    0,
  );
  const activeRowRef = useActiveRow(guesses.length);
  const boardTheme = useSettings((state) => state.boardTheme);
  const isHintsEnabled = useSettings((state) => state.isHintsEnabled);
  const isAutoSubmit = useSettings((state) => state.isAutoSubmit);
  const isMinimalText = useSettings((state) => state.isMinimalText);
  // Until the first guess is scored, say what to do: nothing else on the board does.
  const hasStartHint = isPlaying && guesses.length === 0;
  const startHintKey =
    START_HINT_KEYS[allowRepeats ? "repeats" : "distinct"][
      isAutoSubmit ? "auto" : "manual"
    ];
  const hasShieldBull = isPlaying && isHintsEnabled;
  // The daily bull never reads the clues (0012), so it has no news to flag.
  const isDaily = dailyNumber !== null;
  const hasNewHint = useHasNewHint(hasShieldBull && !isDaily);
  const review = useGameReview();

  return (
    <section
      aria-label={t("game.board")}
      data-board-theme={boardTheme}
      // Raises the height the big: step needs (index.css).
      data-tall-board={
        rowCount + pluggedRowCount > SHORT_BOARD_MAX_ROWS || undefined
      }
      className="rounded-2xl p-3 shadow-lg shadow-board-drop board-surface"
    >
      <SecretTray
        pegs={pegs}
        secret={secret}
        isPlaying={isPlaying}
        hasShieldBull={hasShieldBull}
        hasNewHint={hasNewHint}
        isDaily={isDaily}
        codesLeft={review?.start}
      />
      {/*
       * Hidden (not removed) after the first guess so the rows don't shift up.
       * Minimal text drops it outright; the ? button still explains the rules.
       */}
      {!isMinimalText && (
        <p
          className={cn(
            "mb-2 text-center text-xs leading-none text-board-label",
            !hasStartHint && "invisible",
          )}
        >
          {t(startHintKey, { count: pegs })}
        </p>
      )}
      <ol className="flex flex-col gap-1">
        {Array.from({ length: rowCount }, (_, index) => {
          const guess = guesses[index];
          const isActive = isPlaying && index === guesses.length;

          return (
            <GuessRow
              key={index}
              ref={isActive ? activeRowRef : undefined}
              rowNumber={index + 1}
              pegs={
                guess?.pegs ?? (isActive ? current : Array(pegs).fill(null))
              }
              guess={guess}
              isActive={isActive}
              isJustScored={index === guesses.length - 1}
              isWinning={isWon && index === guesses.length - 1}
              target={target}
              onSelectSlot={(slot) =>
                actor.send({ type: "SELECT_SLOT", index: slot })
              }
              onClearSlot={(slot) =>
                actor.send({ type: "CLEAR_SLOT", index: slot })
              }
              review={review?.rows[index]}
            />
          );
        })}
        {Array.from({ length: pluggedRowCount }, (_, index) => (
          <PluggedRow
            key={index}
            rowNumber={rowCount + index + 1}
            pegs={pegs}
          />
        ))}
      </ol>
    </section>
  );
}
