# The Hard family: 5 pegs with 6, 7 or 8 colours

- **Date:** 2026-12-10
- **Follows:** [2026-11-29-hard-ten-rows](2026-11-29-hard-ten-rows.md), which measured Hard (5 pegs, 8 colours, now Hard 8) at 10 rows.
- **Scripts:**
  - [`difficulty-sim.ts`](difficulty-sim.ts): `node docs/research/difficulty-sim.ts 2000 "Hard 5×"` (the careful player with a fixed code; Hard 5×6 and 5×7 take a few minutes each with the consistent solver, the greedy one much longer)
  - [`swap-solvability.ts`](swap-solvability.ts): `node docs/research/swap-solvability.ts 200 hard6,hard7` (about two minutes)

## Question

Hard becomes a family like Classic ([0018](../product/decisions/0018-level-picker.md)): Hard (6 colours), Hard 7 and Hard 8, all 5 pegs with repeats. Is each always winnable in 10 rows, swap mode ([0013](../product/decisions/0013-swap-mode.md)) included? How hard is each for a careful player, next to the Classic levels?

## Results

Strategy tree (seeded minimax, walked for every code):

| Level  | Codes  | Every code solved within | Distribution                                  |
| ------ | ------ | ------------------------ | --------------------------------------------- |
| Hard   | 7,776  | 6                        | 1:1 2:9 3:162 4:1,758 5:4,999 6:847           |
| Hard 7 | 16,807 | 7                        | 1:1 2:7 3:162 4:1,907 5:8,885 6:5,740 7:105   |
| Hard 8 | 32,768 | 8                        | ([earlier note](2026-11-29-hard-ten-rows.md)) |

Replayed against the real `dodgeSecret` (200 games each), the tree never needed more than 6 (Hard) or 7 (Hard 7).

Careful player (random code that fits all pins):

| Level  | Fixed code: avg / worst (2,000 games) | Swap: avg / worst (200 games) | Spare rows (fixed / swap) |
| ------ | ------------------------------------- | ----------------------------- | ------------------------- |
| Hard   | 5.08 / 8                              | 6.93 / 8                      | 4.9 / 3.1                 |
| Hard 7 | 5.43 / 8                              | 7.51 / 9                      | 4.6 / 2.5                 |
| Hard 8 | 5.87 / 9                              | 8.06 / 10                     | 4.1 / 1.9                 |

Hard 8's rows come from the earlier note. With a fixed code the greedy solver averaged 4.89 on Hard (worst 7).

## Findings

1. **10 rows is always winnable for every Hard,** with a margin of 4 rows (Hard) and 3 (Hard 7) over the strategy's worst case, more than Hard 8's 2.
2. **No careful player lost** in 200 swap games on either new level; on Hard 7, 2 of them needed a 9th row.
3. **Hard is not a harder puzzle than Classic 8 for a careful player:** 5.1 guesses against 5.4, with far more spare rows. Hard 7 matches Classic 8 (5.4), and Hard 8 passes it (5.9). Five pegs over six colours repeat more, and a repeat is easier to pin down than another colour.
4. **Hard 6 and Hard 7 could take fewer rows** (8 or 9) and stay winnable, but the board would change height inside the family.

## Outcome

**Hard, Hard 7 and Hard 8 all have 10 rows** (`hard6`, `hard7` and `hard` in `DIFFICULTIES`, `src/features/game/logic.ts`). Their careful averages and worst cases are in `CAREFUL_AVERAGE` and `ALWAYS_WITHIN` in `src/features/game/bullLines.ts`.
