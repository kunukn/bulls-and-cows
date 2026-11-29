# Hard with 10 rows

- **Date:** 2026-11-29
- **Follows:** [2026-11-28-difficulty-and-row-limits](2026-11-28-difficulty-and-row-limits.md), which moved Hard from 12 to 11 rows and listed 10 as an option, measured with 200 swap games.
- **Script:** [`swap-solvability.ts`](swap-solvability.ts): `node docs/research/swap-solvability.ts 1000 hard` (about 15 minutes; it labels Hard with its current row limit, which does not change any result)

## Question

Classic+ keeps a 2-guess margin over its worst case (6 of 8 rows). Hard's worst case is 8, so 10 rows would give it the same margin. Is that safe, swap mode ([0013](../product/decisions/0013-swap-mode.md)) included, on a larger sample than the 200 games the earlier note had?

## Results

The strategy tree is the same seeded one as in the earlier note, and it reproduced exactly:

- **Every one of the 32,768 codes is solved within 8 guesses.** Swap mode only shows pins some fixed code would earn, so it has the same bound. Replayed against the real `dodgeSecret` (1,000 games), the tree never needed more than 7.
- **Careful player against `dodgeSecret`, 1,000 games:** average 8.06 guesses, worst 10.

| Guesses needed | ≤8    | 9     | 10   | 11+ |
| -------------- | ----- | ----- | ---- | --- |
| Careful, swap  | 85.4% | 14.2% | 0.4% | 0   |

With the 200 games of the earlier note: 1,200 careful swap games, none needing an 11th row. With a fixed code the careful player averages 5.87 guesses and never needed more than 9 ([earlier note](2026-11-28-difficulty-and-row-limits.md#fixed-code)).

## Findings

1. **10 rows is always winnable, with a 2-guess margin over the strategy's worst case,** the same margin as Classic+.
2. **No careful player lost in 1,200 swap games at 10 rows.** About 1 in 250 used the last row. At 9 rows those games would be losses (about 0.4%).
3. **Hard keeps its place above Classic+ in spare rows, so the rows don't make it the easier level:**

| Level    | Rows | Worst case | Spare rows, careful player (fixed / swap) |
| -------- | ---- | ---------- | ----------------------------------------- |
| Classic  | 8    | 5          | 3.4 / 1.8                                 |
| Classic+ | 8    | 6          | 3.0 / 1.1                                 |
| Hard     | 11   | 8          | 5.1 / 2.9                                 |
| **Hard** | 10   | 8          | 4.1 / 1.9                                 |

Hard still leaves more room than Classic+; it is harder because 5 pegs and 8 colours are more to hold in your head, not because of fewer rows. In swap mode it now leaves about as much room as Classic (1.9 vs 1.8).

## Outcome

**Hard moved from 11 to 10 rows** (`DIFFICULTIES.hard.maxGuesses` in `src/features/game/logic.ts`).

- A Hard game saved mid-play with all 10 rows used (possible only under the old limit) would load with no row left, so `loadGame` now requires a game in play to have a row left and starts it fresh otherwise.
- High scores that took 11 guesses keep their place; new games can't reach 11.
