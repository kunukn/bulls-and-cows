# 0018 — The level picker has three segments: Easy, the Classic family and the Hard family

- **Updated:** 2026-12-10

## Context

There are seven levels: Easy, Classic, Classic 7, Classic 8, Hard, Hard 7 and Hard 8. The picker sits on the game page and on High scores, in a column that is 336px wide on a 360px phone, the narrowest the app is designed for. One segment per level leaves about 45px each, which doesn't hold "Klassisch 7" or "Classique 7", let alone a longer name. Scrolling the row would hide a level off-screen.

Six of the seven come in two families that differ only in colours, with repeats allowed: Classic has 4 pegs, Hard has 5, and each has 6, 7 or 8 colours.

## Decision

**Three segments: Easy, the Classic family, the Hard family.**

- **Each family segment is a split button.** It shows one variant: its name and its peg and colour counts.
  - **Its body starts that variant**, in one tap, like Easy.
  - **The ▾ at its inline end opens the family's variants**, each with its counts. Picking one goes straight to it from any level: one new game, and one "Abandon the current game?" at most.
- **Every unselected segment has its own outline,** with a small gap between segments. Each ▾ sits inside its family's outline, so it can't be taken for the next segment's.
- **The variant shown is the one last played in that family.** On another level the body still names it, so one tap returns to it. On High scores it is the variant last looked at, and browsing there doesn't change what the game page starts.
- **The ▾ opens the app's own menu** (the dropdown menu the game menu uses), so every row shows the peg and palette icons, looks the same on every browser and phone, and has taller rows on a touch screen. Only the variant being played is ticked; on another level none is, so every pick is a change.
- **The segments stay a native radio group,** so the arrow keys move between them. Each ▾ is its own Tab stop.
- **Minimal text** shows stars for the family, 1 for Easy, 2 for Classic, 3 for Hard, with the peg and colour counts below, as with words. One star per level would need up to seven, wider than a segment.
- **The row fits at 360px in every language,** with both families on their 8-colour variant. Below 360px (old 320px phones, 400% zoom) the ▾ narrows, and a row that still doesn't fit scrolls rather than spilling out of the page.

**Classic and Hard keep their names; the variants above them are named after their colour count: Classic 7, Classic 8, Hard 7, Hard 8.** "Classic" is the name players know from the board game, and it stays on the level most of them start with; "Hard" is the next step up, so it starts at 6 colours too. The variants differ from it only in colours, so the number says how many, in every language, and a later variant names itself. The number repeats the palette count below the name; the name has to stand alone on High scores and in How it works.

**Classic 8 is 4 pegs, 8 colours, 8 rows,** the same board height as Classic and Classic 7. Spare rows for a careful player, with a fixed code / against the Sneaky computer (0013), from [4×8](../../research/2026-11-29-four-by-eight.md) and [Hard with 10 rows](../../research/2026-11-29-hard-ten-rows.md):

| Level     | Rows | Spare rows | Careful player loses |
| --------- | ---- | ---------- | -------------------- |
| Classic 7 | 8    | 3.0 / 1.1  | ~0.01% / ~0.05%      |
| Classic 8 | 8    | 2.6 / 0.6  | ~0.07% / ~1.8%       |
| Hard 8    | 10   | 4.1 / 1.9  | 0 / 0                |

The puzzle is harder than Classic 7 (5.4 guesses on average against 5.0), and every code can be cracked within 7 guesses, so it is always winnable. It is also the tightest level: fewer spare rows than any Hard, and about 1 careful game in 55 against the Sneaky computer is lost. That is the challenge it offers to a player who wants one; Hard stays the bigger puzzle.

**Every Hard is 5 pegs. Hard and Hard 7 have 9 rows, Hard 8 has 10,** so each step up the family leaves about as much room as the one below it, or less, and none as much as 10 rows would give the smaller two. From [the Hard family](../../research/2026-12-10-hard-family.md):

| Level  | Codes  | Always within | Rows | Spare rows | Careful player loses |
| ------ | ------ | ------------- | ---- | ---------- | -------------------- |
| Hard   | 7,776  | 6             | 9    | 3.9 / 2.1  | 0 / 0                |
| Hard 7 | 16,807 | 7             | 9    | 3.6 / 1.5  | 0 / 0                |
| Hard 8 | 32,768 | 8             | 10   | 4.1 / 1.9  | 0 / 0                |

Hard has more codes than Classic 8 (7,776 against 4,096) and more spare rows, yet a careful player needs fewer guesses on it (5.1 against 5.4): six colours over five pegs repeat more, and every repeat is easier to pin down. It sits after Classic 8 for its fifth peg, the step a player takes next, not for being the harder puzzle; Hard 7 matches Classic 8 (5.4) and Hard 8 passes it (5.9). The careful-player losses against the Sneaky computer come from 1,000 games per level (1,200 for Hard 8), so they say rare, not never: at 9 rows 1 careful Hard game in 1,000 and 21 Hard 7 games used the last row.

## Alternatives considered

