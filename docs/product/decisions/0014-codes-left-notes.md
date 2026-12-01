# 0014 — A finished practice board notes the codes left beside each row

- **Updated:** 2026-12-01

## Context

The pins say what each guess earned, but not how much it told the player. A daily result's share already gives the number of codes still possible after each guess (0012), and players read it to see which guess did the work. A finished practice board shows the guesses but no way to see how the game went.

## Decision

Once a practice game is over (won, lost or given up), the page margin beside the board shows how many codes still fit the pins: every code the level allows beside the secret row (360 on Easy, 1,296 on Classic, 2,401 on Classic+, 32,768 on Hard), then the count after each guess.

- **A wasted guess is marked.** A guess that ruled no code out, such as one the earlier pins already excluded, repeats the count above it. It shows as `= 60` and is fainter still, so the column shows both how fast the player closed in and where they stalled.
- **The winning row has no note.** The one code left is the one it played, which its pins already say. A lost game's last row keeps its note: the code was among them.
- **Only where the margin has room**, from a 600px-wide viewport. Below that, the narrowest layout has no room for "32,768" beside the board, so the notes are left out rather than squeezed onto the board. Nothing about play depends on them.
- **Subtle and aligned.** Small, muted text in the page colours, close to the background, right-aligned in one column like any list of numbers: margin notes, not part of the board, so the board themes (0007) don't touch them. Screen readers skip them; the bull's hints (0011) give the count during play.
- **Not on the daily code.** Its share carries the same counts (0012), and the board stays the same for everyone.
- **Never during play.** The count would be a hint on every row, which the bull offers only when asked (0011).

## Alternatives considered

- **Numbers inside the board**, between the pegs and the pins. Works on phones, but on Hard at 320px there's no room, a number beside the pins reads like a pin count, and each board theme would need its own colour.
- **A chart of the counts in the result panel.** Fits any width, but loses the line from each number to its row, which is what shows where the game stalled.
- **A 768px threshold.** Clear of every layout, but hides the notes on large phones in landscape and small tablets, where 600px already fits Hard's widest number with room to spare.
- **Text a shade darker than the background.** The page is dark, so that would be invisible; the notes stay readable at low contrast instead.
- **Plain numbers without a wasted-guess mark.** Simpler, but a repeated number is easy to miss at low contrast, and spotting wasted guesses is most of what the column teaches.

## Consequences

- The counts come from `countCodesLeft` in `src/features/game/logic.ts`, shared with the daily share; the notes, wasted marks and the winning row's gap from `codesLeftNotes` in `src/features/game/codesLeft.ts`. Hard filters 32,768 codes once per finished game.
- The notes sit outside the board, positioned from each row (`CodesLeft.tsx`), so they stay level with their row and mirror into the left margin in Arabic. If the layout's widest board grows, recheck the 600px threshold against "32,768".
- `e2e/game.spec.ts` checks the notes appear once the game is over and only from 600px; `e2e/daily.spec.ts` checks the daily board has none.
