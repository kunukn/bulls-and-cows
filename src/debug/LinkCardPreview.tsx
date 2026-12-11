import {
  DAILY_DIFFICULTY,
  dailyNumber,
  SHARE_DAILY_URL,
} from "@/features/daily/daily";
import { shareText } from "@/features/daily/share";
import { rateRows } from "@/features/game/gameReview";
import { scoreGuess, type Color } from "@/features/game/logic";
import type { ReactNode } from "react";

/*
 * Developer section, unlinked: roughly how X draws a shared daily result. The
 * /daily page has no link-card tags, so the link stays a plain link; the
 * homepage's large card it replaced is drawn below for comparison (0012). An
 * approximation from X's layout, not X's own markup: check a real post after
 * deploying. English only (see copilot-instructions.md).
 */

const HOMEPAGE_CARD = {
  title: "Tyr & Ko — Free Colour Code-Breaking Game",
  imagePath: "/social-preview.png",
};

/*
 * Real games, so the story marks (0012) come from the same rating as a
 * shared result: found by simulating Classic games.
 */
const SAMPLE_GAMES: { label: string; secret: Color[]; guesses: Color[][] }[] = [
  {
    label: "Lucky first row (🍀)",
    secret: ["red", "red", "green", "orange"],
    guesses: [
      ["red", "red", "orange", "yellow"],
      ["orange", "red", "orange", "red"],
      ["red", "red", "red", "orange"],
      ["red", "red", "green", "orange"],
    ],
  },
  {
    label: "Very lucky, then locked in (🌈, 🎯)",
    secret: ["red", "red", "yellow", "orange"],
    guesses: [
      ["red", "red", "orange", "yellow"],
      ["red", "orange", "red", "yellow"],
      ["red", "yellow", "orange", "red"],
      ["red", "red", "yellow", "orange"],
    ],
  },
  {
    label: "Bad luck (☔)",
    secret: ["yellow", "purple", "cyan", "red"],
    guesses: [
      ["red", "red", "orange", "yellow"],
      ["green", "cyan", "yellow", "orange"],
      ["yellow", "purple", "red", "cyan"],
      ["yellow", "purple", "cyan", "red"],
    ],
  },
  {
    label: "Very bad luck (⛈️)",
    secret: ["red", "red", "red", "orange"],
    guesses: [
      ["orange", "green", "orange", "purple"],
      ["cyan", "purple", "purple", "red"],
      ["yellow", "cyan", "yellow", "orange"],
      ["green", "red", "yellow", "green"],
      ["red", "red", "red", "orange"],
    ],
  },
];

function sampleText(secret: Color[], guesses: Color[][]): string {
  const rows = guesses.map((pegs) => ({ pegs, ...scoreGuess(secret, pegs) }));

  return shareText({
    dailyNumber: dailyNumber(),
    maxGuesses: 7,
    guesses: rows,
    rows: rateRows(DAILY_DIFFICULTY, rows),
    pegs: 4,
    streak: 5,
    streakLabel: "Streak",
    luckyLabel: "Lucky",
    url: SHARE_DAILY_URL,
    network: "x",
  })
    .replace(SHARE_DAILY_URL, "")
    .trimEnd();
}

const resultText = sampleText(SAMPLE_GAMES[0].secret, SAMPLE_GAMES[0].guesses);

// X shows a link without its scheme and "www.".
const displayUrl = SHARE_DAILY_URL.replace(/^https:\/\/(www\.)?/, "");
const domain = new URL(SHARE_DAILY_URL).hostname.replace(/^www\./, "");

function Post({ children }: { children: ReactNode }) {
  return (
    <article className="flex max-w-xl flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <p className="text-sm font-bold text-heading">
        Player <span className="font-normal text-subtle">@player · 3h</span>
      </p>
      {children}
    </article>
  );
}

function ResultText({ children }: { children?: ReactNode }) {
  return (
    <p className="text-[15px] leading-snug whitespace-pre-line">
      {resultText}
      {children}
    </p>
  );
}

function LargeCard() {
  return (
    <div className="flex flex-col gap-1">
      <div className="relative overflow-hidden rounded-2xl border border-border">
        <img
          src={HOMEPAGE_CARD.imagePath}
          alt=""
          className="aspect-[1.91/1] w-full object-cover"
        />
        <span className="absolute start-3 bottom-3 rounded bg-black/75 px-1.5 text-[13px] text-white">
          {HOMEPAGE_CARD.title}
        </span>
      </div>
      <span className="text-[13px] text-subtle">From {domain}</span>
    </div>
  );
}

export function LinkCardPreview() {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-bold text-heading">Shared result on X</h3>
        <p className="text-sm text-subtle">
          Roughly how a shared result looks on X. The live site drops the card
          only after a deploy; X caches old cards for about a week.
        </p>
      </div>
      <h4 className="text-sm font-semibold text-heading">
        Now: /daily, plain link
      </h4>
      <Post>
        <ResultText>
          {"\n\n"}
          <span className="text-sky-500">{displayUrl}</span>
        </ResultText>
      </Post>
      <h4 className="text-sm font-semibold text-heading">
        Before: homepage large card
      </h4>
      <Post>
        <ResultText />
        <LargeCard />
      </Post>
      <h4 className="text-sm font-semibold text-heading">Story marks</h4>
      {SAMPLE_GAMES.map(({ label, secret, guesses }) => (
        <Post key={label}>
          <p className="text-[13px] text-subtle">{label}</p>
          <p className="text-[15px] leading-snug whitespace-pre-line">
            {sampleText(secret, guesses)}
          </p>
        </Post>
      ))}
    </section>
  );
}
