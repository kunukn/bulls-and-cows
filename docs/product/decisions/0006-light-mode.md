# 0006 — Light mode for the interface, and always light when printing

- **Updated:** 2026-12-17

## Context

Printers drop background colours, so a dark page (high scores, a finished game) prints as pale text on white paper. Some players also prefer a light interface.

## Decision

An **Appearance** choice in Settings, **Dark** or **Light** (Dark by default), sets the app interface. It is a segmented native radio group rather than a Light mode switch: a switch can't grow to a third System option, and a Dark mode switch would be on by default. Printing is always light, whatever the setting. Board themes are not affected: the board keeps its look in both modes (0007).

## Alternatives considered

- **Print-only light styles.** Fixes printing, but gives players no light option on screen.
- **Follow the system setting (`prefers-color-scheme`).** Would flip dark players to light without asking; the game's identity is dark. Could be a third option later.
- **A Light mode or Dark mode switch.** Can't hold a System option. Named "Light mode" it is off by default; named "Dark mode" it is more familiar but on by default. "Theme" was also ruled out: it clashes with board themes.
- **Board themes that follow light mode.** Each board theme is tuned so white cows and black bulls read clearly; light boards are separate themes instead (0007).

## Consequences

- Colours come from tokens in `src/index.css`, each `light-dark(<light>, <dark>)`. `color-scheme` on `<html>` picks the side (`data-color-scheme`, set from the settings store). Components use token classes (`bg-card`, `text-subtle`, `text-muted-foreground`…), not raw `slate-*` classes.
- The checked option of a radio group (segmented controls, board theme cards) uses the `--selected` tokens: in Light a sky tint with a sky edge, since a darker grey on white reads as disabled; in Dark a lighter slate, which reads as lit.
- Board parts must use `--board-*` tokens. Lightning CSS polyfills `light-dark()` with variables that resolve at `:root`, in dev and in the build (`css.transformer` in `vite.config.ts`), so an app token inside the board would follow the page scheme.
- Fixed-colour buttons (green Check, amber Save) and peg overlays stay the same in both modes. The exception is pegs without colour (0004): slate in Dark, ivory in Light, on the board too.
