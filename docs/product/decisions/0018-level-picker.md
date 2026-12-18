# 0018 — The level picker has three segments: the Easy, Classic and Hard families

- **Updated:** 2026-12-18

## Context

There are ten levels: Easy 4, Easy, Easy Mini, Classic 4, Classic, Classic 7, Classic 8, Hard, Hard 7 and Hard 8. The picker sits on the game page and on High scores, in a column that is 336px wide on a 360px phone, the narrowest the app is designed for. One segment per level leaves about 45px each, which doesn't hold "Klassisch 7" or "Classique 7", let alone a longer name. Scrolling the row would hide a level off-screen.

They come in three families. Easy never repeats a colour: Easy 4 has four colours on 6 rows, Easy and Easy Mini are the same six-colour puzzle on 10 or 6 rows. Classic and Hard differ only in colours, with repeats allowed: Classic has 4 pegs and 4, 6, 7 or 8 colours, Hard has 5 pegs and 6, 7 or 8 colours.

## Decision

**Three segments: the Easy family, the Classic family, the Hard family.**

- **Each segment is a split button.** It shows one variant: its name and its peg and colour counts.
  - **Its body starts that variant**, in one tap.
  - **The ▾ at its inline end opens the family's variants**, each with its counts. Picking one goes straight to it from any level: one new game, and one "Abandon the current game?" at most.
- **Every unselected segment has its own outline,** with a small gap between segments. Each ▾ sits inside its family's outline, so it can't be taken for the next segment's.
- **The variant shown is the one last played in that family.** On another level the body still names it, so one tap returns to it. On High scores it is the variant last looked at, and browsing there doesn't change what the game page starts.
- **The ▾ is 24px wide on phones,** 36px from 640px. Three ▾ of 32px left no room in Japanese, even on Easy.
- **The ▾ opens the app's own menu** (the dropdown menu the game menu uses), so every row shows the peg and palette icons, and a rows icon with the row count where pegs and colours can't tell a family's variants apart (Easy and Easy Mini), looks the same on every browser and phone, and has taller rows on a touch screen. Only the variant being played is ticked; on another level none is, so every pick is a change.
- **The segments stay a native radio group,** so the arrow keys move between them. Each ▾ is its own Tab stop.
- **Minimal text** shows stars for the family, 1 for Easy, 2 for Classic, 3 for Hard, with the peg and colour counts below, as with words, and the rows where the menu shows them, so Easy Mini doesn't look like Easy. One star per level would need up to eight, wider than a segment.
- **The row fits at 360px in every language,** with every family on its longest variant: Easy 4 or Easy Mini, Classic 8, Hard 8. Below 360px (old 320px phones, 400% zoom) a row that doesn't fit scrolls rather than spilling out of the page.

**Classic and Hard keep their names; the other variants are named after their colour count: Classic 4, Classic 7, Classic 8, Hard 7, Hard 8.** "Classic" is the name players know from the board game, and it stays on the level most of them start with; "Hard" is the next step up, so it starts at 6 colours too. The variants differ from it only in colours, so the number says how many, in every language, and a later variant names itself. The number repeats the palette count below the name; the name has to stand alone on High scores and in How it works.

**Easy 4 is 4 pegs, 4 colours, 6 rows, no repeats,** for kids and anyone learning the game. Every code uses all four colours, so only their order is secret: the player practises bulls and cows, right spot against wrong spot, before having to find which colours are in. Easy is the next step for that. A careful player never lost it, Sneaky computer included, and every code can be cracked within 5 guesses ([Easy 4](../../research/2026-12-18-easy-4.md)). It comes first in the ▾ as the gentlest level and the one with the fewest colours; new players still start on Easy. Its name follows the rule above: the number counts colours.

- **The bull says so:** "All four colours are in the code." It drops the tips about finding colours, and no hint reports them as news (0011).

**Easy Mini is Easy on 6 rows,** for a player who has outgrown Easy's 10 but not its no-repeats puzzle. 6 is the tightest board a careful player almost never loses: about 1 game in 10,000 with a fixed code, 6 in 10,000 against the Sneaky computer; every code can be cracked within 5 guesses ([Easy Mini](../../research/2026-12-17-easy-mini.md)). At 7 rows no careful game was lost, so it would have played like Easy.

