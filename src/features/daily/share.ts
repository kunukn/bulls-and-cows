import { rateGame, type RowRating } from "@/features/game/gameReview";
import type { Feedback } from "@/features/game/logic";

export const SHARE_NETWORKS = ["x", "threads", "bluesky"] as const;

export type ShareNetwork = (typeof SHARE_NETWORKS)[number];

/*
 * The marks that tell a game's story (0012): luck and bad luck on any row,
 * the row that left one code, and the skill and luck line under the rows.
 */
type StorySymbols = {
  unlucky: string;
  lockedIn: string;
  skill: string;
  luck: string;
};

/*
 * `streak` goes before the days won in a row; `lucky` and `veryLucky` mark
 * a lucky row. Null writes the translated word instead. Without `story`, only
 * a winning row gets a mark.
 */
type ShareSymbols = {
  bull: string;
  cow: string;
  miss: string;
  streak: string | null;
  lucky: string | null;
  veryLucky: string | null;
  story: StorySymbols | null;
};

// Emoji are drawn one width apart, so the rows line up as a grid.
const EMOJI_SYMBOLS: ShareSymbols = {
  bull: "⚫",
  cow: "⚪",
  miss: "◽",
  streak: "🔥",
  lucky: "🍀",
  veryLucky: "🦄",
  story: { unlucky: "🧱", lockedIn: "🎯", skill: "🧠", luck: "🎲" },
};

/*
 * Threads' compose link turns every emoji into "�" (0012). These text
 * shapes come through, and are one width in its font so the rows still line
 * up; the dotted and small circles aren't. No story: its marks are emoji.
 */
const TEXT_SYMBOLS: ShareSymbols = {
  bull: "●",
  cow: "◎",
  miss: "○",
  streak: null,
  lucky: null,
  veryLucky: null,
  story: null,
};

const NETWORK_SYMBOLS: Partial<Record<ShareNetwork, ShareSymbols>> = {
  threads: TEXT_SYMBOLS,
};

/*
 * The search term that opens every shared result, as "Wordle" did (0012).
 * One lowercase word like the domain: "Tyr & Ko" splits into two short
 * words in a search.
 */
const SHARE_NAME = "tyrko";

export type ShareInput = {
  dailyNumber: number;
  maxGuesses: number;
  /*
   * Feedback only, never the pegs: a shared result mustn't give the code
   * away (0012).
   */
  guesses: readonly Feedback[];
  // How each guess went, from rateRows: one per guess.
  rows: readonly RowRating[];
  pegs: number;
  // Days won in a row; added to the first line from SHARED_STREAK_MIN_DAYS.
  streak: number;
  // The translated word for it, e.g. "Streak", where emoji can't go.
  streakLabel: string;
  /*
   * The translated word for a lucky win of either kind, e.g. "Lucky", where
   * emoji can't go.
   */
  luckyLabel: string;
  url: string;
  // The site the text is for; left out for the share sheet and clipboard.
  network?: ShareNetwork;
};

/*
 * A streak of 1 is just today's win, which the score already shows; next to
 * "2/7", "🔥1" reads like a count of games (0012).
 */
const SHARED_STREAK_MIN_DAYS = 2;

/*
 * Codes still fitting the pins before the winning guess (0012). From 5 its
 * chance was 1 in 5 or worse, about 1 win in 9; from 25, 1 in 25 or worse,
 * about 1 win in 50.
 */
const LUCKY_MIN_CODES = 5;
const VERY_LUCKY_MIN_CODES = 25;

/*
 * The mark after a winning row, or null when the win was worked out. Every
 * code fits before the first guess, so a win there is very lucky.
 */
function luckMark(
  codesBefore: number,
  symbols: ShareSymbols,
  luckyLabel: string,
): string | null {
  if (codesBefore >= VERY_LUCKY_MIN_CODES)
    return symbols.veryLucky ?? luckyLabel;

  if (codesBefore >= LUCKY_MIN_CODES) return symbols.lucky ?? luckyLabel;

  return null;
}

/*
 * A row before the win is as rare as the win marks above: 🍀 when its pins
 * left as few codes as only 1 code in 9 would, 🦄 1 in 50. 🧱 when they left
 * as many as only 1 in 4 would. Bad luck can't be as rare: the largest group
 * of pins usually holds a fifth of the codes or more, so 1 in 9 would almost
 * never show. With these, about 1 game in 4 has a 🍀 and about 1 in 4 a 🧱,
 * when guesses fit the clues (simulated on Classic).
 */
