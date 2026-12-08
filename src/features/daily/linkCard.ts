/*
 * The link card for /daily, the link every shared daily result ends with
 * (0012). vite.config.ts writes it into daily/index.html for crawlers;
 * /_debug/share draws it. English only: crawlers read one fixed page.
 */
export const DAILY_LINK_CARD = {
  title: "Tyr & Ko — Daily Code",
  description: "Today's colour code, the same for everyone. One try a day.",
  // Full-bleed, so the card's own rounding and cropping keep the bull whole.
  imagePath: "/icons/pwa-512x512-maskable.png",
  imageSize: 512,
  imageAlt: "Tyr & Ko logo: a white bull's head on dark navy",
} as const;
