import { paths } from "@/app/paths";
import {
  DAILY_DIFFICULTY,
  dailyMaxGuesses,
  dailyNumber,
  msUntilNextDaily,
  nextDailyEvent,
  SHARE_DAILY_URL,
} from "@/features/daily/daily";
import { BlueskyIcon } from "@/components/icons/BlueskyIcon";
import { ThreadsIcon } from "@/components/icons/ThreadsIcon";
import { XIcon } from "@/components/icons/XIcon";
import {
  composeUrl,
  marksIn,
  shareText,
  type ShareInput,
  type ShareNetwork,
} from "@/features/daily/share";
import { ShareLegend } from "./ShareLegend";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  streakBefore,
  summarize,
  useShownDailyResults,
  type DailyResults,
} from "@/features/daily/store";
import { DailyDistribution } from "./DailyDistribution";
import { DailyStats } from "./DailyStats";
import { OutcomeMessage } from "@/features/game/components/ResultPanel";
import { rateRows } from "@/features/game/gameReview";
import { DIFFICULTIES } from "@/features/game/logic";
import { elapsedMs, maxGuessesFor } from "@/features/game/machine";
import {
  useGameActorRef,
  useGameSelector,
} from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { ACTION_BUTTON_CLASS } from "@/components/actionButton";
import { cn } from "@/utils/cn";
import { formatCountdown } from "@/utils/format";
import {
  CalendarDays,
  Check,
  CircleHelp,
  Gamepad2,
  Hourglass,
  Rows3,
  Share2,
} from "lucide-react";
import { useEffect, useMemo, useState, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

const SECONDARY_BUTTON_CLASS = cn(
  ACTION_BUTTON_CLASS,
  "bg-secondary px-3 py-2 text-sm font-semibold text-foreground hover:bg-control",
);

// How long the button reads "Copied" before it goes back to "Share".
const COPIED_MS = 2000;

type ShareButtonProps = {
  text: string;
  isMinimalText: boolean;
};

/*
 * The device's share sheet where there is one (phones, most desktops), the
 * clipboard otherwise. Hidden when the browser offers neither, e.g. on a
 * page served over plain http.
 */
function ShareButton({ text, isMinimalText }: ShareButtonProps) {
  const { t } = useTranslation();
  const [isCopied, setCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;

    const id = setTimeout(() => setCopied(false), COPIED_MS);

    return () => clearTimeout(id);
  }, [isCopied]);

  if (!("share" in navigator) && !("clipboard" in navigator)) return null;

  async function handleShare() {
    if ("share" in navigator) {
      try {
        await navigator.share({ text });

        return;
      } catch (error) {
        // The player closed the share sheet; that's an answer, not a failure.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // The clipboard was refused too; there's nowhere left to put the text.
    }
  }

  const label = isCopied ? t("daily.copied") : t("daily.share");
  const Icon = isCopied ? Check : Share2;

  return (
    <>
      <button
        type="button"
        onClick={() => void handleShare()}
        title={isMinimalText ? label : undefined}
        className={SECONDARY_BUTTON_CLASS}
      >
        {isMinimalText && <Icon aria-hidden className="size-5" />}
        <span className={isMinimalText ? "sr-only" : undefined}>{label}</span>
      </button>
      <span aria-live="polite" className="sr-only">
        {isCopied ? t("daily.copied") : ""}
      </span>
    </>
  );
}

/*
 * The player's post before it goes out, and what its marks mean (0012):
 * the text first shows in the share sheet, with nothing to explain it.
 * Only the marks this post shows; How it works lists them all.
 */
function ShareHelp({ text, maxGuesses }: { text: string; maxGuesses: number }) {
  const { t } = useTranslation();
  const label = t("daily.shareLegend.button");

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={label}
          title={label}
          className="text-subtle hover:text-foreground"
        >
          <CircleHelp className="size-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={16}
        className="max-h-(--radix-popover-content-available-height) w-80 max-w-[calc(100vw-2rem)] gap-3 overflow-y-auto p-4 text-start"
      >
        <PopoverHeader>
          <PopoverTitle className="text-base font-semibold">
            {t("daily.shareLegend.yourPost")}
          </PopoverTitle>
        </PopoverHeader>
        {/* "auto": the post reads left to right, as its "tyrko" sets it. */}
        <p
          dir="auto"
          className="rounded-md bg-secondary px-3 py-2 leading-snug whitespace-pre-line"
        >
          {text}
        </p>
        <ShareLegend marks={marksIn(text)} maxGuesses={maxGuesses} />
      </PopoverContent>
    </Popover>
  );
}

