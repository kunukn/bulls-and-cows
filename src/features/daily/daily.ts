import {
  generateSecret,
  type Color,
  type Difficulty,
  type RandomInt,
} from "@/features/game/logic";
import type { GameEvent, GameInput } from "@/features/game/machine";

/* The daily code always plays by one difficulty's rules (0012). */
export const DAILY_DIFFICULTY: Difficulty = "classic6";

/*
 * A day's rows with no streak, as many as practice Classic: a first day, or
 * the day after a loss or a missed day. The default, so the app says nothing
 * of it; fewer rows always come with the reason (0012).
 */
export const DAILY_MAX_GUESSES = 8;

/* A streak, from one win, takes a row away: a real test with one try (0012). */
export const STREAK_MAX_GUESSES = 7;

/*
 * This many daily codes won in a row, up to yesterday, take a second row
 * away: a challenge for the few who keep a long streak (0012).
 */
export const LONG_STREAK_FROM_DAYS = 10;
export const LONG_STREAK_MAX_GUESSES = 6;

/*
 * The rows of a saved board or result that doesn't say: every daily code had
 * 7 before the rows followed the streak. Never change it with the rules.
 */
export const UNRECORDED_MAX_GUESSES = 7;

/* Rows for a day dealt after the given streak of wins (0012). */
export function dailyMaxGuesses(streakBefore: number): number {
  if (streakBefore === 0) return DAILY_MAX_GUESSES;

  return streakBefore >= LONG_STREAK_FROM_DAYS
    ? LONG_STREAK_MAX_GUESSES
    : STREAK_MAX_GUESSES;
}

/* Whether a saved or imported daily board or result has a row count the rules deal. */
export function isDailyRowCount(value: unknown): value is number {
  return (
    value === DAILY_MAX_GUESSES ||
    value === STREAK_MAX_GUESSES ||
    value === LONG_STREAK_MAX_GUESSES
  );
}

/*
 * Where a shared result links, whichever site it was played on: the main
 * site, never a mirror or an embed's own address (0012). The query is a
 * one-off cache-bust: X cached /daily's old promo card by its exact URL and
 * kept showing it after the page dropped its card tags. The app ignores it.
 */
export const SHARE_DAILY_URL = "https://www.tyrko.app/daily?share";

const MS_PER_DAY = 86_400_000;

/*
 * Daily #1, as a local calendar date. Every player counts from the same
 * date, so the number names the same code everywhere. Moving it renumbers
 * every day and changes each day's code.
 */
const FIRST_DAY = { year: 2026, monthIndex: 10, day: 23 };

/*
 * The calendar date as UTC midnight, which makes the gap between two dates a
 * whole number of days. Local midnights don't: a daylight-saving day is 23 or
 * 25 hours long.
 */
function calendarDay(year: number, monthIndex: number, day: number): number {
  return Date.UTC(year, monthIndex, day) / MS_PER_DAY;
}

/* Which daily code a moment belongs to; it changes at local midnight. */
export function dailyNumber(now = new Date()): number {
  const today = calendarDay(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDay = calendarDay(
    FIRST_DAY.year,
    FIRST_DAY.monthIndex,
    FIRST_DAY.day,
  );

  return today - firstDay + 1;
}

/* Local midnight that starts the given daily's day, for showing its date. */
export function dailyDate(number: number): Date {
  return new Date(
    FIRST_DAY.year,
    FIRST_DAY.monthIndex,
    FIRST_DAY.day + number - 1,
  );
}

export function msUntilNextDaily(now = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );

  return nextMidnight.getTime() - now.getTime();
}

/*
 * mulberry32: a small seeded generator, so the same seed gives the same
 * draws on every device. Not for secrets — anyone can replay it.
 */
export function seededRandomInt(seed: number): RandomInt {
  let state = seed >>> 0;

  return (max) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    const fraction = ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;

    return Math.floor(fraction * max);
  };
}

/*
 * What the game machine needs to deal the given day's code. The rows are
 * fixed here, at the deal, so a result arriving mid-game can't change them;
 * loadDailyGame deals them again while nothing has been guessed.
 */
export function dailyGameInput(
  number: number,
  maxGuesses = DAILY_MAX_GUESSES,
): Required<Omit<GameInput, "practiceMaxGuesses">> {
  return {
    difficulty: DAILY_DIFFICULTY,
    randomInt: seededRandomInt(number),
    dailyNumber: number,
    dailyMaxGuesses: maxGuesses,
    // The same code for everyone, so it never swaps (0013).
    isSwapMode: false,
  };
}

/* Asks a daily game to move on to the given day; the machine decides. */
export function nextDailyEvent(
  number: number,
  maxGuesses = DAILY_MAX_GUESSES,
): Extract<GameEvent, { type: "NEXT_DAILY" }> {
  return {
    type: "NEXT_DAILY",
    dailyNumber: number,
    randomInt: seededRandomInt(number),
    maxGuesses,
  };
}

/*
 * The code for a day: the same for every player. It follows from the day
 * number, the generator above, and `generateSecret` with Classic's palette;
 * changing any of them changes codes players are comparing, so
 * daily.test.ts pins a few days.
 */
export function dailySecret(number: number): Color[] {
  return generateSecret(DAILY_DIFFICULTY, seededRandomInt(number));
}
