# Difficulty and row limits

- **Date:** 2026-11-28
- **Scripts:**
  - [`difficulty-sim.ts`](difficulty-sim.ts): `node docs/research/difficulty-sim.ts 2000` (about 5 minutes)
  - [`swap-solvability.ts`](swap-solvability.ts): `node docs/research/swap-solvability.ts 200` (about 6 minutes)
  - [`classic-rows.ts`](classic-rows.ts): `node docs/research/classic-rows.ts` (about 15 seconds)

## Questions

1. Classic (4 pegs, 6 colours, 10 rows) can feel too easy. How hard would a 4-peg mode with 7 or 8 colours and 10 rows be, compared with Hard (5 pegs, 8 colours, 12 rows)?
2. Can Hard drop from 12 rows to 10 and still never deal an unwinnable game, including with Sneaky computer (swap mode, [0013](../product/decisions/0013-swap-mode.md)) on?
3. Is Classic still fair with 9 rows instead of 10? See [Classic's row limit](#classics-row-limit).

## Method

### Fixed code (`difficulty-sim.ts`)

2,000 simulated games per mode, random secret, fixed opener (AABC, or AABCD for 5 pegs; ABCD for Easy). Two solvers:

- **Consistent:** guesses a random code that fits all feedback so far. A proxy for a careful player, who never plays a guess the pins already rule out.
- **Greedy:** picks, from up to 250 sampled consistent codes, the guess that splits the remaining codes into the most feedback groups. Close to optimal.

Real players do worse than both: they sometimes play guesses the feedback already rules out, and they lose track of earlier rows. Read the numbers as a lower bound on human guesses.

### Swap mode (`swap-solvability.ts`)

Swap mode only ever shows pins that some fixed code would also earn: every code it switches to fits every row on the board. So any pins it shows over a whole game are pins some fixed secret would have shown, and a strategy that beats every fixed code within N guesses also beats the swapping computer within N. The script:

1. Builds a strategy tree: each guess minimises the largest group of codes left (Knuth's minimax rule), from a seeded sample of guesses.
2. Walks the tree for **every** possible secret: an exhaustive check, not a sample.
3. Replays the tree against the real `dodgeSecret` from `logic.ts`, as a check of the argument above.
4. Plays the careful player against the real `dodgeSecret` (200 games).

## Results

### Fixed code

| Mode                 | Codes  | Rows | Avg guesses (consistent / greedy) | Spare rows (consistent) | Over 6 guesses (consistent) | Over 7 | Worst |
| -------------------- | ------ | ---- | --------------------------------- | ----------------------- | --------------------------- | ------ | ----- |
| Easy 4×6, no repeats | 360    | 10   | 4.15 / 4.04                       | 5.9                     | 0.1%                        | 0.0%   | 7     |
| Classic 4×6          | 1,296  | 10   | 4.61 / 4.40                       | 5.4                     | 0.7%                        | 0.0%   | 7     |
| **4×7**              | 2,401  | 10   | 5.02 / 4.79                       | 5.0                     | 4.8%                        | 0.2%   | 8     |
| **4×8**              | 4,096  | 10   | 5.41 / 5.16                       | 4.6                     | 12.0%                       | 1.5%   | 9     |
| Hard 5×8             | 32,768 | 12   | 5.87 / 5.60                       | 6.1                     | 22.8%                       | 2.7%   | 9     |

No solver lost a game in any mode.

### Swap mode

| Mode    | Strategy worst case, all codes | Strategy vs real `dodgeSecret` | Careful player vs `dodgeSecret`: avg / worst | Careful games over 8 / 9 / 10 |
| ------- | ------------------------------ | ------------------------------ | -------------------------------------------- | ----------------------------- |
| Classic | **6** (1,296 codes)            | 5                              | 6.17 / 7                                     | 0 / 0 / 0 of 200              |
| Hard    | **8** (32,768 codes)           | 7                              | 8.02 / 10                                    | 24 / 1 / 0 of 200             |

Guesses needed by the Hard strategy, over all 32,768 codes: 1: 1, 2: 9, 3: 165, 4: 1,855, 5: 11,663, 6: 17,119, 7: 1,954, 8: 2.

The tree never met pins it had no branch for, so `dodgeSecret` behaved as the argument expects. The strategy is not optimal (Classic's known optimum is 5, Knuth 1977); it only needs to fit within the limit.

## Findings

1. **The row limit decides who loses, not the number of codes.** A player who never wastes a guess needs at most 9 rows in every mode. Losing comes from wasted guesses, and spare rows (row limit minus average guesses) are the room for them.
2. **4×8 in 10 rows is about as hard as Hard.** It averages 0.8 more guesses than Classic, where Hard averages 1.3 more. It has fewer spare rows than Hard (4.6 vs 6.1), because Hard's 12 rows make it forgiving. Hard is harder because 5 pegs are more to keep in your head, not because of its row limit.
3. **4×7 is a small step up:** about 0.4 more guesses than Classic.
4. **More colours slow the opening.** With 8 colours, early guesses often return 0–1 pins, so rows go into finding which colours are in the code rather than where they go.
5. **Classic feels easy because it has 5.4 spare rows,** so careless play still wins. Cutting rows adds pressure without new rules: with 7–8 rows, careful play almost always wins (0.7% of careful games needed more than 6 guesses, none more than 7), but careless play is punished.
6. **Hard with 10 rows is always winnable, swap mode included.** One strategy solves every Hard code within 8 guesses, so no game, fixed or swapping, needs more than 8 of the 10 rows. Without swap, Hard keeps 4.1 spare rows for a careful player.
7. **Swap mode on Hard with 10 rows is tight for people.** A careful player averages 8.0 guesses: about 2 spare rows, and the worst of 200 games used all 10. Winnable, but one wasted guess will often lose.
8. **At 10 rows Hard sits next to 4×8** (4.1 vs 4.6 spare rows), so a middle tier should be 4×7, not 4×8.

## Options

### A mode between Classic and Hard

| Option                        | Effect                                                     | Cost                                              |
| ----------------------------- | ---------------------------------------------------------- | ------------------------------------------------- |
| Classic with 7–8 rows         | Same puzzle, real pressure                                 | New mode or setting; nothing new to learn         |
| 4×7, 10 rows                  | Gentle step up                                             | A 7th colour (see below)                          |
| **4×7, 8 rows** (recommended) | Harder opening and less room for careless guesses          | A 7th colour; 3.0 spare rows for a careful player |
| 4×8, 8 rows                   | Real middle tier; 0.1% of careful games needed more than 8 | Close to Hard; two more colours                   |

**Colour constraint:** the tier order in `COLORS` makes blue the 7th colour. [Decision 0004](../product/decisions/0004-peg-colours-and-shapes.md) keeps the six-colour set free of pairs that colour-blind players confuse, and blue/purple is one. Shapes (blue is a diamond) keep it playable, as on Hard, but a 7- or 8-colour mode below Hard means updating 0004's rules.

The exact loss rate for 8-row variants was not simulated. Add the config to `CONFIGS` in `difficulty-sim.ts` and rerun before choosing. Any new row limit should also go through `swap-solvability.ts`: the limit must be at least the strategy's worst case.

### Hard's row limit

| Option      | Worst case (any play mode) | Careful player, swap: spare rows |
| ----------- | -------------------------- | -------------------------------- |
| 12 rows     | 8 of 12                    | 4.0                              |
| **11 rows** | 8 of 11                    | 3.0                              |
| 10 rows     | 8 of 10                    | 2.0                              |
| 9 rows      | 8 of 9                     | 1.0; careful players lose ~0.5%  |

10 rows would keep a 2-guess margin over the worst case and put every mode on the same board height.

## Outcome

**Hard moved from 12 to 11 rows**, and later to 10 ([2026-11-29-hard-ten-rows](2026-11-29-hard-ten-rows.md)) (`DIFFICULTIES.hard.maxGuesses` in `src/features/game/logic.ts`). The results above were measured at 12 rows; only the spare rows change.

- **Always winnable:** the worst case is 8 guesses, a 3-guess margin, swap mode included. No careful-player game in the swap run needed more than 10.
- **Fixed code:** a careful player keeps about 5.1 spare rows (11 − 5.87), down from 6.1.
- **Swap mode:** about 3.0 spare rows for a careful player, down from 4.0.
- **Middle tier:** findings 6–8 assumed 10 rows. At 11, Hard keeps 5.1 spare rows against 4×8's 4.6 with 10 rows, so 4×8 would still be about as hard as Hard, and 4×7 remains the better middle tier.

## Classic's row limit

`classic-rows.ts` plays a careful player (AABC opener, then a random code that fits every pin) with the game's own `scoreGuess` and `dodgeSecret`: 20,000 games with a fixed code, 2,000 in swap mode.

| Guesses needed   | 4     | 5     | 6     | 7     | 8     | 9+  |
| ---------------- | ----- | ----- | ----- | ----- | ----- | --- |
| Fixed (avg 4.62) | 33.4% | 44.5% | 12.6% | 0.70% | 0     | 0   |
| Swap (avg 6.23)  | —     | 0.85% | 75.9% | 22.8% | 0.50% | 0   |

Fewer than 1.2% of fixed-code games took 1–3 guesses; not shown. An earlier run of 20,000 fixed-code games with a copy of the rules had 0.02% needing 8.

| Rows | Worst case, perfect play | Careful player loses (fixed / swap) | Spare rows (fixed / swap) |
| ---- | ------------------------ | ----------------------------------- | ------------------------- |
| 10   | 5 of 10                  | 0 / 0                               | 5.4 / 3.8                 |
| 9    | 5 of 9                   | 0 / 0                               | 4.4 / 2.8                 |
| 8    | 5 of 8                   | 0 / 0                               | 3.4 / 1.8                 |
| 7    | 5 of 7                   | ~0.02% / ~0.5%                      | 2.4 / 0.8                 |

Perfect play solves every Classic code within 5 guesses (Knuth, 1977), and the argument in [Swap mode](#swap-mode-swap-solvabilityts) carries that over to swap mode. So 9 rows is fair: a 4-guess margin over the worst case, and no careful player needed a 9th row. It makes careless play costlier but leaves a careful player's game unchanged; 8 rows is the tightest limit where no careful player lost.

**The daily code uses Classic's rules**, so its limit, share score (`4/8`) and stats change too. A daily win from before a change that took more guesses keeps its own bar in the stats chart.

**Outcome:** Classic and the daily code moved from 10 to 9 rows, then to 8 the same day, to keep the daily code interesting. At 8 rows the margin over perfect play is 3 guesses. A careful player keeps 3.4 spare rows with a fixed code (the daily code never swaps) and 1.8 in swap mode, and lost no game either way. The daily code has one attempt and no hints, so a careless guess costs more there than in practice, but a careful player never needed more than 8.
