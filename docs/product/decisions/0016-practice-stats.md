# 0016 — Practice games keep stats beside the high scores

- **Updated:** 2026-12-12

## Context

The high score lists keep only the ten best wins per difficulty, and only those a player saved under a name. Losses, give-ups and wins outside the top ten leave no trace, so a practice player can't see how often they win or how their games usually go. The daily code already shows those numbers (0012).

## Decision

Every finished practice game counts towards stats for its difficulty and game type, shown above that high score list.

- **What counts.** A win, a loss on the last row, and a give-up (Reveal code) all count as played; a give-up is a loss, as on the daily code. A game left unfinished by New game or a difficulty change never finishes, so it doesn't count.
- **What shows.** The daily code's row of numbers and chart: played, win rate, streak, best streak and wins by number of guesses. A streak is wins in a row; any loss starts it over. A game just won stands out in the chart, as today's win does on the daily list. In minimal text, Played shows a game controller instead of the daily calendar.
- **Per list.** Each difficulty has its own stats, and swap mode keeps its own apart, like its high score lists (0013).
- **Whatever the High scores switch says.** The switch only silences the name prompt (0010); stats ask nothing of the player, so they are always kept.
- **Hidden while empty.** A list with no finished games shows no stats, as on the daily list.
- **Clear all scores clears them too.** One button wipes the lists and the stats for every difficulty, and its question says so. It shows only when there's something to clear: a listed run or a counted game, swap mode's included. Once cleared it goes away, so the status line beside Export and Import says "Scores cleared" and keyboard focus moves to Import, in the same row.

## Alternatives considered

- **Keep a list of every game and work the stats out from it,** as the daily code does. A streak could never disagree with the games behind it, but practice games have no daily limit, so the list would grow without end in browser storage. Running totals stay the same size forever.
- **Leave give-ups out.** Kinder to a win rate, but a player could give up on any game going badly and keep a perfect record.
- **Count a game left unfinished as a loss.** Strict, but switching difficulty or game type mid-game would cost a loss.
- **Keep stats only while the High scores switch is on.** "Off means off", but games played while it was off would be lost for good, and the switch exists to stop a prompt, not to stop counting.
- **Stats that can't be cleared,** like the daily code's. Clear all scores would then leave numbers behind that read like scores.
- **A separate button to clear the stats.** More control, but a second destructive button on a short page.
- **Average guesses and best time instead of the streaks.** Say more about skill, but need their own component and words in every language; the daily row reads the same way on both lists.

## Consequences

- The stats are running totals (`stats` and `swapStats` in `src/features/highscores/store.ts`), so a change to what counts applies only to games finished after it.
- The practice game's save subscription reports every change of a finished game, so each game is counted once by its `finishedAt` (`lastRecordedId`). Clearing keeps that id, so the finished game still on screen doesn't count again.
- The row and chart are the daily components (`DailyStats`, `DailyDistribution`), so a change to them shows on both lists.
- Guarded by the practice stats tests in `src/features/highscores/store.test.ts` and the practice stats test in `e2e/game.spec.ts`.
