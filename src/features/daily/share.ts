import type { RowRating } from "@/features/game/gameReview";
import type { Feedback } from "@/features/game/logic";

export const SHARE_NETWORKS = ["x", "threads", "bluesky"] as const;

export type ShareNetwork = (typeof SHARE_NETWORKS)[number];

/*
 * The marks that tell a game's story (0012), beside luck on any row: bad
 * luck of two kinds, and the row that left one code.
 */
type StorySymbols = {
  unlucky: string;
  veryUnlucky: string;
  lockedIn: string;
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

// The pins as circles, one per peg; the legend shows them too.
export const CIRCLE_SYMBOLS = { bull: "⚫", cow: "⚪", miss: "◽" } as const;

/*
 * The marks a shared result can carry beside the circles, in the legend's
 * order (ShareLegend), so the two can't drift apart.
 */
export const MARK_SYMBOLS = {
  lucky: "🍀",
  veryLucky: "🌈",
  unlucky: "☔",
  /*
   * ⛈️ needs the emoji selector (U+FE0F) to draw emoji-wide. Current X,
   * Bluesky, iOS and Android keep it; it's rare enough to risk the rest.
   */
  veryUnlucky: "\u26C8\uFE0F",
  lockedIn: "🎯",
  streak: "🔥",
} as const;

export type ShareMark = keyof typeof MARK_SYMBOLS;

export const SHARE_MARKS = Object.keys(MARK_SYMBOLS) as ShareMark[];

/*
 * The marks a shared text shows, in legend order. Matched without the emoji
 * selector, which a pasted text may have lost.
 */
export function marksIn(text: string): ShareMark[] {
  return SHARE_MARKS.filter((mark) =>
    text.includes(MARK_SYMBOLS[mark].replace("\uFE0F", "")),
  );
}

// Emoji are drawn one width apart, so the rows line up as a grid.
const EMOJI_SYMBOLS: ShareSymbols = {
  ...CIRCLE_SYMBOLS,
  streak: MARK_SYMBOLS.streak,
  lucky: MARK_SYMBOLS.lucky,
  veryLucky: MARK_SYMBOLS.veryLucky,
  story: {
    unlucky: MARK_SYMBOLS.unlucky,
    veryUnlucky: MARK_SYMBOLS.veryUnlucky,
    lockedIn: MARK_SYMBOLS.lockedIn,
  },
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
export const LUCKY_MIN_CODES = 5;
export const VERY_LUCKY_MIN_CODES = 25;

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
 * left as few codes as only 1 code in 9 would, 🌈 1 in 50. ☔ when they left
 * as many as only 1 in 5 would, ⛈️ 1 in 5.5. Bad luck can't be held to 1
 * in 9: the largest group of pins usually holds a fifth of the codes or
 * more, so it would almost never show. Not 1 in 4 either: an opener's most
 * common pins leave about a quarter of the codes (312 of 1,296 for four
 * colours), and the likeliest result isn't bad luck. Simulated on Classic,
 * with guesses that fit the clues: a 🍀 in about 1 game in 5, a ☔ in about
 * 1 in 20 (more with a random opener), a ⛈️ in about 1 in 50
 * (/_debug/share-simulation). Before changing a cutoff, measure it with
 * `node docs/research/share-marks.ts`, which reads these exports.
 */
export const LUCKY_ROW_SHARE = 1 / 9;
export const VERY_LUCKY_ROW_SHARE = 1 / 50;
export const UNLUCKY_ROW_SHARE = 1 / 5;
export const VERY_UNLUCKY_ROW_SHARE = 1 / 5.5;

type RowPlace = {
  // Codes possible before the row; Infinity before the first.
  codesBefore: number;
  // A lost game's last row, where no win followed.
  isLastOfLoss: boolean;
};

// The marks after a row that didn't win, in the order they're written.
function storyMarks(
  { atMost, atLeast, codesLeft }: RowRating,
  symbols: ShareSymbols,
  luckyLabel: string,
  { codesBefore, isLastOfLoss }: RowPlace,
): string[] {
  const { story } = symbols;
  if (!story) return [];

  const marks: string[] = [];
  if (atMost <= VERY_LUCKY_ROW_SHARE) {
    marks.push(symbols.veryLucky ?? luckyLabel);
  } else if (atMost <= LUCKY_ROW_SHARE) {
    marks.push(symbols.lucky ?? luckyLabel);
  } else if (atLeast <= VERY_UNLUCKY_ROW_SHARE && codesLeft > 1) {
    marks.push(story.veryUnlucky);
  } else if (atLeast <= UNLUCKY_ROW_SHARE && codesLeft > 1) {
    marks.push(story.unlucky);
  }
  /*
   * Worked down to one code: the win after it is no luck. Only the row that
   * got there; a guess after it that wasn't the code leaves 1 again.
   */
  if (codesLeft === 1 && codesBefore > 1 && !isLastOfLoss) {
    marks.push(story.lockedIn);
  }

  return marks;
}

/*
 * One line per guess: bulls, then cows, then misses. The feedback pegs say
 * how many, not which slot, so the line is sorted the way the board shows
 * them rather than laid out per slot like a Wordle grid. Then the codes left,
 * except on the winning row, where it's always 1; a lucky win gets a clover
 * or a rainbow there instead. Where emoji work, any other row can get a luck
 * mark too. No arrow before the count: these lines have no letters to set
 * their direction, and an arrow wouldn't mirror in Arabic.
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
      ...storyMarks(row, symbols, luckyLabel, {
        codesBefore:
          index === 0 ? Infinity : (rows[index - 1]?.codesLeft ?? Infinity),
        isLastOfLoss: !isWon && index === guesses.length - 1,
      }),
    ].join(" ");
  });

  return [fullHeading, "", ...lines, "", url].join("\n");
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