type PostSite = {
  network: ShareNetwork;
  // Brand names stay as they are in every language.
  name: string;
  icon: ComponentType<{ className?: string }>;
};

const POST_SITES: PostSite[] = [
  { network: "x", name: "X", icon: XIcon },
  { network: "threads", name: "Threads", icon: ThreadsIcon },
  { network: "bluesky", name: "Bluesky", icon: BlueskyIcon },
];

type PostLinksProps = {
  // Each site gets its own text: Threads can't take emoji (0012).
  shareInput: ShareInput;
  isMinimalText: boolean;
};

/*
 * One tap to a filled-in post on the sites players share to most (0012).
 * Plain links, so they work without a share sheet or clipboard, and open the
 * site's app on phones where it's installed.
 */
function PostLinks({ shareInput, isMinimalText }: PostLinksProps) {
  const { t } = useTranslation();

  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {POST_SITES.map(({ network, name, icon: Icon }) => {
        const label = t("daily.postOn", { network: name });

        return (
          <a
            key={network}
            href={composeUrl(network, shareText({ ...shareInput, network }))}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title={isMinimalText ? label : undefined}
            className={SECONDARY_BUTTON_CLASS}
          >
            <Icon className="size-4 shrink-0" />
            <span className={isMinimalText ? "sr-only" : undefined}>
              {name}
            </span>
          </a>
        );
      })}
    </div>
  );
}

type NextDailyCountdownProps = {
  now: Date;
};

/* Time left until the next code, from a clock the panel ticks every second. */
export function NextDailyCountdown({ now }: NextDailyCountdownProps) {
  const { t } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const countdown = formatCountdown(msUntilNextDaily(now));

  return (
    <p
      role="timer"
      title={isMinimalText ? t("daily.nextIn", { time: countdown }) : undefined}
      className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums"
    >
      {isMinimalText ? (
        <>
          <Hourglass aria-hidden className="size-4" />
          <span aria-hidden>{countdown}</span>
          <span className="sr-only">
            {t("daily.nextIn", { time: countdown })}
          </span>
        </>
      ) : (
        t("daily.nextIn", { time: countdown })
      )}
    </p>
  );
}

type PlayTodayButtonProps = {
  onClick: () => void;
};

/* Leads a finished day's panel once the next code is out (0012). */
export function PlayTodayButton({ onClick }: PlayTodayButtonProps) {
  const { t } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);

  return (
    <button
      type="button"
      onClick={onClick}
      title={isMinimalText ? t("daily.playToday") : undefined}
      className={cn(
        ACTION_BUTTON_CLASS,
        "w-full bg-emerald-600 px-4 py-3 text-base font-semibold text-white hover:bg-emerald-500",
      )}
    >
      {isMinimalText && <CalendarDays aria-hidden className="size-5" />}
      <span className={isMinimalText ? "sr-only" : undefined}>
        {t("daily.playToday")}
      </span>
    </button>
  );
}

export function PracticeLink() {
  const { t } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);

  return (
    <Link
      to={paths.play}
      title={isMinimalText ? t("daily.practice") : undefined}
      className={SECONDARY_BUTTON_CLASS}
    >
      {isMinimalText && <Gamepad2 aria-hidden className="size-5" />}
      <span className={isMinimalText ? "sr-only" : undefined}>
        {t("daily.practice")}
      </span>
    </Link>
  );
}

