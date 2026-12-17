# Streak rows: how few rows each level can have

- **Date:** 2026-12-17
- **Follows:** [2026-11-29-four-by-eight](2026-11-29-four-by-eight.md) and [2026-12-10-hard-family](2026-12-10-hard-family.md), whose strategy trees sampled their guesses, so their worst cases are upper bounds only.
- **Scripts:**
  - [`min-rows.ts`](min-rows.ts): `node docs/research/min-rows.ts easy:5,classic6:5,classic6:4,classic7:6,classic7:5,classic8:6,classic8:5 400` (under a minute; Classic 8 in 6 rows takes about 30 seconds)
  - [`streak-rows.ts`](streak-rows.ts): `node docs/research/streak-rows.ts 5000 1000 easy,classic6,classic7,classic8` and `node docs/research/streak-rows.ts 2000 500 hard6,hard7,hard8` (a few minutes, and about ten for the Hard family)

## Question

A practice switch caps up to two rows on a win streak ([0019](../product/decisions/0019-streak-rows.md)). How many rows can each level lose and stay always winnable, Sneaky computer ([0013](../product/decisions/0013-swap-mode.md)) included? How often does a careful player lose on each capped board?

## Method

**The fewest rows (`min-rows.ts`)** searches for a strategy that cracks every code within N guesses: a guess that leaves every pin group solvable in N − 1. It tries one opener per repeat shape, in the order AAAA, AAAB, AABB, AABC, ABCD, and stops at the first that works, then at each step the guesses whose worst pin group is smallest, up to 60 or 400 of them. A set larger than N guesses can hold (one guess wins, each of the other 13 pin results needs its own subtree) is rejected outright. A strategy found proves N winnable. None found proves N too few only when no step was cut short; the script says which. The Sneaky computer only shows pins some fixed code would also give, so a row limit winnable against every fixed code is winnable against it too.

**The careful player (`streak-rows.ts`)** opens with AABC (AABCD on 5 pegs, ABCD on Easy), then guesses a random code that fits every pin so far, with the game's own `scoreGuess` and `dodgeSecret`. Each game is played to the end; a game "loses at N rows" when it needed more than N guesses.

## Results

### The fewest rows

| Level     | Winnable within     | Not winnable within | First opener that worked |
| --------- | ------------------- | ------------------- | ------------------------ |
| Easy      | 5                   | (not searched)      | ABCD                     |
| Classic   | 5                   | 4 (exhaustive)      | AAAB                     |
| Classic 7 | 6                   | 5 not settled (cut) | AAAA                     |
| Classic 8 | **6**               | **5** (exhaustive)  | AAAB                     |
| Hard      | 6 (2026-12-10 tree) | (not searched)      |                          |
| Hard 7    | 7 (2026-12-10 tree) | (not searched)      |                          |
| Hard 8    | 8 (2026-11-29 tree) | (not searched)      |                          |

The Hard family's 7,776 to 32,768 codes are too many for `min-rows.ts`'s table of every pair of codes; their numbers are the earlier notes' strategy trees, still upper bounds.

### The careful player

Share of games lost at each row limit, fixed code / Sneaky computer:

| Level     | Games         | Avg guesses | Full rows   | −1 row         | −2 rows         | −3 rows        |
| --------- | ------------- | ----------- | ----------- | -------------- | --------------- | -------------- |
| Easy      | 5,000 / 1,000 | 4.12 / 5.55 | 10: 0 / 0   | 9: 0 / 0       | 8: 0 / 0        | 7: 0 / 0       |
| Classic   | 5,000 / 1,000 | 4.61 / 6.21 | 8: 0 / 0    | 7: 0 / 0.2%    | 6: 1.0% / 21%   | 5: 13% / 99%   |
| Classic 7 | 5,000 / 1,000 | 5.03 / 6.93 | 8: 0 / 0    | 7: 0.2% / 8.8% | 6: 4.8% / 85%   | 5: 30% / 100%  |
| Classic 8 | 5,000 / 1,000 | 5.41 / 7.39 | 8: 0 / 1.4% | 7: 1.7% / 38%  | 6: 13% / 99.7%  | 5: 46% / 100%  |
| Hard      | 2,000 / 500   | 5.10 / 6.91 | 9: 0 / 0    | 8: 0 / 0       | 7: 0.05% / 7.4% | 6: 2.5% / 84%  |
| Hard 7    | 2,000 / 500   | 5.45 / 7.44 | 9: 0 / 0    | 8: 0 / 1.2%    | 7: 0.25% / 43%  | 6: 9.9% / 100% |
| Hard 8    | 2,000 / 500   | 5.85 / 8.03 | 10: 0 / 0   | 9: 0 / 0       | 8: 0.1% / 14%   | 7: 3.7% / 90%  |

## Findings

1. **Every level stays always winnable with two rows fewer.** Classic 8 needs 6 guesses at most, not the 7 the sampled tree found, and 5 is too few. Hard 7 and Hard 8 have no proven margin left at two rows fewer: the known strategies need the last row.
2. **Two rows fewer is a real challenge on the Classic family, not a wall:** from 1% (Classic) to 13% (Classic 8) of careful games lost with a fixed code. Easy stays easy: no careful game needed more than 7 guesses.
3. **The Hard family barely feels two rows fewer** with a fixed code (0.05% to 0.25% of careful games lost), because its row limits were set for the Sneaky computer. A third row would bite (2.5% to 9.9%), but only Hard's 6 rows are proven winnable; Hard 7 at 6 and Hard 8 at 7 are below their known strategies.
4. **Against the Sneaky computer two rows fewer is a wall** on Classic 7 and Classic 8 (85% and 99.7% of careful games lost), and one row fewer is already the hardest board in the game on Classic 8 (38%). One row fewer stays mild on the Hard family (0 to 1.2%).

## Outcome

Streak challenge ([0019](../product/decisions/0019-streak-rows.md)) caps up to two rows with a fixed code, one against the Sneaky computer. `ALWAYS_WITHIN.classic8` in `src/features/game/bullLines.ts` is 6.
