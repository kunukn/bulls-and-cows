/* Typed path constants — avoid magic-string drift across navigate() call sites. */
export const paths = {
  play: "/",
  daily: "/daily",
  highScores: "/highscores",
  /*
   * Unlinked developer pages; /_debug lists the rest. A leading "/_" marks
   * a private page: it is left out of sitemap.xml.
   */
  debug: "/_debug",
  debugBullLines: "/_debug/bull-lines",
  debugShare: "/_debug/share",
  debugShareSimulation: "/_debug/share-simulation",
  debugDailyHistory: "/_debug/daily-history",
  debugStreakRows: "/_debug/streak-rows",
  debugIcons: "/_debug/icons",
} as const;

export type AppPath = (typeof paths)[keyof typeof paths];
