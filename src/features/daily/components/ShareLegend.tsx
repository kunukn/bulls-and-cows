import {
  CIRCLE_SYMBOLS,
  MARK_SYMBOLS,
  SHARE_MARKS,
  type ShareMark,
} from "@/features/daily/share";
import { DAILY_MAX_GUESSES } from "@/features/daily/daily";
import { useTranslation } from "react-i18next";

type ShareLegendProps = {
  // Only these marks; all of them when left out. Circles and counts always.
  marks?: readonly ShareMark[];
  // The rows in the score's example: a post's own, else a usual day's.
  maxGuesses?: number;
};

/*
 * What a shared daily result's symbols mean (0012), in the order a post
 * shows them: the circles and the count on each row, the marks after it,
 * then the score. Symbols come from share.ts, so they match the text.
 */
export function ShareLegend({
  marks = SHARE_MARKS,
  maxGuesses = DAILY_MAX_GUESSES,
}: ShareLegendProps) {
  const { t } = useTranslation();
  const rows = [
    { symbol: CIRCLE_SYMBOLS.bull, meaning: t("game.legendBull") },
    { symbol: CIRCLE_SYMBOLS.cow, meaning: t("game.legendCow") },
    { symbol: CIRCLE_SYMBOLS.miss, meaning: t("daily.shareLegend.miss") },
    // A typical first-row count, to show where the number sits.
    { symbol: "208", meaning: t("daily.shareLegend.codesLeft") },
    ...SHARE_MARKS.filter((mark) => marks.includes(mark)).map((mark) => ({
      symbol: MARK_SYMBOLS[mark],
      meaning: t(`daily.shareLegend.${mark}`),
    })),
    {
      symbol: `4/${maxGuesses}`,
      meaning: t("daily.shareLegend.score"),
    },
  ];

  return (
    <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1">
      {rows.map(({ symbol, meaning }) => (
        <div key={symbol} className="contents">
          <dt className="text-end tabular-nums">{symbol}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
