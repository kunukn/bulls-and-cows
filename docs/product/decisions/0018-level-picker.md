# 0018 — The level picker has three segments, with the Classic variants in one

- **Updated:** 2026-12-10

## Context

There are five levels: Easy, Classic, Classic+, Classic++ and Hard. The picker sits on the game page and on High scores, in a column that is 296px wide on a 320px phone. One segment per level leaves about 57px each, which doesn't hold "Klassisch+" or "Classique+", let alone a longer name. Scrolling the row would hide a level off-screen.

Three of the five are the same game with more colours: 4 pegs, repeats allowed, and 6, 7 or 8 colours.

## Decision

**Three segments: Easy, the Classic family, Hard.**

- **The middle segment is a split button.** It shows one Classic variant: its name and its peg and colour counts.
  - **Its body starts that variant**, in one tap, like Easy and Hard.
  - **The ▾ at its inline end opens the variants**, Classic, Classic+ and Classic++, each with its counts. Picking one goes straight to it from any level: one new game, and one "Abandon the current game?" at most.
- **Every unselected segment has its own outline,** with a small gap between segments. The ▾ sits inside the Classic outline, so it can't be taken for Hard's.
- **The variant shown is the one last played.** On Easy or Hard the body still names it, so one tap returns to it. On High scores it is the variant last looked at, and browsing there doesn't change what the game page starts.
- **The ▾ is a native `<select>`,** so phones show their own picker, with large targets. It is invisible; the segment draws the arrow and the focus ring.
- **The segments stay a native radio group,** so the arrow keys move between them. The select is its own Tab stop.
- **Minimal text** shows one star per level: 1 for Easy, 2 to 4 for the variant, 5 for Hard.

**Classic++ is 4 pegs, 8 colours, 9 rows.** Spare rows for a careful player, with a fixed code / against the Sneaky computer (0013), from [4×8](../../research/2026-11-29-four-by-eight.md) and [Hard with 10 rows](../../research/2026-11-29-hard-ten-rows.md):

| Level     | Rows | Spare rows | Careful player loses |
| --------- | ---- | ---------- | -------------------- |
| Classic+  | 8    | 3.0 / 1.1  | ~0.01% / ~0.05%      |
| Classic++ | 9    | 3.6 / 1.6  | 0 / ~0.04%           |
| Hard      | 10   | 4.1 / 1.9  | 0 / 0                |

The puzzle is harder than Classic+ (5.4 guesses on average against 5.0), every code can be cracked within 7 guesses, and no level is easier to lose on than the one above it.

## Alternatives considered

- **Five segments, one per level.** Everything visible, but the names don't fit at 320px; four segments already filled the row.
- **A second row of colour counts (6, 7, 8) while Classic is selected.** Every variant visible and one tap away, but the row appears and disappears, and the board jumps about 36px each time.
- **A flat tray where only the selected segment is filled,** like the app's other segmented controls. Lighter, but with Classic unselected the hairline before the ▾ read as the edge between two segments, and the arrow looked like part of Hard.
- **An outline on the Classic segment only.** Groups the ▾ just as well, but makes Classic look like a different kind of choice from Easy and Hard.
- **A menu drawn by the app** (the dropdown menu the game menu uses). Each row could show the peg and palette icons, but a native select does the job, with the phone's own picker and no extra code.
- **The whole middle segment opens the variants.** One target instead of two, but starting the level again after Easy or Hard would take two taps instead of one.
- **Show the last variant as chosen in the ▾ on Easy and Hard.** Picking it would then change nothing, since a select reports only a change. No variant is chosen there, so every pick is one.
- **8 rows for Classic++,** the same board height as Classic and Classic+. Always winnable, but about 1 careful game in 55 against the Sneaky computer is lost: harder to win than Hard.
- **10 rows for Classic++.** More spare rows than Hard (4.6 / 2.6), so the level below Hard would be the more forgiving one.
- **Replace Classic+ with the 8-colour level.** One level fewer, but Classic+ is the only step up that keeps blue out (0004).
- **"Classic\*" as the name.** Shorter, but nothing says a star ranks above a plus, and chat apps read `*` as bold.

## Consequences

- `CLASSIC_VARIANTS` in `src/features/game/logic.ts` lists the family. A new variant added there shows up in the ▾; a new level outside the family needs a fourth segment, and this record reopened.
- The order of `DIFFICULTIES` is the level order: it sets the star count and the order in How it works.
- `classicVariant` in the settings store is the variant last played. `setDifficulty` writes it, so a change the player turns down doesn't.
- In `src/components/DifficultyPicker.tsx`, the selected look uses `has-[input:checked]`. A select's chosen `<option>` is `:checked` too, so the shorter `has-checked` would light the middle segment for good.
- After a tap on a variant, focus moves to the segment. Left on the select, the number keys wouldn't reach the board, and iPadOS reopens a select that a closing dialog hands focus back to.
- Blue comes in with Classic++, a level below Hard (0004).
- Level ids are saved with the settings, the high scores and exported files (0017), so they are not renamed. A save or a file from before Classic++ gets an empty Classic++ list; nothing is migrated.
- `CAREFUL_AVERAGE` and `ALWAYS_WITHIN` in `src/features/game/bullLines.ts` hold a level's measured numbers; a new level needs them measured (0011).
- `src/components/DifficultyPicker.test.tsx` covers the split button; `e2e/game.spec.ts` checks that the names stay whole at 320px in Japanese, the widest language.
