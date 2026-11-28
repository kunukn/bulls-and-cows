# Classic+: is 4 pegs, 7 colours, 8 rows fair?

- **Date:** 2026-11-29
- **Follows:** [2026-11-28-difficulty-and-row-limits](2026-11-28-difficulty-and-row-limits.md), which recommended 4×7 with 8 rows as a middle tier but did not simulate it.
- **Scripts** (same as the earlier note, now with Classic+):
  - [`difficulty-sim.ts`](difficulty-sim.ts): `node docs/research/difficulty-sim.ts 2000` (about 5 minutes)
  - [`swap-solvability.ts`](swap-solvability.ts): `node docs/research/swap-solvability.ts 500 classic,classicPlus` (about a minute)
  - [`classic-rows.ts`](classic-rows.ts): `node docs/research/classic-rows.ts` (about a minute)

## Question

Classic+ is Classic (4 pegs, repeats, 8 rows) with a seventh colour, pink. Is every game winnable, including with Sneaky computer (swap mode, [0013](../product/decisions/0013-swap-mode.md)) on? How tight is it for a careful player?

The swap and row scripts import the game's own `logic.ts`, so they measure the shipped rules: pink as the 7th colour, `scoreGuess` and `dodgeSecret`. Methods are as in the earlier note.

## Results

### Always winnable

`swap-solvability.ts` builds a minimax strategy tree and walks it for **every** one of the 2,401 codes:

| Guesses needed | 1   | 2   | 3   | 4   | 5     | 6   | 7+  |
| -------------- | --- | --- | --- | --- | ----- | --- | --- |
| Codes          | 1   | 8   | 71  | 538 | 1,515 | 268 | 0   |

The worst case is **6 of 8 rows**. Swap mode only shows pins some fixed code would earn, so it inherits that bound: replayed against the real `dodgeSecret` (500 games), the tree never needed more than 6 either. Every Classic+ game, fixed or swapping, can be won with 2 rows to spare.

### Fixed code

`difficulty-sim.ts`, 2,000 games per solver:

| Mode         | Codes | Rows | Avg guesses (consistent / greedy) | Spare rows (consistent) | Over 6 | Over 7 | Lost |
| ------------ | ----- | ---- | --------------------------------- | ----------------------- | ------ | ------ | ---- |
| Classic 4×6  | 1,296 | 8    | 4.58 / 4.40                       | 3.4                     | 0.8%   | 0      | 0    |
| Classic+ 4×7 | 2,401 | 8    | 5.04 / 4.76                       | 3.0                     | 4.2%   | 0.2%   | 0    |

### Careful player

`classic-rows.ts`: AABC opener, then a random code that fits every pin. 20,000 fixed-code games, 2,000 swap games.

| Guesses needed  | ≤4    | 5     | 6     | 7     | 8     | 9     |
| --------------- | ----- | ----- | ----- | ----- | ----- | ----- |
| Classic, fixed  | 42.7% | 43.7% | 12.7% | 0.89% | 0.03% | 0     |
| Classic+, fixed | 26.9% | 43.2% | 25.4% | 4.25% | 0.24% | 0     |
| Classic, swap   | 0     | 0.95% | 76.6% | 22.2% | 0.35% | 0     |
| Classic+, swap  | 0     | 0     | 19.5% | 73.3% | 7.0%  | 0.25% |

Averages: Classic 4.62 fixed / 6.22 swap; Classic+ 5.02 fixed / 6.88 swap. In the 500 swap games of `swap-solvability.ts` the careful player never needed a 9th row (average 6.91).

## Findings

1. **Classic+ is fair: every game is winnable within 6 guesses, swap mode included,** leaving 2 rows over perfect play. Classic's margin is 3 (worst case 5).
2. **With a fixed code it is a real but gentle step up.** The careful player needs about 0.4 more guesses than in Classic and keeps 3.0 spare rows (Classic: 3.4). No careful game was lost.
3. **Swap mode is where it bites.** A careful player averages 6.9 guesses, about 1.1 spare rows (Classic: 1.8), and 5 of 2,000 games (0.25%) needed a 9th row, which is a loss at 8. Classic lost none. The careful player is a proxy that never plans a guess. A player who picks guesses to split the remaining codes does better: the strategy tree never needed more than 6.

## Options

| Rows  | Worst case | Careful player loses (fixed / swap) | Spare rows (fixed / swap) |
| ----- | ---------- | ----------------------------------- | ------------------------- |
| **8** | 6 of 8     | 0 / ~0.25%                          | 3.0 / 1.1                 |
| 9     | 6 of 9     | 0 / 0                               | 4.0 / 2.1                 |

9 rows would give Classic+ more spare rows than Classic (3.4) with a fixed code. Since [the row limit decides who loses](2026-11-28-difficulty-and-row-limits.md#findings), that would make it more forgiving than the level below it, not harder.

## Outcome

**Classic+ ships with 8 rows**, the same as Classic (`DIFFICULTIES.classicPlus` in `src/features/game/logic.ts`). It is always winnable, a step harder than Classic with a fixed code, and in swap mode, which players opt into to make the game harder, a careless guess costs more. Pink is the 7th colour, not blue ([0004](../product/decisions/0004-peg-colours-and-shapes.md)).