const LUCKY_ROW_SHARE = 1 / 9;
const VERY_LUCKY_ROW_SHARE = 1 / 50;
const UNLUCKY_ROW_SHARE = 1 / 4;

// The marks after a row that didn't win, in the order they're written.
function storyMarks(
  { atMost, atLeast, codesLeft }: RowRating,
  symbols: ShareSymbols,
  luckyLabel: string,
): string[] {
  const { story } = symbols;
  if (!story) return [];

  const marks: string[] = [];
  if (atMost <= VERY_LUCKY_ROW_SHARE) {
    marks.push(symbols.veryLucky ?? luckyLabel);
  } else if (atMost <= LUCKY_ROW_SHARE) {
    marks.push(symbols.lucky ?? luckyLabel);
  } else if (atLeast <= UNLUCKY_ROW_SHARE && codesLeft > 1) {
    marks.push(story.unlucky);
  }
  // Worked down to one code: the win after it is no luck.
  if (codesLeft === 1) marks.push(story.lockedIn);

  return marks;
}

/*
 * One line per guess: bulls, then cows, then misses. The feedback pegs say
 * how many, not which slot, so the line is sorted the way the board shows
 * them rather than laid out per slot like a Wordle grid. Then the codes left,
 * except on the winning row, where it's always 1; a lucky win gets a clover
 * or a unicorn there instead. Where emoji work, any other row can get a luck
 * mark too, and a skill and luck line follows the rows. No arrow before the
 * count: these lines have no letters to set their direction, and an arrow
 * wouldn't mirror in Arabic.
 */
export function shareText({
  dailyNumber,
  maxGuesses,
  guesses,
  rows,
  pegs,
  streak,
  streakLabel,
  luckyLabel,
  url,
  network,
}: ShareInput): string {
  const symbols = (network && NETWORK_SYMBOLS[network]) ?? EMOJI_SYMBOLS;
  const { bull, cow, miss } = symbols;
  const streakText = `${symbols.streak ?? `${streakLabel} `}${streak}`;
  const isWon = guesses.at(-1)?.black === pegs;
  // "X" for a loss, as in other daily games; a loss has no guess count.
  const score = `${isWon ? guesses.length : "X"}/${maxGuesses}`;
  /*
   * The same in every language, with plain digits: a translated line or
   * "1,234" would split the search for a day's results.
   */
  const heading = `${SHARE_NAME} ${dailyNumber} ${score}`;
  const fullHeading =
    streak >= SHARED_STREAK_MIN_DAYS ? `${heading} · ${streakText}` : heading;
  const lines = guesses.map(({ black, white }, index) => {
    const circles =
      bull.repeat(black) +
      cow.repeat(white) +
      miss.repeat(pegs - black - white);
    if (black === pegs) {
      const before = index === 0 ? Infinity : (rows[index - 1]?.codesLeft ?? 0);
      const mark = luckMark(before, symbols, luckyLabel);

      return mark === null ? circles : `${circles} ${mark}`;
    }

    const row = rows.at(index);
    if (!row) return circles;

    return [
      circles,
      row.codesLeft,
      ...storyMarks(row, symbols, luckyLabel),
    ].join(" ");
  });
  const scoreLines =
    symbols.story && rows.length > 0 ? [storyLine(rows, symbols.story)] : [];

  return [fullHeading, "", ...lines, ...scoreLines, "", url].join("\n");
}

/*
 * Skill and luck out of 100, under the rows: `🧠 94 · 🎲 88`. Luck is left
 * out when no row had any (every row started from a single code).
 */
function storyLine(rows: readonly RowRating[], story: StorySymbols): string {
  const { skill, luck } = rateGame(rows);
  const skillText = `${story.skill} ${skill}`;

  return luck === null ? skillText : `${skillText} · ${story.luck} ${luck}`;
}

/* Each site's documented "compose a post" link; the player still confirms. */
const COMPOSE_URLS: Record<ShareNetwork, string> = {
  x: "https://x.com/intent/post",
  threads: "https://www.threads.com/intent/post",
  bluesky: "https://bsky.app/intent/compose",
};

/*
 * A link that opens the site's post box with the whole result filled in.
 * encodeURIComponent, not URLSearchParams: the latter writes spaces as "+",
 * which not every site's composer turns back into a space.
 */
export function composeUrl(network: ShareNetwork, text: string): string {
  return `${COMPOSE_URLS[network]}?text=${encodeURIComponent(text)}`;
}
