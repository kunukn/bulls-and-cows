# A mode between Classic and Hard

- **Date:** 2026-11-28
- **Script:** [`difficulty-sim.ts`](difficulty-sim.ts) — `node docs/research/difficulty-sim.ts 2000`

## Question

Classic (4 pegs, 6 colours, 10 rows) can feel too easy. How hard would a 4-peg mode with 7 or 8 colours and 10 rows be, compared with Hard (5 pegs, 8 colours, 12 rows)?

## Method

2,000 simulated games per mode, random secret, fixed opener (AABC, or AABCD for 5 pegs; ABCD for Easy). Two solvers:

- **Consistent:** guesses a random code that fits all feedback so far. A proxy for a careful player, who never plays a guess the pins already rule out.
- **Greedy:** picks, from up to 250 sampled consistent codes, the guess that splits the remaining codes into the most feedback groups. Close to optimal.

Real players do worse than both: they sometimes play guesses the feedback already rules out, and they lose track of earlier rows. Read the numbers as a lower bound on human guesses.

## Results

| Mode                 | Codes  | Rows | Avg guesses (consistent / greedy) | Spare rows (consistent) | Over 6 guesses (consistent) | Over 7 | Worst |
| -------------------- | ------ | ---- | --------------------------------- | ----------------------- | --------------------------- | ------ | ----- |
| Easy 4×6, no repeats | 360    | 10   | 4.15 / 4.04                       | 5.9                     | 0.1%                        | 0.0%   | 7     |
| Classic 4×6          | 1,296  | 10   | 4.61 / 4.40                       | 5.4                     | 0.7%                        | 0.0%   | 7     |
| **4×7**              | 2,401  | 10   | 5.02 / 4.79                       | 5.0                     | 4.8%                        | 0.2%   | 8     |
| **4×8**              | 4,096  | 10   | 5.41 / 5.16                       | 4.6                     | 12.0%                       | 1.5%   | 9     |
| Hard 5×8             | 32,768 | 12   | 5.87 / 5.60                       | 6.1                     | 22.8%                       | 2.7%   | 9     |

No solver lost a game in any mode.

## Findings

1. **The row limit decides who loses, not the number of codes.** A player who never wastes a guess needs at most 9 rows in every mode. Losing comes from wasted guesses, and spare rows (row limit minus average guesses) are the room for them.
2. **4×8 in 10 rows is about as hard as Hard.** It averages 0.8 more guesses than Classic, where Hard averages 1.3 more. It has fewer spare rows than Hard (4.6 vs 6.1), because Hard's 12 rows make it forgiving. Hard is harder because 5 pegs are more to keep in your head, not because of its row limit.
3. **4×7 is a small step up:** about 0.4 more guesses than Classic.
4. **More colours slow the opening.** With 8 colours, early guesses often return 0–1 pins, so rows go into finding which colours are in the code rather than where they go.
5. **Classic feels easy because it has 5.4 spare rows,** so careless play still wins. Cutting rows adds pressure without new rules: with 7–8 rows, careful play almost always wins (0.7% of careful games needed more than 6 guesses, none more than 7), but careless play is punished.

## Options

| Option                        | Effect                                                     | Cost                                              |
| ----------------------------- | ---------------------------------------------------------- | ------------------------------------------------- |
| Classic with 7–8 rows         | Same puzzle, real pressure                                 | New mode or setting; nothing new to learn         |
| 4×7, 10 rows                  | Gentle step up                                             | A 7th colour (see below)                          |
| **4×7, 8 rows** (recommended) | Harder opening and less room for careless guesses          | A 7th colour; 3.0 spare rows for a careful player |
| 4×8, 8 rows                   | Real middle tier; 0.1% of careful games needed more than 8 | Close to Hard; two more colours                   |

**Colour constraint:** the tier order in `COLORS` makes blue the 7th colour. [Decision 0004](../product/decisions/0004-peg-colours-and-shapes.md) keeps the six-colour set free of pairs that colour-blind players confuse, and blue/purple is one. Shapes (blue is a diamond) keep it playable, as on Hard, but a 7- or 8-colour mode below Hard means updating 0004's rules.

The exact loss rate for 8-row variants was not simulated. Add the config to `CONFIGS` in the script and rerun before choosing.