- **Five segments, one per level.** Everything visible, but the names don't fit at 320px; four segments already filled the row.
- **A second row of colour counts (6, 7, 8) while Classic is selected.** Every variant visible and one tap away, but the row appears and disappears, and the board jumps about 36px each time.
- **A flat tray where only the selected segment is filled,** like the app's other segmented controls. Lighter, but with Classic unselected the hairline before the ▾ read as the edge between two segments, and the arrow looked like part of Hard.
- **An outline on the Classic segment only.** Groups the ▾ just as well, but makes Classic look like a different kind of choice from Easy and Hard.
- **A native `<select>` for the ▾.** The phone's own picker, with no extra code, but its rows are plain text with no icons, and on desktop browsers it looks unlike the rest of the app.
- **The whole middle segment opens the variants.** One target instead of two, but starting the level again after Easy or Hard would take two taps instead of one.
- **Tick the last variant in the ▾ on Easy and Hard.** It would read as the level being played, and picking it would look like changing nothing.
- **9 rows for Classic 8.** Fits between Classic 7 and Hard 8 by spare rows (3.6 / 1.6) and loses almost no careful game, but makes the board one row taller than the other Classic levels, and the level less of a challenge.
- **10 rows for Classic 8.** More spare rows than Hard 8 (4.6 / 2.6), so the level below it would be the more forgiving one.
- **More rows in swap mode** (Classic 8 with 8, 9 against the Sneaky computer). Softens the level where the computer bites hardest, but the row limit would change with a setting, and the board height with it.
- **Hard 6, Hard 7 and Hard 8 as names.** One pattern for both families, but "Hard" alone would then name no level, and Classic keeps its bare name.
- **New ids for every Hard level** (`hard` for 6 colours, `hard8` for the old one). Clean ids, but every save, high score and exported file would need migrating, and an old file imported later would land on the wrong level.
- **10 rows for every Hard.** One board height for the family, but Hard and Hard 7 would leave more room than Hard 8 (4.9 and 4.6 spare rows against 4.1), so a step up would be the easier one, and Hard would be the loosest level after Easy.
- **9 rows for Hard only.** Hard 7 would then leave more room than Hard (4.6 against 3.9), so stepping up would loosen the game.
- **8 rows for Hard.** As tight as Classic 7 (2.9 / 1.1), too tight for a level named Hard to start the five-peg family.
- **9 rows for Hard 8.** About 1 careful game in 250 against the Sneaky computer would be lost ([Hard with 10 rows](../../research/2026-11-29-hard-ten-rows.md)).
- **One star per level in Minimal text.** Up to seven stars, wider than a segment at 360px.
- **Scroll the row instead of fitting it.** Decided against above: a level could sit off-screen. It stays only as the fallback below 360px.
- **Replace Classic 7 with the 8-colour level.** One level fewer, but Classic 7 is the only step up that keeps blue out (0004).
- **Classic, Classic+ and Classic++.** Short, but a plus says only "more": it doesn't say what, a third plus would follow, and "++" read as a stopgap.
- **"Classic\*" as the name.** Shorter, but nothing says a star ranks above a plus, and chat apps read `*` as bold.
- **Classic 6 for the first variant too.** One pattern for all three, but it drops the name players recognise.
- **Classic, Classic Plus, Classic Max.** A familiar product ladder, but "Max" leaves no room for a fourth variant and says nothing about colours.
- **Separate words (Classic, Vivid, Prism).** Names with character, but a player has to learn which word means how many colours, and each needs a translation that keeps the order clear.
- **A plus-sign badge instead of text.** It needs a spoken name anyway, for screen readers and High scores, so it would be a picture of the same name.

## Consequences

- `CLASSIC_VARIANTS` and `HARD_VARIANTS` in `src/features/game/logic.ts` list the families. A new variant added to one shows up in its ▾; a new level outside them needs a fourth segment, and this record reopened.
- **`hard` is Hard 8.** It kept its id from before the family, so saves, high scores and exported files (0017) still match; the new levels are `hard6` (Hard) and `hard7` (Hard 7). A save from before the family gets empty lists for them; nothing is migrated.
- The order of `DIFFICULTIES` is the level order: it sets the star count and the order in How it works.
- `classicVariant` and `hardVariant` in the settings store are the variants last played. `setDifficulty` writes them, so a change the player turns down doesn't. A player who was on Hard before the family keeps Hard 8 as the one the segment shows (settings v3).
- After a pick in the ▾, focus moves to the segment the pick lit, as a tap on its body would, so the arrow keys carry on from there.
- Blue comes in with Classic 8 and Hard 8; Hard and Hard 7 leave it out (0004).
- Level ids are saved with the settings, the high scores and exported files (0017), so the rename from Classic, Classic+ and Classic++ left them as they were (`classic`, `classicPlus`, `classicPlusPlus`). A save or a file from before Classic 8 gets an empty Classic 8 list; nothing is migrated.
- `CAREFUL_AVERAGE` and `ALWAYS_WITHIN` in `src/features/game/bullLines.ts` hold a level's measured numbers; a new level needs them measured (0011).
- `src/components/DifficultyPicker.test.tsx` covers the split button; `e2e/game.spec.ts` checks that the names stay whole at 360px in Japanese, the widest language, with both families on their 8-colour variant.
