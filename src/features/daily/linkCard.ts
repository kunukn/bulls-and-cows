/*
 * The link card for /daily, the link every shared daily result ends with
 * (0012): the square bull logo and a one-line challenge, nothing more.
 * vite.config.ts writes it into daily/index.html for crawlers; /_debug/share
 * draws it. English only: crawlers read one fixed page.
 */
export const DAILY_LINK_CARD = {
  title: "Can you crack today's code?",
  /*
   * For X only (twitter:description): its small card may be dropped without
   * one, and it doesn't show it. Other sites get no description, as theirs
   * would show under the title.
   */
  xDescription: "One colour code a day, the same for everyone.",
  /*
   * A small bull on a full navy square, from `pnpm icons`: X draws the square
   * at a fixed size, so the margin is what keeps the card light.
   */
  imagePath: "/daily-card.png",
  imageSize: 512,
  imageAlt: "Tyr & Ko logo: a white bull's head on dark navy",
} as const;
