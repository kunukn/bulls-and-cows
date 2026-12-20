import { paths } from "@/app/paths";
import {
  useGameActorRef,
  useGameSelector,
} from "@/features/game/machine-context";
import {
  countVerdicts,
  GUESS_VERDICTS,
  type GameReview,
} from "@/features/game/gameReview";
import { elapsedMs, maxGuessesFor } from "@/features/game/machine";
import { newGameEvent } from "@/features/game/newGame";
import { useSettings } from "@/features/game/store/settings";
import { useGameReview } from "@/features/game/useGameReview";
import {
  VERDICT_LABEL_KEYS,
  VerdictMark,
} from "@/features/game/components/VerdictMark";
import { getIntlLocale } from "@/i18n/languages";
import {
  boardKey,
  qualifies,
  useHighScores,
} from "@/features/highscores/store";
import { ACTION_BUTTON_CLASS } from "@/components/actionButton";
import { cn } from "@/utils/cn";
import { formatDuration } from "@/utils/format";
import { CircleCheck, RotateCcw, Save, Trophy, UserRound } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

/* Sizes the name field as well as limiting it, so the field shows its limit. */
const NAME_MAX_LENGTH = 24;

/*
 * Focus the name field on a win only where typing needs no on-screen
 * keyboard. On touch screens the keyboard would cover the result, and iOS
 * Safari draws the caret of a field focused by code where the field was
 * before the keyboard scrolled the sticky dock, until the player taps it.
 */
function shouldAutoFocusName() {
  return !window.matchMedia("(pointer: coarse)").matches;
}

type OutcomeMessageProps = {
  isWon: boolean;
  /* Lost with guesses left, i.e. the player gave up. */
  hasGivenUp: boolean;
  guesses: number;
  elapsedMs: number;
  isMinimalText: boolean;
};

/* Win/loss line; minimal text keeps the full sentence for screen readers. */
export function OutcomeMessage({
  isWon,
  hasGivenUp,
  guesses,
  elapsedMs,
  isMinimalText,
}: OutcomeMessageProps) {
  const { t } = useTranslation();

  if (!isWon) {
    const message = hasGivenUp ? t("result.gaveUp") : t("result.lost");
    if (!isMinimalText)
      return <p className="text-lg font-semibold">{message}</p>;

    // The revealed secret already shows the loss; announce it only.
    return <p className="sr-only">{message}</p>;
  }

  const time = formatDuration(elapsedMs);
  const message = t("result.won", { count: guesses, time });

  return (
    <p className="flex items-center gap-2 text-lg font-semibold">
      <Trophy className="size-5 shrink-0 text-warning" />
      {isMinimalText ? (
        <>
          <span aria-hidden className="tabular-nums">
            {guesses} · {time}
          </span>
          <span className="sr-only">{message}</span>
        </>
      ) : (
        message
      )}
    </p>
  );
}

type ReviewSummaryProps = {
  review: GameReview;
  isMinimalText: boolean;
};

/*
 * How many guesses got each game review mark (0014), on any screen width.
 * Each item names its mark, so the line is also the board marks' legend.
 */
