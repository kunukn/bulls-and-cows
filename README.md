# <img src="public/favicon.svg" width="32" height="32" align="absmiddle" alt="bull logo" /> Tyr & Ko

[![License: 0BSD](https://img.shields.io/badge/license-0BSD-green.svg)](LICENSE)
[![Live](https://img.shields.io/badge/live-tyrko.app-blue)](https://www.tyrko.app/)

**Crack the computer's secret colour code before you run out of guesses.**

A code-breaking game inspired by Mastermind. Each guess earns **bulls** (black:
right colour, right spot) and **cows** (white: right colour, wrong spot). The
pegs don't say which spot they mean — that's the puzzle.

The name is Danish: _tyr_ is bull, _ko_ is cow — the classic game
Bulls & Cows, in the language of the maker.

## <img src="docs/icons/try-it.svg" width="24" height="24" align="absmiddle" alt="" /> Try It

**[www.tyrko.app](https://www.tyrko.app)** · [kunukn.github.io/bulls-and-cows](https://kunukn.github.io/bulls-and-cows) · [itch.io](https://kunukn.itch.io/tyr-and-ko)

<img src="docs/qr-live-demo.png" alt="QR code for live demo" width="198" />

## <img src="docs/icons/whats-inside.svg" width="24" height="24" align="absmiddle" alt="" /> What's Inside

| Difficulty | Pegs | Colours | Guesses | Repeats |
| ---------- | ---- | ------- | ------- | ------- |
| Easy 4     | 4    | 4       | 6       | No      |
| Easy       | 4    | 6       | 10      | No      |
| Easy Mini  | 4    | 6       | 6       | No      |
| Classic 4  | 4    | 4       | 8       | Yes     |
| Classic    | 4    | 6       | 8       | Yes     |
| Classic 7  | 4    | 7       | 8       | Yes     |
| Classic 8  | 4    | 8       | 8       | Yes     |
| Hard       | 5    | 6       | 9       | Yes     |
| Hard 7     | 5    | 7       | 9       | Yes     |
| Hard 8     | 5    | 8       | 10      | Yes     |

- <img src="docs/icons/daily-code.svg" width="20" height="20" align="absmiddle" alt="" /> **Daily code** — one code a day, the same for everyone, with one try. After 10 wins in a row, the code has one row fewer.
  Its own streaks and stats, and a spoiler-free result grid to share.
- <img src="docs/icons/high-scores.svg" width="20" height="20" align="absmiddle" alt="" /> **High scores** — top 10 per difficulty, ranked by fewest guesses, then
  fastest time. Turn off the name prompt in Settings if you only want to play.
- <img src="docs/icons/stats.svg" width="20" height="20" align="absmiddle" alt="" /> **Stats** — every finished practice game counts, saved score or not:
  played, win rate, current and best streak, and a chart of wins by number of
  guesses. Kept per difficulty, with Sneaky computer games apart.
- <img src="docs/icons/hints.svg" width="20" height="20" align="absmiddle" alt="" /> **Hints** — Tyr, the bull on the code shield, points out what your clues
  prove so far: colours in or out, settled slots, repeats.
- <img src="docs/icons/game-review.svg" width="20" height="20" align="absmiddle" alt="" /> **Game review** — after a practice game, marks each guess by whether it
  fit your clues, missed one or told you nothing new. Wide screens also show
  how many codes were still possible.
- <img src="docs/icons/sneaky-computer.svg" width="20" height="20" align="absmiddle" alt="" /> **Sneaky computer** — the computer may switch its code after each guess
  to dodge you. It plays fair: every code it picks fits all your pegs.
- <img src="docs/icons/make-it-yours.svg" width="20" height="20" align="absmiddle" alt="" /> **Make it yours** — six board themes, dark or light mode, pegs with
  shapes, numbers or pets, with or without colour (colour-blind friendly), pink bulls, minimal text, sound,
  auto check and an optional timer.
- <img src="docs/icons/works-offline.svg" width="20" height="20" align="absmiddle" alt="" /> **Works offline** — installable app; scores and settings are stored
  locally in your browser. Export your stats to a file and import them on
  another device; they merge with what's already there.
- <img src="docs/icons/languages.svg" width="20" height="20" align="absmiddle" alt="" /> **14 languages** — English, 简体中文, हिन्दी, Español, العربية (right-to-left), Français, বাংলা, Português, Русский, Bahasa Indonesia, Deutsch, 日本語, Kiswahili, Dansk.
- <img src="docs/icons/keyboard.svg" width="20" height="20" align="absmiddle" alt="" /> **Keyboard support** — `1`–`8` add a colour, `Backspace` undoes, `Enter`
  checks the row.

## <img src="docs/icons/develop.svg" width="24" height="24" align="absmiddle" alt="" /> Develop

```bash
pnpm install
pnpm dev        # http://localhost:5180
pnpm test       # Vitest watch
pnpm check      # typecheck + lint (oxlint)
pnpm format     # oxfmt, whole repo
pnpm build
```

Built with React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui and XState.

Every push to `main` deploys to Vercel ([www.tyrko.app](https://www.tyrko.app))
through its GitHub integration; pull requests get preview URLs.
`.github/workflows/ci.yml` runs the checks and tests on every push and pull
request; on `main` it then publishes a hash-routed mirror to GitHub Pages.

The [itch.io page](https://kunukn.itch.io/tyr-and-ko) is uploaded by hand as
a ZIP. itch serves the game from a subfolder inside an iframe, so it needs
relative paths and hash routing. The ZIP is named after the commit, which
itch shows on its edit page; the same hash is in the game's Settings footer.

```bash
pnpm itch:zip   # → .temp/tyrko-itch-<commit>.zip
```
