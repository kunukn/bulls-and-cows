# 0015 — Settings run from what most players change to what few do

- **Updated:** 2026-12-17

## Context

The Settings drawer is one long column of stacked sections, and it grows with nearly every feature. New settings were added at the end, so the order said when a setting was built, not how often players want it. Board theme, one of the first things a player plays with, had sunk below switches few players ever touch.

## Decision

Settings are ordered by how many players will change them, with **Board theme** as the line between the two halves.

- **First, Language**, since the rest has to be readable.
- **Then what most players meet:** Appearance, Pegs, Sound, Minimal text, Auto check, High scores, Game hints.
- **Board theme**, the board's look, which most players try.
- **Below it, extras for players who go looking:** Focus mode (0020), Show timer, Sneaky computer (0013), Streak challenge (0019), Pink bulls, Game review (0014), Daily code (0012). The Daily code switch is here because it only hides the way in: it's on for new players, and few turn it off.
- **A new setting goes below Board theme** unless most players will want to change it. Within a half, place it next to the setting it's most like.

## Alternatives considered

- **Newest at the bottom.** No decision needed, but the order records history, and settings most players want end up below ones they never touch.
- **Alphabetical.** Easy to scan in one language, but the order changes with each of the 14 languages.
- **Group headings** (Look, Play, Extras). Says why each setting sits where it does, but adds headings to a 320px-wide drawer that is already long, and several settings fit more than one group.
- **Board theme at the top.** The most visual choice, but Language and Appearance decide whether the rest of the drawer can be read at all.

## Consequences

- The order lives in `src/components/layout/SettingsSheet.tsx`. Moving a setting is a change to this record's list.
- `.github/copilot-instructions.md` points here for where a new setting goes.
