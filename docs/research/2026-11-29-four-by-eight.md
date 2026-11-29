# 4 pegs, 8 colours: how hard, and how many rows?

- **Date:** 2026-11-29
- **Follows:** [2026-11-29-classic-plus](2026-11-29-classic-plus.md) (4×7, shipped as Classic+) and [2026-11-28-difficulty-and-row-limits](2026-11-28-difficulty-and-row-limits.md), which measured 4×8 with 10 rows but not swap mode or the shipped rules.
- **Scripts:**
  - [`four-by-eight.ts`](four-by-eight.ts): registers a research-only `fourByEight` level (4 pegs, 8 colours, repeats) in `DIFFICULTIES`, so the scripts below can play it with the game's own `logic.ts`. The app does not import it.
  - [`swap-solvability.ts`](swap-solvability.ts): `node docs/research/swap-solvability.ts 500 classicPlus,fourByEight` (about 20 seconds)
  - [`classic-rows.ts`](classic-rows.ts): `node docs/research/classic-rows.ts 20000 2000 classic,classicPlus,fourByEight` (about a minute)

## Question

What would a 4-peg mode with all 8 colours (Classic+ plus blue) be like? Is every game winnable with 8 rows, including with Sneaky computer (swap mode, [0013](../product/decisions/0013-swap-mode.md))? How many rows would place it between Classic+ and Hard?

Methods are as in the earlier notes. The eighth colour follows the tier order in `COLORS`: blue.

## Results

### Always winnable

`swap-solvability.ts` builds a minimax strategy tree and walks it for **every** one of the 4,096 codes:

| Guesses needed | 1   | 2   | 3   | 4   | 5     | 6     | 7   | 8+  |
| -------------- | --- | --- | --- | --- | ----- | ----- | --- | --- |
| Codes          | 1   | 8   | 67  | 516 | 2,203 | 1,287 | 14  | 0   |

The worst case is **7 guesses**. Swap mode inherits that bound; replayed against the real `dodgeSecret` (500 games), the tree never needed more than 6. The tree is not optimal (it samples its guesses), so the true worst case may be lower. 7 already fits in 8 rows, which leaves **1 row** over this strategy. Classic+ leaves 2, Classic 3.

The same run reproduced the Classic+ note exactly (seeded tree, worst case 6).

### Careful player

`classic-rows.ts`: AABC opener, then a random code that fits every pin. 20,000 fixed-code games, 2,000 swap games, one run for all three levels.

| Guesses needed  | ≤4    | 5     | 6     | 7     | 8     | 9     |
| --------------- | ----- | ----- | ----- | ----- | ----- | ----- |
| Classic, fixed  | 43.0% | 43.7% | 12.5% | 0.71% | 0.02% | 0     |
| Classic+, fixed | 26.3% | 44.3% | 24.8% | 4.37% | 0.27% | 0.01% |
| 4×8, fixed      | 16.6% | 37.0% | 34.0% | 11.0% | 1.44% | 0.07% |
| Classic, swap   | 0     | 0.65% | 77.8% | 21.4% | 0.25% | 0     |
| Classic+, swap  | 0     | 0     | 17.6% | 74.2% | 8.20% | 0.05% |
| 4×8, swap       | 0     | 0     | 0.50% | 63.0% | 34.8% | 1.80% |

Averages: Classic 4.60 fixed / 6.21 swap; Classic+ 5.02 / 6.91; 4×8 5.40 / 7.38. No game needed a 10th row. In the 500 swap games of `swap-solvability.ts` the careful player averaged 7.41; 10 games (2.0%) needed a 9th row and 1 a 10th.

For reference, the earlier note measured Hard (5×8) at 5.87 guesses with a fixed code and 8.02 in swap mode (200 games); at 11 rows that leaves 5.1 / 3.0 spare rows.

## Findings

1. **4×8 with 8 rows is always winnable, but with the smallest margin of any level:** 7 guesses against 8 rows. A player who plans well can still win every game, swap mode included.
2. **With a fixed code it is a clear step above Classic+.** A careful player needs about 0.4 more guesses (the same step as Classic → Classic+) and keeps 2.6 spare rows (Classic+: 3.0). About 1 in 1,400 careful games needs a 9th row.
3. **Swap mode at 8 rows is harsh:** 0.6 spare rows, and about 1 in 55 careful games (1.8%) is lost. Over a third of careful games use the last row. Classic+ loses about 1 in 2,000.
4. **At 8 rows 4×8 would be harder than Hard, not between Classic+ and Hard.** Hard is the bigger puzzle, but its 11 rows leave 5.1 / 3.0 spare rows; 4×8 would leave 2.6 / 0.6. Spare rows decide who loses ([earlier finding 1](2026-11-28-difficulty-and-row-limits.md#findings)).
5. **The extra colour is blue,** which brings the blue/purple pair, the worst for colour-blind players, below Hard. [0004](../product/decisions/0004-peg-colours-and-shapes.md) rule 3 chose pink over blue for Classic+ to avoid exactly that. Shapes (◆ / ☾) carry it, as they do on Hard.
6. **Rerun note:** this run's Classic+ fixed-code sample had 2 of 20,000 careful games (0.01%) needing a 9th row, where the Classic+ note saw none. The loss rate is that small, not zero.

## Options

Spare rows are for a careful player (row limit minus average guesses); loss rates combine both swap samples (2,500 games).

| Level         | Rows | Worst case (tree) | Careful player loses (fixed / swap) | Spare rows (fixed / swap) |
| ------------- | ---- | ----------------- | ----------------------------------- | ------------------------- |
| Classic+      | 8    | 6                 | ~0.01% / ~0.05%                     | 3.0 / 1.1                 |
| **4×8**       | 8    | 7                 | ~0.07% / ~1.8%                      | 2.6 / 0.6                 |
| **4×8**       | 9    | 7                 | 0 / ~0.04%                          | 3.6 / 1.6                 |
| **4×8**       | 10   | 7                 | 0 / 0                               | 4.6 / 2.6                 |
| Hard (5 pegs) | 11   | 8                 | 0 / 0 (200 games)                   | 5.1 / 3.0                 |

- **8 rows:** an expert tier. Harder than Hard by spare rows; swap mode loses careful players regularly.
- **9 rows:** fits between Classic+ and Hard on both measures (fixed 3.0 → 3.6 → 5.1, swap 1.1 → 1.6 → 3.0) with near-zero careful losses, while the puzzle itself is harder than Classic+. This is the row limit that makes 4×8 a middle tier, if it is a new level.
- **10 rows:** close to Hard (4.6 vs 5.1 fixed), as the earlier note found; little reason to have both.

If 4×8 replaced Classic+ instead of joining it, 8 rows would keep every 4-peg level on the same board height but make it the hardest level in swap mode, so 9 is the safer choice there too.

Other costs, not measured here: blue below Hard (finding 5), and a fifth level in the difficulty picker, which was just reworked to fit four on narrow screens.
