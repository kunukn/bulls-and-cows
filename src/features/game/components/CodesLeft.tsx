import { getIntlLocale } from "@/i18n/languages";
import { cn } from "@/utils/cn";
import { useTranslation } from "react-i18next";

type Props = {
  count: number;
  // The guess ruled nothing out, so the count above it stands.
  isWasted: boolean;
};

/*
 * Codes still possible, in the page margin beside a row of a reviewed
 * practice game (0014). Its row must be `relative`. Only where the margin
 * has room for "32,768": from 600px, the narrowest layout's board is 416px
 * wide, leaving 92px a side. A margin note, so screen readers skip it; the
 * bull's hints say the same during play.
 */
export function CodesLeft({ count, isWasted }: Props) {
  const { i18n } = useTranslation();
  const numberFormat = new Intl.NumberFormat(getIntlLocale(i18n.language));

  return (
    <span
      aria-hidden
      className={cn(
        // One fixed-width column, so the digits line up at the end.
        "pointer-events-none absolute start-full top-1/2 ms-5 hidden w-14 -translate-y-1/2 text-end text-sm whitespace-nowrap tabular-nums min-[37.5rem]:block",
        // A guess that ruled nothing out fades further: "=" for "no change".
        isWasted ? "text-muted-foreground/35" : "text-muted-foreground/70",
      )}
    >
      {isWasted && "= "}
      {numberFormat.format(count)}
    </span>
  );
}
