import type { DailySummary } from "@/features/daily/store";
import { useSettings } from "@/features/game/store/settings";
import { getIntlLocale } from "@/i18n/languages";
import {
  Award,
  CalendarCheck,
  Flame,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";

type StatProps = {
  label: string;
  value: string;
  icon: LucideIcon;
  isMinimalText: boolean;
};

/* One number with its name; minimal text swaps the name for an icon. */
function Stat({ label, value, icon: Icon, isMinimalText }: StatProps) {
  return (
    // Reversed for the eye, number first; justify-end keeps the numbers level.
    <div className="flex flex-col-reverse items-center justify-end gap-0.5">
      <dt
        title={isMinimalText ? label : undefined}
        className="text-xs leading-tight text-balance text-muted-foreground"
      >
        {isMinimalText && <Icon aria-hidden className="size-4" />}
        <span className={isMinimalText ? "sr-only" : undefined}>{label}</span>
      </dt>
      <dd className="text-xl leading-tight font-semibold tabular-nums">
        {value}
      </dd>
    </div>
  );
}

type Props = {
  summary: DailySummary;
  /* Practice stats count games, not days (0016). */
  playedIcon?: LucideIcon;
};

/* Played, win rate, streak and best streak, side by side (0012). */
export function DailyStats({ summary, playedIcon = CalendarCheck }: Props) {
  const { t, i18n } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const locale = getIntlLocale(i18n.language);
  const numberFormat = new Intl.NumberFormat(locale);
  const percentFormat = new Intl.NumberFormat(locale, { style: "percent" });
  const winRate = summary.played === 0 ? 0 : summary.won / summary.played;

  return (
    <dl className="grid w-full grid-cols-4 gap-2 text-center">
      <Stat
        label={t("daily.played")}
        value={numberFormat.format(summary.played)}
        icon={playedIcon}
        isMinimalText={isMinimalText}
      />
      <Stat
        label={t("daily.winRate")}
        value={percentFormat.format(winRate)}
        icon={Trophy}
        isMinimalText={isMinimalText}
      />
      <Stat
        label={t("daily.streak")}
        value={numberFormat.format(summary.currentStreak)}
        icon={Flame}
        isMinimalText={isMinimalText}
      />
      <Stat
        label={t("daily.bestStreak")}
        value={numberFormat.format(summary.bestStreak)}
        icon={Award}
        isMinimalText={isMinimalText}
      />
    </dl>
  );
}
