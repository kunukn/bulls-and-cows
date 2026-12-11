# Share marks: how often good and bad luck show

- **Date:** 2026-12-11
- **Script:** [`share-marks.ts`](share-marks.ts): `node docs/research/share-marks.ts` (10,000 games, about 10 seconds). Try other cutoffs with `--lucky`, `--very-lucky`, `--unlucky`, `--very-unlucky` (row cutoffs as "1 in N") and `--lucky-codes`, `--very-lucky-codes` (codes possible before a winning guess); `--games` and `--seed` set the sample.

## Question

A shared daily result marks lucky rows with 🍀 or 🌈 and unlucky ones with ☔ or ⛈️ ([0012](../product/decisions/0012-daily-code.md)). How often does each show? Which cutoffs would make 🍀 and ☔, and 🌈 and ⛈️, equally common?

## Method

The careful player of `/_debug/share-simulation` (`simulateDailyGames`: every guess, the first too, is a random code that fits the clues) plays Classic daily games with 7 rows. The game's own `rateRows` rates every row. A rate is the share of games that show a mark at least once, as the debug page's filters count them. At `share.ts`'s own cutoffs the script checks every game's marks against the real `shareText`, so its restated rules can't drift from the app's.

## Results

At the cutoffs in `share.ts` (🍀 row 1 in 9 or a win from 5 codes, 🌈 row 1 in 50 or a win from 25 codes, ☔ 1 in 5, ⛈️ 1 in 5.5, 🪙 a win from 2 codes, 🎲 from 3 or 4), seed 1:

| Mark            | Games       | 1 game in |
| --------------- | ----------- | --------- |
| 🍀 Lucky        | 24.2% ± 0.8 | 4.1       |
| 🌈 Very lucky   | 4.0% ± 0.4  | 25        |
| ☔ Unlucky      | 5.0% ± 0.4  | 20        |
| ⛈️ Very unlucky | 2.2% ± 0.3  | 45        |
| 🎯 Locked in    | 58.3% ± 1.0 | 1.7       |
| 🪙 Coin flip    | 18.6% ± 0.8 | 5.4       |
| 🎲 Dice roll    | 11.5% ± 0.6 | 8.7       |

🍀 shows 4.9 times as often as ☔, and 🌈 1.8 times as often as ⛈️.

Games with a row at least this unlucky (atLeast ≤ 1 in N, rows that left more than one code):

| 1 in N | 3     | 4     | 4.5   | 5    | 5.5  | 6    | 6.5  | 7     |
| ------ | ----- | ----- | ----- | ---- | ---- | ---- | ---- | ----- |
| Games  | 44.9% | 34.5% | 22.6% | 7.1% | 2.2% | 0.5% | 0.1% | 0.03% |

The unluckiest row in 10,000 games was 1 in 7.2. Lucky rows have a long tail by comparison: 1.9% of games have a row at 1 in 50 and 0.7% at 1 in 100.

Bad-luck cutoffs that come closest to the good marks, with the good cutoffs unchanged:

- ⛈️ at **1 in 5.25** shows in 3.7% of games, about as often as 🌈 (4.0%).
- ☔ at **1 in 4.2**, with ⛈️ at 1 in 5.25, shows in 22.9%, about as often as 🍀 (24.2%).

## Findings

- **The bad-luck tail is short.** The worst pins are the largest group, and the largest group nearly always holds a seventh of the codes or more. So almost every unlucky row falls between 1 in 4 and 1 in 6, where a small step in the cutoff moves a lot of games: from 1 in 6 to 1 in 5.5, ⛈️ went from about 1 game in 200 to 1 in 45. Read a proposed bad-luck cutoff off the table above before trying it.
- **Even good and bad luck cost a principle.** ⛈️ can match 🌈 at 1 in 5.25 without trouble. But ☔ as common as 🍀 needs 1 in 4.2, and there it marks the _most common_ result of many openers. The largest group of pins after the opener is 1 in 4.15 for `abcd` (four colours), 1 in 4.09 for `aaab`, 1 in 4.70 for `aabc` and 1 in 5.06 for `aabb`. At 1 in 4.2 the likeliest result of an `aabc` or `aabb` opener gets ☔, which 0012 rules out ("the likeliest result isn't bad luck"). At today's 1 in 5, `aabb` (Knuth's opener) is already just inside.
- **To bring the pairs closer without that, make the lucky marks rarer** instead of the unlucky ones commoner. 🍀 has two sources that overlap: rows at 1 in 9 alone put it in 16.2% of games (`--lucky-codes 25`), and wins from 5 codes alone in 9.5% (`--lucky 49.9`). Both cutoffs have to move to bring 🍀 near ☔'s 5%.
- The simulated player guesses at random among the codes that fit, the first guess too. A player who opens with four colours sees fewer ☔ (0012: "more with a random opener"), so this sample overstates ☔ a little for most people.
