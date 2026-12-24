# Bugs

Out-of-scope bugs found during development. Newest at the bottom.

```text
2026-12-24
Component: e2e/game.spec.ts ("plain pegs turn into different greys without colour, and the choice is kept")
Expected: `pnpm e2e` passes
Actual: The test fails. It assumes Plain is the default peg mark, but 6634075 made Pets the default, so the pegs are slate instead of grey
Repro: pnpm e2e -g "plain pegs turn into different greys"
Workaround: none; the test should pick Plain in Settings before turning Colour off
```
