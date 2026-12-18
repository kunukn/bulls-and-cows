# 0014 — A finished practice game can be reviewed

- **Updated:** 2026-12-10

## Context

The pins say what each guess earned, but not whether it was a good guess. Players want to know where their play went wrong, and the usual mistake is a guess that ignores what earlier pins already proved. A daily result's share gives the number of codes still possible after each guess (0012), but a finished practice board said nothing about how the game went.

## Decision

With **Game review** switched on in Settings, a finished practice game (won, lost or given up) marks every guess by how it used the clues before it, sums the marks up under the result, and, where the screen is wide enough, shows how many codes were still possible after each guess.

- **Three marks, judged by the choice, not the luck.** Each is known before the pins come back, so a lucky or unlucky answer never changes it:
  - **Fit your clues** (filled dot): the guess fit every earlier clue, so it could have been the code. The winning guess always fits.
  - **Missed a clue** (ring): it broke an earlier clue, so it couldn't be the code, but it still ruled codes out.
  - **Nothing new** (cross): it ruled no code out. Its count repeats the one above.
- **Shape first, colour second.** Dot, ring and cross carry the meaning; teal, amber and rose back them up. Red and green alone are the most common colour-blind confusion (0004). The marks sit in each row's padding before its number, so they fit a 320px screen, and they read on every board theme (0007).
- **A summary line in the result panel,** on every screen width: each mark with its name and how many guesses got it (`● Fit your clues 4  ✕ Nothing new 1`). It doubles as the marks' legend. Minimal text keeps only marks and numbers.
- **Codes left in the margin, where there's room.** From a 600px-wide viewport, the page margin beside the board shows every code the level allows beside the secret row (24 on Easy 4, 360 on Easy, 256 on Classic 4, 1,296 on Classic, 2,401 on Classic 7, 4,096 on Classic 8, 32,768 on Hard), then the count after each guess, right-aligned in one column. A guess that ruled nothing out shows `= 60`, fainter. The winning row has no count: the one code left is the one it played. Narrower screens leave the counts out rather than squeeze them onto the board.
- **Quiet.** Small marks, muted text close to the page background. Screen readers get each row's mark as words; the margin counts are skipped, as the bull's hints give the count during play.
- **Off by default.** Marks and numbers beside the board are a lot for a casual player to take in. The switch sits near the bottom of Settings.
- **Practice only, never during play.** The daily code shows the same board to everyone, and its share carries the counts (0012). During play the marks would be hints on every row, which the bull offers only when asked (0011).

## Alternatives considered

- **Grading against the best possible guess** ("perfect play"). Needs a search for the best split; on Hard, from 32,768 codes, only a sample is practical, so "perfect" would be an estimate. It can also feel harsh: strong players sometimes play a guess that can't win, to learn more.
- **Grading by how much the guess narrowed the codes.** Depends on which pins came back, so it rewards luck: a careful guess can get a dull answer.
- **Colour dots only** (green, yellow, red). Clear to most players, but red and green are what colour-blind players confuse.
- **On for every player.** Discoverable, but new players see unexplained marks and numbers beside every finished game.
- **A button in the result panel to show the review.** Asks each game, but crowds the panel that holds the name prompt.
- **Codes left inside the board**, between the pegs and the pins. On Hard at 320px there's no room, a number beside the pins reads like a pin count, and each board theme would need its own colour.
- **A chart of the counts in the result panel.** Fits any width, but loses the line from each number to its row.
- **A 768px threshold for the counts.** Clear of every layout, but hides them on large phones in landscape and small tablets, where 600px already fits Hard's widest number.

## Consequences

- `reviewGame` in `src/features/game/gameReview.ts` works out the marks and counts; the counts come from `countCodesLeft` in `src/features/game/logic.ts`. The daily share counts the same codes in `rateRows` (same file as `reviewGame`), which also rates each row's luck (0012); a test keeps the two counts equal. On Hard it filters 32,768 codes, so `useGameReview` works it out once per finished game and the board and result panel share it.
- The margin counts are positioned from each row (`CodesLeft.tsx`), so they stay level with it and mirror into the left margin in Arabic. If the widest board grows, recheck the 600px threshold against "32,768".
- The switch is `isGameReviewEnabled` in the settings store. `e2e/game.spec.ts` checks the review stays hidden until it's switched on, then shows the marks and summary at any width and the counts only from 600px; `e2e/daily.spec.ts` checks the daily board has none, even switched on.
