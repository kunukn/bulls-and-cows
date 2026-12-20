import { getIntlLocale } from "@/i18n/languages";

/*
 * The longest time shown, "999:59". Time away from the page counts, so a
 * board left open for days would otherwise outgrow its column. Only the
 * display is capped: stored times stay exact, so ranking is unaffected.
 */
const MAX_SHOWN_SECONDS = 999 * 60 + 59;

/* 83_400 → "1:23" */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.min(Math.floor(ms / 1000), MAX_SHOWN_SECONDS);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  return `${minutes}:${seconds}`;
}

/* 15_153_000 → "4:12:33" */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(
    2,
    "0",
  );
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  return `${hours}:${minutes}:${seconds}`;
}

/* Day and month in the UI language, e.g. "Nov 18" / "18. Nov.". */
export function formatShortDate(epochMs: number, language: string): string {
  return new Intl.DateTimeFormat(getIntlLocale(language), {
    month: "short",
    day: "numeric",
  }).format(epochMs);
}

/* Medium date in the UI language, e.g. "18 Nov 2026" / "18. Nov. 2026". */
export function formatDate(epochMs: number, language: string): string {
  return new Intl.DateTimeFormat(getIntlLocale(language), {
    dateStyle: "medium",
  }).format(epochMs);
}
