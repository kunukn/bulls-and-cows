# The Hard family: 5 pegs with 6, 7 or 8 colours

- **Date:** 2026-12-10
- **Follows:** [2026-11-29-hard-ten-rows](2026-11-29-hard-ten-rows.md), which measured Hard (5 pegs, 8 colours, now Hard 8) at 10 rows.
- **Scripts:**
  - [`difficulty-sim.ts`](difficulty-sim.ts): `node docs/research/difficulty-sim.ts 2000 "Hard 5×"` (the careful player with a fixed code; Hard 5×6 and 5×7 take a few minutes each with the consistent solver, the greedy one much longer)
  - [`swap-solvability.ts`](swap-solvability.ts): `node docs/research/swap-solvability.ts 1000 hard6,hard7` (a few minutes; it labels each level with its current row limit, which does not change any result)

## Question

Hard becomes a family like Classic ([0018](../product/decisions/0018-level-picker.md)): Hard (6 colours), Hard 7 and Hard 8, all 5 pegs with repeats. Hard 8 has 10 rows. Is 10 right for the other two, or too roomy? Is each always winnable, swap mode ([0013](../product/decisions/0013-swap-mode.md)) included? How hard is each for a careful player, next to the Classic levels?

## Results

Strategy tree (seeded minimax, walked for every code):

| Level  | Codes  | Every code solved within | Distribution                                  |
| ------ | ------ | ------------------------ | --------------------------------------------- |
| Hard   | 7,776  | 6                        | 1:1 2:9 3:162 4:1,758 5:4,999 6:847           |
| Hard 7 | 16,807 | 7                        | 1:1 2:7 3:162 4:1,907 5:8,885 6:5,740 7:105   |
| Hard 8 | 32,768 | 8                        | ([earlier note](2026-11-29-hard-ten-rows.md)) |

Replayed against the real `dodgeSecret` (1,000 games each), the tree never needed more than 6 (Hard) or 7 (Hard 7).

Careful player (random code that fits all pins):

| Level  | Fixed code: avg / worst (2,000 games) | Swap: avg / worst (1,000 games) | Swap games over 8 guesses                     |
| ------ | ------------------------------------- | ------------------------------- | --------------------------------------------- |
| Hard   | 5.08 / 8                              | 6.94 / 9                        | 1 (0.1%)                                      |
| Hard 7 | 5.43 / 8                              | 7.48 / 9                        | 21 (2.1%)                                     |
| Hard 8 | 5.87 / 9                              | 8.06 / 10                       | ([earlier note](2026-11-29-hard-ten-rows.md)) |

No swap game on either new level needed a 10th row. With a fixed code the greedy solver averaged 4.89 on Hard (worst 7).

Spare rows for the careful player (fixed / swap), by row limit:

| Level  | 8 rows    | 9 rows    | 10 rows   |
| ------ | --------- | --------- | --------- |
| Hard   | 2.9 / 1.1 | 3.9 / 2.1 | 4.9 / 3.1 |
| Hard 7 | 2.6 / 0.5 | 3.6 / 1.5 | 4.6 / 2.5 |
| Hard 8 | —         | 3.1 / 0.9 | 4.1 / 1.9 |

For comparison: Classic 7 has 3.0 / 1.1, Classic 8 2.6 / 0.6 (both at 8 rows).

## Findings

1. **At 10 rows, Hard and Hard 7 are too roomy.** Both leave more room than Hard 8 (4.9 and 4.6 against 4.1), so each step up the family would be the easier one, and Hard would be the loosest level after Easy.
2. **9 rows is always winnable for both,** with a margin of 3 rows (Hard) and 2 (Hard 7) over the strategy's worst case, the same as Hard 8's 2 or more. No careful player lost in 1,000 swap games on either; 1 Hard game and 21 Hard 7 games used the last row.
3. **At 9 rows the family steps down in room:** Hard about matches Hard 8 (3.9 / 2.1 against 4.1 / 1.9), and Hard 7 is the tighter of the two smaller levels. Hard 8 cannot drop to 9: about 1 careful swap game in 250 would be lost ([earlier note](2026-11-29-hard-ten-rows.md)).
4. **8 rows for Hard** would still be winnable (1 careful swap game in 1,000 lost), but as tight as Classic 7.
5. **Hard is not a harder puzzle than Classic 8 for a careful player:** 5.1 guesses against 5.4. Hard 7 matches Classic 8 (5.4), and Hard 8 passes it (5.9). Five pegs over six colours repeat more, and a repeat is easier to pin down than another colour.

## Outcome

**Hard and Hard 7 have 9 rows, Hard 8 keeps 10** (`hard6`, `hard7` and `hard8` in `DIFFICULTIES`, `src/features/game/logic.ts`). Their careful averages and worst cases are in `CAREFUL_AVERAGE` and `ALWAYS_WITHIN` in `src/features/game/bullLines.ts`.
