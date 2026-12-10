# 0018 — The level picker has three segments, with the Classic variants in one

- **Updated:** 2026-12-10

## Context

There are five levels: Easy, Classic, Classic 7, Classic 8 and Hard. The picker sits on the game page and on High scores, in a column that is 296px wide on a 320px phone. One segment per level leaves about 57px each, which doesn't hold "Klassisch 7" or "Classique 7", let alone a longer name. Scrolling the row would hide a level off-screen.

Three of the five are the same game with more colours: 4 pegs, repeats allowed, and 6, 7 or 8 colours.

## Decision

**Three segments: Easy, the Classic family, Hard.**

- **The middle segment is a split button.** It shows one Classic variant: its name and its peg and colour counts.
  - **Its body starts that variant**, in one tap, like Easy and Hard.
  - **The ▾ at its inline end opens the variants**, Classic, Classic 7 and Classic 8, each with its counts. Picking one goes straight to it from any level: one new game, and one "Abandon the current game?" at most.
- **Every unselected segment has its own outline,** with a small gap between segments. The ▾ sits inside the Classic outline, so it can't be taken for Hard's.
- **The variant shown is the one last played.** On Easy or Hard the body still names it, so one tap returns to it. On High scores it is the variant last looked at, and browsing there doesn't change what the game page starts.
- **The ▾ opens the app's own menu** (the dropdown menu the game menu uses), so every row shows the peg and palette icons, looks the same on every browser and phone, and has taller rows on a touch screen. Only the variant being played is ticked; on Easy or Hard none is, so every pick is a change.
- **The segments stay a native radio group,** so the arrow keys move between them. The ▾ is its own Tab stop.
- **Minimal text** shows one star per level: 1 for Easy, 2 to 4 for the variant, 5 for Hard.

**Classic keeps its name; the variants above it are named after their colour count: Classic 7, Classic 8.** "Classic" is the name players know from the board game, and it stays on the level most of them start with. The variants differ from it only in colours, so the number says how many, in every language, and a later variant names itself. The number repeats the palette count below the name; the name has to stand alone on High scores and in How it works.

**Classic 8 is 4 pegs, 8 colours, 8 rows,** the same board height as Classic and Classic 7. Spare rows for a careful player, with a fixed code / against the Sneaky computer (0013), from [4×8](../../research/2026-11-29-four-by-eight.md) and [Hard with 10 rows](../../research/2026-11-29-hard-ten-rows.md):

| Level     | Rows | Spare rows | Careful player loses |
| --------- | ---- | ---------- | -------------------- |
| Classic 7 | 8    | 3.0 / 1.1  | ~0.01% / ~0.05%      |
| Classic 8 | 8    | 2.6 / 0.6  | ~0.07% / ~1.8%       |
| Hard      | 10   | 4.1 / 1.9  | 0 / 0                |

The puzzle is harder than Classic 7 (5.4 guesses on average against 5.0), and every code can be cracked within 7 guesses, so it is always winnable. It is also the tightest level: fewer spare rows than Hard, and about 1 careful game in 55 against the Sneaky computer is lost. That is the challenge it offers to a player who wants one; Hard stays the bigger puzzle.

## Alternatives considered

- **Five segments, one per level.** Everything visible, but the names don't fit at 320px; four segments already filled the row.
- **A second row of colour counts (6, 7, 8) while Classic is selected.** Every variant visible and one tap away, but the row appears and disappears, and the board jumps about 36px each time.
- **A flat tray where only the selected segment is filled,** like the app's other segmented controls. Lighter, but with Classic unselected the hairline before the ▾ read as the edge between two segments, and the arrow looked like part of Hard.
- **An outline on the Classic segment only.** Groups the ▾ just as well, but makes Classic look like a different kind of choice from Easy and Hard.
- **A native `<select>` for the ▾.** The phone's own picker, with no extra code, but its rows are plain text with no icons, and on desktop browsers it looks unlike the rest of the app.
- **The whole middle segment opens the variants.** One target instead of two, but starting the level again after Easy or Hard would take two taps instead of one.
- **Tick the last variant in the ▾ on Easy and Hard.** It would read as the level being played, and picking it would look like changing nothing.
- **9 rows for Classic 8.** Fits between Classic 7 and Hard by spare rows (3.6 / 1.6) and loses almost no careful game, but makes the board one row taller than the other Classic levels, and the level less of a challenge.
- **10 rows for Classic 8.** More spare rows than Hard (4.6 / 2.6), so the level below Hard would be the more forgiving one.
- **More rows in swap mode** (Classic 8 with 8, 9 against the Sneaky computer). Softens the level where the computer bites hardest, but the row limit would change with a setting, and the board height with it.
- **Replace Classic 7 with the 8-colour level.** One level fewer, but Classic 7 is the only step up that keeps blue out (0004).
- **Classic, Classic+ and Classic++.** Short, but a plus says only "more": it doesn't say what, a third plus would follow, and "++" read as a stopgap.
- **"Classic\*" as the name.** Shorter, but nothing says a star ranks above a plus, and chat apps read `*` as bold.
- **Classic 6 for the first variant too.** One pattern for all three, but it drops the name players recognise.
- **Classic, Classic Plus, Classic Max.** A familiar product ladder, but "Max" leaves no room for a fourth variant and says nothing about colours.
- **Separate words (Classic, Vivid, Prism).** Names with character, but a player has to learn which word means how many colours, and each needs a translation that keeps the order clear.
- **A plus-sign badge instead of text.** It needs a spoken name anyway, for screen readers and High scores, so it would be a picture of the same name.

## Consequences

- `CLASSIC_VARIANTS` in `src/features/game/logic.ts` lists the family. A new variant added there shows up in the ▾; a new level outside the family needs a fourth segment, and this record reopened.
- The order of `DIFFICULTIES` is the level order: it sets the star count and the order in How it works.
- `classicVariant` in the settings store is the variant last played. `setDifficulty` writes it, so a change the player turns down doesn't.
- After a pick in the ▾, focus moves to the segment the pick lit, as a tap on its body would, so the arrow keys carry on from there.
- Blue comes in with Classic 8, a level below Hard (0004).
- Level ids are saved with the settings, the high scores and exported files (0017), so the rename from Classic, Classic+ and Classic++ left them as they were (`classic`, `classicPlus`, `classicPlusPlus`). A save or a file from before Classic 8 gets an empty Classic 8 list; nothing is migrated.
- `CAREFUL_AVERAGE` and `ALWAYS_WITHIN` in `src/features/game/bullLines.ts` hold a level's measured numbers; a new level needs them measured (0011).
- `src/components/DifficultyPicker.test.tsx` covers the split button; `e2e/game.spec.ts` checks that the names stay whole at 320px in Japanese, the widest language.
