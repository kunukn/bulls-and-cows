# 0020 — Focus mode moves level choice into a header menu

- **Updated:** 2026-12-17

## Context

Above the board, the game page shows the daily link and the level picker (0018): two rows of navigation a player who sticks to one level rarely touches. Some players want the page to be the board and little else.

## Decision

**Focus mode, an opt-in Settings switch, hides the daily link and the level picker and adds a game selector to the header.**

- **The game selector is an icon button** beside the ? button, on the practice and daily pages only. High scores keeps its own picker, which browses scores rather than starting games.
- **It opens the app's dropdown menu** (as the picker's ▾ does): today's daily code first, while the Daily code switch is on, then every level, grouped by family, with its peg and colour counts, and rows where the counts can't tell variants apart. The level being played is ticked.
- **A pick works like the picker:** one new game, and "Abandon the current game?" first if one is under way. From the daily page a pick starts the practice level and goes to it.
- **The info row above the board names the level being played**, since nothing else on the page would. With Minimal text it shows the family's stars, as the picker does.
- **Below 360px the header hides the title text** while the selector shows, to make room for a fifth button.

## Alternatives considered

- **A popover holding the existing picker and daily link.** No new menu, but the picker needs the full column width in Japanese, more than a popover leaves at 360px.
- **Stars of the current family on the trigger.** Shows the level without the info row, but not the variant (Classic or Classic 8), and is too wide beside four other buttons.
- **The selector on every page.** On High scores it would sit beside that page's own picker, which does something different.

## Consequences

- `isFocusMode` in the settings store; the switch sits below Board theme (0015).
- `useChangeDifficulty` (`src/features/game/useChangeDifficulty.tsx`) holds the abandon check for both the picker and the selector.
- `src/components/layout/GameSelector.tsx` is the menu; it reuses `LevelCounts` and `isRowsNeeded` from the picker and `DailyLinkContent` from the daily link, so the three can't drift apart.