function ReviewSummary({ review, isMinimalText }: ReviewSummaryProps) {
  const { t, i18n } = useTranslation();
  const counts = countVerdicts(review);
  const numberFormat = new Intl.NumberFormat(getIntlLocale(i18n.language));
  const shown = GUESS_VERDICTS.filter((verdict) => counts[verdict] > 0);

  if (shown.length === 0) return null;

  return (
    <ul
      aria-label={t("common.gameReview")}
      className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground"
    >
      {shown.map((verdict) => (
        <li key={verdict} className="flex items-center gap-1.5">
          <VerdictMark verdict={verdict} />
          <span className={isMinimalText ? "sr-only" : undefined}>
            {t(VERDICT_LABEL_KEYS[verdict])}
          </span>
          <span className="font-semibold text-foreground tabular-nums">
            {numberFormat.format(counts[verdict])}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ResultPanel() {
  const { t } = useTranslation();
  const actor = useGameActorRef();
  const navigate = useNavigate();
  const isWon = useGameSelector((snapshot) => snapshot.matches("won"));
  const context = useGameSelector((snapshot) => snapshot.context);
  const entries = useHighScores(
    (state) => state[boardKey(context.isSwapMode)][context.difficulty],
  );
  const lastName = useHighScores((state) => state.lastName);
  const addEntry = useHighScores((state) => state.addEntry);
  const forgetLastName = useHighScores((state) => state.forgetLastName);
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const isHighScoresEnabled = useSettings((state) => state.isHighScoresEnabled);
  const review = useGameReview();
  const [name, setName] = useState(lastName);
  /*
   * Saving records the score at once, but the route changes a frame later.
   * Until then the panel stays as it was submitted, not in its saved look.
   */
  const [isLeaving, setIsLeaving] = useState(false);

  const run = {
    guesses: context.guesses.length,
    elapsedMs: elapsedMs(context),
  };
  const isRecorded = entries.some((entry) => entry.id === context.startedAt);
  const canRecord =
    isLeaving ||
    (isHighScoresEnabled && isWon && !isRecorded && qualifies(entries, run));
  // Icon-only buttons keep their name for screen readers and as a tooltip.
  const labelClass = isMinimalText ? "sr-only" : undefined;
  /*
   * A name in the field looks like a score about to be kept, so starting
   * over then says what it costs. An empty field promises nothing (0010).
   */
  const isNameUnsaved = canRecord && name.trim() !== "";
  const newGameLabel = isNameUnsaved
    ? t("result.playWithoutSaving")
    : t("result.newGame");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setIsLeaving(true);
    addEntry(
      context.difficulty,
      { id: context.startedAt, name: trimmedName, ...run },
      context.isSwapMode,
    );
    const mode = context.isSwapMode ? "&mode=swap" : "";
    navigate(`${paths.highScores}?difficulty=${context.difficulty}${mode}`);
  }

  function handleNewGame() {
    // Moving on with the field emptied also drops the suggested name (0010).
    if (canRecord && !isNameUnsaved) {
      forgetLastName();
    }
    actor.send(newGameEvent(actor.getSnapshot().context.difficulty));
  }

  return (
    <section
      aria-live="polite"
      className="flex flex-col items-center gap-3 rounded-2xl bg-card p-4 text-center"
    >
      <OutcomeMessage
        isWon={isWon}
        hasGivenUp={!isWon && run.guesses < maxGuessesFor(context)}
        guesses={run.guesses}
        elapsedMs={run.elapsedMs}
        isMinimalText={isMinimalText}
      />
      {review && (
        <ReviewSummary review={review} isMinimalText={isMinimalText} />
      )}

      {canRecord && (
        <form
          onSubmit={handleSubmit}
          className="flex w-full items-center justify-center gap-2"
        >
          {isMinimalText && (
            <UserRound
              aria-hidden
              className="size-5 shrink-0 text-muted-foreground"
            />
          )}
          <label htmlFor="highscore-name" className="sr-only">
            {t("result.yourName")}
          </label>
          <input
            id="highscore-name"
            name="name"
            required
            size={NAME_MAX_LENGTH}
            maxLength={NAME_MAX_LENGTH}
            // oxlint-disable-next-line jsx-a11y/autocomplete-valid -- `nickname` is a valid HTML token; the rule's list lacks it
            autoComplete="nickname"
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- focus follows the player's own winning move, so it isn't a surprise
            autoFocus={shouldAutoFocusName()}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={isMinimalText ? undefined : t("result.yourName")}
            // As tall as Save score beside it (ACTION_BUTTON_CLASS).
            className="h-11 min-w-0 rounded-lg bg-background px-3 py-2 text-foreground ring-1 ring-control outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            title={isMinimalText ? t("result.save") : undefined}
            className={cn(
              ACTION_BUTTON_CLASS,
              "shrink-0 bg-amber-500 px-4 py-2 font-semibold text-slate-900 hover:bg-amber-400",
            )}
          >
            {isMinimalText && <Save aria-hidden className="size-5" />}
            <span className={labelClass}>{t("result.save")}</span>
          </button>
        </form>
      )}
      {isRecorded && !isLeaving && (
        <p className="text-sm text-success">
          {isMinimalText && <CircleCheck aria-hidden className="size-5" />}
          <span className={labelClass}>{t("result.saved")}</span>
        </p>
      )}

      <button
        type="button"
        onClick={handleNewGame}
        title={isMinimalText ? newGameLabel : undefined}
        className={cn(
          // Both looks keep the shared height, so typing a name moves nothing.
          ACTION_BUTTON_CLASS,
          isNameUnsaved
            ? "px-3 py-2 text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            : "bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-500",
        )}
      >
        {isMinimalText && <RotateCcw aria-hidden className="size-5" />}
        <span className={labelClass}>{newGameLabel}</span>
      </button>
    </section>
  );
}
