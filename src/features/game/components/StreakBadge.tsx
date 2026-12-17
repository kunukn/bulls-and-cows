import { useGameSelector } from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import {
  LONG_STREAK_CAP_WINS,
  STREAK_CAP_WINS,
} from "@/features/game/streakRows";
import { statsKey, useHighScores } from "@/features/highscores/store";
import { getIntlLocale } from "@/i18n/languages";
import { cn } from "@/utils/cn";
import { Flame } from "lucide-react";
import { useTranslation } from "react-i18next";

/*
 * The streak Streak challenge counts on this level and mode, so the next cap
 * can be seen coming (0019). Turns the streak colour once rows are capped,
 * and fills at two capped rows, as the daily header's flame does. A number
 * and a flame, so no words to translate beyond the screen-reader label.
 */
export function StreakBadge() {
  const { t, i18n } = useTranslation();
  const isStreakRowsEnabled = useSettings((state) => state.isStreakRowsEnabled);
  const difficulty = useGameSelector((snapshot) => snapshot.context.difficulty);
  const isSwapMode = useGameSelector((snapshot) => snapshot.context.isSwapMode);
  const streak = useHighScores(
    (state) => state[statsKey(isSwapMode)][difficulty].currentStreak,
  );
  if (!isStreakRowsEnabled || streak === 0) return null;

  const isCapping = streak >= STREAK_CAP_WINS;
  const isLongStreak = streak >= LONG_STREAK_CAP_WINS;

  return (
    <span
      title={t("daily.streak")}
      className={cn(
        "flex items-center gap-1 font-semibold tabular-nums",
        isCapping && "text-streak",
      )}
    >
      <Flame
        aria-hidden
        className={cn("size-4", isLongStreak && "fill-current")}
      />
      <span className="sr-only">{t("daily.streak")}</span>
      {new Intl.NumberFormat(getIntlLocale(i18n.language)).format(streak)}
    </span>
  );
}
