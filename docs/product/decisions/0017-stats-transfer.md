# 0017 — Stats move between devices as a file, merged on import

- **Updated:** 2026-12-12

## Context

Stats live in one browser (0012, 0016). A player with a phone and a laptop has two sets of stats, and a new phone starts from zero. There's no server to sync them, and few players will ever need to move them, so whatever does it should stay out of everyone else's way.

## Decision

**Export** saves the stats as a file; **Import** adds a file's stats to this device's.

- **Quiet, at the foot of High scores.** Two muted text links, Export and Import, in the row with Clear all scores, on both the practice and daily lists; icons in minimal text. Their tooltips say what they're for. Export shows only when there's something to export: a finished daily code, a listed run or a counted practice game. Import always shows: a new device, with nothing yet, is where it's needed most.
- **A file, through the browser's own download and file picker.** `tyrko-stats-<date>.json`. It travels like any file: AirDrop, Files, email, a USB stick.
- **What's in it:** every finished daily code, and the practice high score lists and stats, swap mode's included. Not games in progress, not settings: those belong to the device.
- **Import merges, never replaces,** so playing on both devices between transfers loses nothing, and importing the same file twice changes nothing.
  - Daily codes: days from both. A day both devices played keeps this device's result: a daily code gets one try (0012).
  - An imported day counts as played here too: the file carries results, not boards, and the daily page doesn't deal a day with a result again (0012).
  - High score lists: both in one, each run once (by its id), cut back to the best ten.
  - Practice stats are running totals (0016), which can't be added up without counting a game twice, so per difficulty the device with more games played wins.
- **No question first.** Import only adds, so there's nothing to confirm. A line beside the links says "Stats imported", or "Not a stats file" when it isn't one.
- **A file format built to grow.** The file has its own shape, not a copy of localStorage, so a store can change how it saves without old files going stale. It's objects with named fields all the way down: a section per feature, days keyed by number, list entries with ids. A new field or section is just added, and an app that doesn't know it ignores it. `version` changes only when a field changes meaning; a file from a newer version is refused rather than half read. So is one missing a section, or with a section of the wrong type, so a file that would add nothing never says "Stats imported". Inside a section, an invalid day or entry is dropped while the rest imports.

## Alternatives considered

- **Replace on import.** Simplest to explain, but games played on this device since the last transfer would be lost, and a mixed-up file choice would wipe everything.
- **Copy and paste a text.** No files, but two years of daily codes is about 40 KB of text: clumsy in a chat app and easy to cut short.
- **In the Settings drawer.** Out of the way too, but far from the stats it moves, at the end of an already long drawer (0015).
- **Sync through a server or an account.** Automatic, but the game has no server (0003, 0012), and an account is a lot to ask for a rarely used feature.
- **Add practice totals together on import.** Right the first time, but importing the same file again would count every game twice.

## Consequences

- The format lives in `src/features/highscores/transfer.ts`; the links in `src/features/highscores/components/StatsTransfer.tsx`.
- A new stats feature should add its own section to the file, with a reader that skips what's invalid.
- Guarded by `src/features/highscores/transfer.test.ts` (the file's shape, merging each kind of stat, importing twice, and broken or newer files) and `src/features/highscores/components/StatsTransfer.test.tsx` (what the player is told, when Export shows, and that a refused file changes nothing).
