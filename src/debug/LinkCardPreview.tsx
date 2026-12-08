import { dailyNumber, SHARE_DAILY_URL } from "@/features/daily/daily";
import { DAILY_LINK_CARD } from "@/features/daily/linkCard";
import { shareText } from "@/features/daily/share";
import type { ReactNode } from "react";

/*
 * Developer section, unlinked: roughly how X draws a shared daily result,
 * with the /daily card built into daily/index.html next to the homepage's
 * large card it replaced (0012). An approximation from X's layout, not X's
 * own markup: check a real post after deploying. English only (see
 * copilot-instructions.md).
 */

const HOMEPAGE_CARD = {
  title: "Tyr & Ko — Free Colour Code-Breaking Game",
  imagePath: "/social-preview.png",
};

// X drops the link from the post when it draws a card for it.
const postText = shareText({
  dailyNumber: dailyNumber(),
  maxGuesses: 7,
  guesses: [
    { black: 0, white: 1 },
    { black: 1, white: 1 },
    { black: 2, white: 1 },
    { black: 4, white: 0 },
  ],
  codesLeft: [256, 31, 3, 1],
  pegs: 4,
  streak: 5,
  streakLabel: "Streak",
  luckyLabel: "Lucky",
  url: SHARE_DAILY_URL,
  network: "x",
})
  .replace(SHARE_DAILY_URL, "")
  .trimEnd();

const domain = new URL(SHARE_DAILY_URL).hostname.replace(/^www\./, "");

function Post({ children }: { children: ReactNode }) {
  return (
    <article className="flex max-w-xl flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <p className="text-sm font-bold text-heading">
        Player <span className="font-normal text-subtle">@player · 3h</span>
      </p>
      <p className="text-[15px] leading-snug whitespace-pre-line">{postText}</p>
      {children}
    </article>
  );
}

function SmallCard() {
  return (
    <div className="flex overflow-hidden rounded-2xl border border-border">
      <img
        src={DAILY_LINK_CARD.imagePath}
        alt={DAILY_LINK_CARD.imageAlt}
        className="size-32 shrink-0 border-e border-border object-cover"
      />
      <div className="flex min-w-0 flex-col justify-center gap-0.5 px-3 text-[15px]">
        <span className="text-subtle">{domain}</span>
        <span className="truncate">{DAILY_LINK_CARD.title}</span>
        <span className="line-clamp-2 text-subtle">
          {DAILY_LINK_CARD.description}
        </span>
      </div>
    </div>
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
        <h3 className="text-lg font-bold text-heading">Link card on X</h3>
        <p className="text-sm text-subtle">
          Roughly how a shared result looks on X. The live site shows the new
          card only after a deploy; X caches old cards for about a week.
        </p>
      </div>
      <h4 className="text-sm font-semibold text-heading">
        Now: /daily, small card
      </h4>
      <Post>
        <SmallCard />
      </Post>
      <h4 className="text-sm font-semibold text-heading">
        Before: homepage large card
      </h4>
      <Post>
        <LargeCard />
      </Post>
    </section>
  );
}
