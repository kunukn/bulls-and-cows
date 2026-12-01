# Bugs

Out-of-scope bugs found during development. Newest at the bottom.

2026-12-01
Component: .github/skills/browse-app/SKILL.md
Expected: The skill matches `DIFFICULTIES` in `src/features/game/logic.ts`: four levels including `classicPlus` (4 pegs, 7 colours), and a 10-row limit on hard.
Actual: It lists only `easy`, `classic` and `hard` (URL table, palette keys, `app:highscores` shape), has no Classic+ key map, and says hard runs out after 11 guesses.
Repro: Run `/browse-app` and compare the "URLs", "Input" and "Losing" sections with the difficulty picker on `/`.
Workaround: Read the palette button names and row count from the accessibility snapshot.