**Its name says "smaller", not a number:** a number after a family name counts colours, and Easy already has 6, so "Easy 6" would name Easy itself. The row count sits in the ▾ menu, How it works and the board. Japanese and Russian use shorter names (簡単ミニ with the kanji for easy, Мини) because かんたんミニ and Лёгкий мини don't fit the row at 360px beside Classic 8 and Hard 8.

**Classic 4 is 4 pegs, 4 colours, 8 rows, repeats allowed:** the gentlest level where a colour can come twice. It has Easy 4's four colours but not its puzzle: 256 codes instead of 24, and about 91% of them use a colour more than once, so finding out which colours are doubled is the game. 8 rows, as on every Classic, so the family differs only in colours and the board keeps its height. A careful player never lost it, Sneaky computer included, and every code can be cracked within 4 guesses. It has 4.3 spare rows (3.0 against the Sneaky computer) to Classic's 3.4 (1.8), so each step up the family leaves less room than the one before ([Classic 4](../../research/2026-12-18-classic-4.md)). It comes first in the ▾, as Easy 4 does; new players still start Classic on six colours.

- **The bull drops two tips there:** to start with different colours to see which are in, and to try an unused one when stuck. One row of four different colours already holds all four (0011).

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

- **Easy 4 with repeats.** 256 codes instead of 24, and cows that tell more, but Easy would no longer mean "no colour twice", the family's one rule.
- **Five colours instead of four.** One colour is always missing, so finding colours stays part of the game, but that is one more thing to learn at once, and it plays close to Easy Mini.
- **Classic 4 on 7 rows.** About as much room as Classic (3.3 / 2.0 spare rows), but the board would change height within the family, and its name and counts wouldn't say why.
- **Classic 4 on 6 rows.** A challenge, with Easy 4's rows, but tighter than Classic 8 with a fixed code (2.3 spare rows against 2.6), so the level with the fewest colours would be the least forgiving one. Streak challenge could leave 4 rows, where a careful player loses about 12%.
- **Easy Mini on 7 rows.** A gentler step, but a careful player never lost Easy on 7, so it would differ from Easy only for players who waste guesses.
- **"Easy 6", "Easy 6R" or "Easy R6" as its name.** Says the rows, but the number reads as colours, as in Classic 7, and "R" is an English abbreviation every language would need its own letter for.
- **"Mini" alone as its name.** Fits every language, but no longer says it's Easy's puzzle, on High scores or in How it works.
- **"Easy+".** Short, but says only "more", as Classic+ did.
- **A fourth segment for Easy Mini.** No ▾ on Easy, but four segments didn't fit the row at 320px even before.
- **The family name in Easy's body, with the rows in its counts line.** One name to fit, but the counts line with rows was wider than 簡単ミニ, and a player who picked Easy Mini would see "Easy".
- **Tighter gaps and padding instead of a 24px ▾.** Keeps a wider ▾, but frees about 10px, short of what Japanese and Russian need.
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

- `EASY_VARIANTS`, `CLASSIC_VARIANTS` and `HARD_VARIANTS` in `src/features/game/logic.ts` list the families. A new variant added to one shows up in its ▾; a new level outside them needs a fourth segment, and this record reopened.
- **Level ids name the family and colour count:** `easy4`, `easy`, `easyMini`, `classic4`, `classic6`, `classic7`, `classic8`, `hard6`, `hard7`, `hard8`; Easy Mini's colours are Easy's, so its id says what differs. They are saved with the settings, the high scores and stats files (0017); a saved level the game doesn't have falls back to the default.
- The order of `DIFFICULTIES` is the level order: it sets the star count and the order in How it works.
- `easyVariant`, `classicVariant` and `hardVariant` in the settings store are the variants last played. `setDifficulty` writes them, so a change the player turns down doesn't. A player who was on Hard before the family keeps Hard 8 as the one the segment shows (settings v3).
- After a pick in the ▾, focus moves to the segment the pick lit, as a tap on its body would, so the arrow keys carry on from there.
- Blue comes in with Classic 8 and Hard 8; Hard and Hard 7 leave it out (0004).
- `CAREFUL_AVERAGE` and `ALWAYS_WITHIN` in `src/features/game/bullLines.ts` hold a level's measured numbers; a new level needs them measured (0011).
- `src/components/DifficultyPicker.test.tsx` covers the split button; `e2e/game.spec.ts` checks that the names stay whole at 360px in Japanese, the widest language, and Russian, the next widest, with Classic and Hard on their longest variants and Easy on each of its two long names. A new level name needs that check too.