/* Shown in place of the palette once the daily game is over (0012). */
/*
 * A loss on a streak's board ends the streak, so the next code has all its
 * rows again, and the finished day says so. Nothing warns of fewer rows
 * after a win: the day itself gives the reason (0012).
 */
export function NextRowsNote({
  results,
  day,
  maxGuesses,
}: {
  results: DailyResults;
  day: number;
  // The finished day's rows.
  maxGuesses: number;
}) {
  const { t } = useTranslation();
  const nextMaxGuesses = dailyMaxGuesses(streakBefore(results, day + 1));
  if (nextMaxGuesses <= maxGuesses) return null;

  return (
    <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
      <Rows3 aria-hidden className="size-4 shrink-0" />
      {t("daily.rowsBack", { rows: nextMaxGuesses })}
    </p>
  );
}

export function DailyResultPanel() {
  const actor = useGameActorRef();
  const isWon = useGameSelector((snapshot) => snapshot.matches("won"));
  const context = useGameSelector((snapshot) => snapshot.context);
  const results = useShownDailyResults();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const [now, setNow] = useState(() => new Date());
  /*
   * Expensive compute: scores each guess against every code still possible
   * before it, and the panel re-renders every second for the countdown.
   */
  const rows = useMemo(
    () => rateRows(DAILY_DIFFICULTY, context.guesses),
    [context.guesses],
  );

  // Drives the countdown, and notices midnight while the panel is open.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);

    return () => clearInterval(id);
  }, []);

  const today = dailyNumber(now);
  const isNextReady =
    context.dailyNumber !== null && today > context.dailyNumber;
  const summary = summarize(results, today);
  const sharedDay = context.dailyNumber ?? today;
  /*
   * The streak as it stood on the shared day: a board left open past the
   * next midnight would otherwise share a streak broken since.
   */
  const sharedStreak = summarize(results, sharedDay).currentStreak;
  const guesses = context.guesses.length;
  const maxGuesses = maxGuessesFor(context);
  const { pegs } = DIFFICULTIES[DAILY_DIFFICULTY];
  const shareInput: ShareInput = {
    dailyNumber: sharedDay,
    maxGuesses,
    guesses: context.guesses,
    rows,
    pegs,
    streak: sharedStreak,
    url: SHARE_DAILY_URL,
  };

  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl bg-card p-4 text-center">
      {/* Only the outcome is announced; the countdown would talk every second. */}
      <div aria-live="polite">
        <OutcomeMessage
          isWon={isWon}
          hasGivenUp={!isWon && guesses < maxGuesses}
          guesses={guesses}
          elapsedMs={elapsedMs(context)}
          isMinimalText={isMinimalText}
        />
      </div>

      <NextRowsNote results={results} day={sharedDay} maxGuesses={maxGuesses} />

      {/*
       * Once the next code is out, playing it is the next step, so it leads
       * the panel; sharing the finished day stays one tap away below (0012).
       */}
      {isNextReady && (
        <PlayTodayButton
          onClick={() =>
            actor.send(
              nextDailyEvent(
                today,
                dailyMaxGuesses(streakBefore(results, today)),
              ),
            )
          }
        />
      )}

      <DailyStats summary={summary} />

      <DailyDistribution
        distribution={summary.distribution}
        highlightedGuesses={isWon ? guesses : null}
      />

      <PostLinks shareInput={shareInput} isMinimalText={isMinimalText} />

      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        {!isNextReady && <NextDailyCountdown now={now} />}
        <div className="ms-auto flex items-center gap-2">
          <ShareHelp
            text={shareText({ ...shareInput, url: "" }).trimEnd()}
            maxGuesses={maxGuesses}
          />
          <ShareButton
            text={shareText(shareInput)}
            isMinimalText={isMinimalText}
          />
          <PracticeLink />
        </div>
      </div>
    </section>
  );
}
