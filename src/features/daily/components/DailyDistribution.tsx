import { useSettings } from "@/features/game/store/settings";
import { getIntlLocale } from "@/i18n/languages";
import { cn } from "@/utils/cn";
import { useTranslation } from "react-i18next";

type Props = {
  /* Wins per guess count: index 0 is a win on the first guess. */
  distribution: number[];
  /* The guess count to make stand out: the win on the board, or today's. */
  highlightedGuesses: number | null;
};

/* Column chart of wins by guess count; one count can stand out (0012). */
export function DailyDistribution({ distribution, highlightedGuesses }: Props) {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const numberFormat = new Intl.NumberFormat(getIntlLocale(i18n.language));
  const mostWins = Math.max(...distribution, 1);
  const caption = t("daily.distribution");

  return (
    <figure className="flex w-full flex-col gap-1">
      <figcaption
        className={isMinimalText ? "sr-only" : "text-xs text-muted-foreground"}
      >
        {caption}
      </figcaption>
      <ol
        aria-label={caption}
        title={isMinimalText ? caption : undefined}
        className="flex h-12 items-stretch"
      >
        {distribution.map((wins, index) => {
          const guesses = index + 1;
          const isHighlighted = guesses === highlightedGuesses;
          const reading = `${numberFormat.format(guesses)}: ${numberFormat.format(wins)}`;

          return (
            <li
              key={index}
              title={reading}
              className="flex flex-1 flex-col justify-end gap-0.5"
            >
              <span className="sr-only">{reading}</span>
              {/* An empty column keeps a sliver, so the row reads as a baseline. */}
              <span
                aria-hidden
                style={{ height: `${(wins / mostWins) * 100}%` }}
                className={cn(
                  "mx-1 min-h-0.5 rounded-t-sm",
                  isHighlighted ? "bg-foreground" : "bg-faint",
                )}
              />
              <span
                aria-hidden
                className={cn(
                  "text-[0.625rem] leading-none tabular-nums",
                  isHighlighted
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {numberFormat.format(guesses)}
              </span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
