# 0019 — A win streak in practice caps rows

- **Updated:** 2026-12-18

## Context

A careful player cracks Classic in under 5 guesses on average and Classic 8 in under 5.5, so 8 rows leave room for careless play. A player who wants a challenge has only the Sneaky computer (0013). The daily code already takes rows away on a streak (0012), and players know what that looks like.

## Decision

**A "Streak challenge" switch, off for new players,** sits below Sneaky computer in Settings (0015). With it on, winning practice games in a row caps rows on the next board, on every level. The label names the feature in the drawer's style of short names (Sneaky computer, Pink bulls); the description gives the rule, in the daily code's own words ("after N wins in a row"), so each language reuses its phrasing.

- **The streak is the one the game counts towards:** its level, and normal or Sneaky, as the stats keep them (0016). Nothing new is stored.
- **3 wins in a row cap one row, 10 cap two.** Any loss or give-up uncaps them: the next board has every row again.
- **On Easy 4 and Easy Mini, one row at most:** two would leave 4 rows. No strategy wins every Easy Mini code within 4, and on Easy 4 only guesses that double a colour do, which a player still learning won't think of ([Easy 4](../../research/2026-12-18-easy-4.md)). The flame still fills at 10.
- **Against the Sneaky computer, one row at most,** from 3 wins. Sneaky costs about two guesses, so two capped rows would be a wall (table below).
- **Fixed when the game is dealt,** and saved with it. Flipping the switch, or Sneaky computer, before the first guess deals the game again with the rows of its new streak; after it, the change waits for the next game, as Sneaky does (0013). A Sneaky game never inherits rows from the normal streak.
- **Capped rows look like the daily code's:** plates in the shield's plastic with a flame, at the bottom of the board (`PluggedRow`). The board keeps its height, and no words are needed.
- **A flame and the streak count sit beside the timer** while the switch is on and the streak is 1 or more, so the next cap can be seen coming. They turn the streak colour at 3, when a row is capped, and the flame fills at 10, as the daily header's does.
- **Leaving a game unfinished doesn't break the streak.** New game and a level change don't count (0016), so a player can walk away from a capped board going badly. It is a game against yourself; the rule stays simple.

**Every capped board is always winnable,** Sneaky computer included: the Sneaky computer only shows pins some fixed code would also give (0013). Each level's fewest rows against the fewest that perfect play needs ([streak rows](../../research/2026-12-17-streak-rows.md)):

| Level     | Rows | Capped (normal / Sneaky) | Always winnable within    |
| --------- | ---- | ------------------------ | ------------------------- |
| Easy 4    | 6    | 5 / 5                    | 5 (4 by doubling colours) |
| Easy      | 10   | 8 / 9                    | 5                         |
| Easy Mini | 6    | 5 / 5                    | 5 (4 is not)              |
| Classic 4 | 8    | 6 / 7                    | 4 (3 is not)              |
| Classic   | 8    | 6 / 7                    | 5 (4 is not)              |
| Classic 7 | 8    | 6 / 7                    | 6                         |
| Classic 8 | 8    | 6 / 7                    | 6 (5 is not)              |
| Hard      | 9    | 7 / 8                    | 6                         |
| Hard 7    | 9    | 7 / 8                    | 7                         |
| Hard 8    | 10   | 8 / 9                    | 8                         |

How often a careful player loses on the tightest board, normal / Sneaky:

| Level     | Loses          |
| --------- | -------------- |
| Easy 4    | ~4% / 0        |
| Easy      | 0 / 0          |
| Easy Mini | ~3% / ~51%     |
| Classic 4 | ~0.01% / 0     |
| Classic   | ~1% / ~0.2%    |
| Classic 7 | ~5% / ~9%      |
| Classic 8 | ~13% / ~38%    |
| Hard      | ~0.05% / 0     |
| Hard 7    | ~0.25% / ~1.2% |
| Hard 8    | ~0.1% / 0      |

**High scores and stats don't change.** Scores rank by fewest guesses, and a win on a capped board is a win within its rows, so every listed score compares with the others. A capped board costs some wins, so the win rate is honest about the challenge.

## Alternatives considered

- **A row count picker.** Any level at any rows, but every row count needs its own high scores to compare, ten levels times normal and Sneaky, and a control on the game page.
- **A capped variant in the level menu** ("Classic 8 · 6 rows"). One more row in the ▾ menu, but variants are named after their colour count (0018), and one level's cap says nothing about the others.
- **One "Expert rows" switch** that caps every game. Simple, but the challenge doesn't grow with the player, and a player who isn't ready loses again and again.
- **Classic 8 only, without a switch.** No setting to translate, but Classic and Hard players couldn't use it, and players who chose Classic 8 for its colours would find their board shrinking.
- **The daily code's steps: one row at a streak of 1, two at 10.** One rule for both, but practice games come much faster than one a day, and a single win is too little to earn a cap.
- **Two rows in Sneaky mode too.** One rule, but a careful player loses about 85% of Classic 7 and nearly every Classic 8 game against the Sneaky computer at 6 rows.
- **Uncap one row on an unfinished game.** Stops walking away from a bad board, but a level change or a New game tap would then cost a cap.
- **A shorter board instead of capped rows.** Shows the rows plainly, but the board jumps in height between games, which 0018 avoids.
- **A line of text above the board,** as the daily has. Says why, but needs words in 14 languages, and the plates and the flame already say it.
- **"Fewer rows on a streak" as the label.** Says the rule without the description, but it reads as a sentence among short names, and a long one in German or Russian; the description says it anyway.

## Consequences

- The rule is `practiceRows` in `src/features/game/streakRows.ts`, with `FEWEST_ROWS` as the floor for a level that can't lose two rows, guarded by `streakRows.test.ts`, which also checks every cap against the table above. `newGameEvent` in `src/features/game/newGame.ts` reads the switch and the streak for every new practice game.
- `practiceMaxGuesses` in the game machine's context holds a practice game's rows, as `dailyMaxGuesses` does the daily code's; `maxGuessesFor` reads both, and a saved game keeps them (`persistence.ts`).
- `ALWAYS_WITHIN` in `src/features/game/bullLines.ts` must not exceed a level's tightest board, and the careful-average hint counts the game's rows, not the level's.
- `src/features/game/components/PluggedRow.tsx` and `Board.tsx` serve practice games as well as the daily code; `StreakBadge.tsx` is the flame and count.
- The switch's label and description are `common.streakRows` and `common.streakRowsDescription` in every locale file; the description names Easy 4 and Easy Mini through `{{levels, list}}`, so it follows the levels' names; the streak count reuses `daily.streak` for screen readers.
- `e2e/game.spec.ts` plays three wins, a capped board, a reload and a loss.
- [`min-rows.ts`](../../research/min-rows.ts) and [`streak-rows.ts`](../../research/streak-rows.ts) check a new level's or a new row limit's caps before they ship.
