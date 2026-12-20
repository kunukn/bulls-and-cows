import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BOARD_THEMES, type BoardTheme } from "@/features/game/boardThemes";
import {
  isClassicVariant,
  isDifficulty,
  isEasyVariant,
  isHardVariant,
  type ClassicVariant,
  type Difficulty,
  type EasyVariant,
  type HardVariant,
} from "@/features/game/logic";

export const COLOR_SCHEMES = ["dark", "light"] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number];

/*
 * How colour pegs are told apart: by hue, by a moulded mark (a shape, a number
 * or a pet), or by both. Without hue, marked pegs are all the same neutral
 * plastic, and plain ones are told apart by how light their grey is (0004).
 */
export const PEG_STYLES = [
  "color",
  "colorShape",
  "colorNumbers",
  "colorPets",
  "grey",
  "shape",
  "numbers",
  "pets",
] as const;

export type PegStyle = (typeof PEG_STYLES)[number];

/* What a peg's head carries. A plain head carries nothing. */
export const PEG_MARKS = ["plain", "shape", "numbers", "pets"] as const;

export type PegMarkKind = (typeof PEG_MARKS)[number];

/* A Record, so a new peg style doesn't typecheck until it is placed here. */
const PEG_STYLE_PARTS: Record<
  PegStyle,
  { mark: PegMarkKind; isColored: boolean }
> = {
  color: { mark: "plain", isColored: true },
  colorShape: { mark: "shape", isColored: true },
  colorNumbers: { mark: "numbers", isColored: true },
  colorPets: { mark: "pets", isColored: true },
  grey: { mark: "plain", isColored: false },
  shape: { mark: "shape", isColored: false },
  numbers: { mark: "numbers", isColored: false },
  pets: { mark: "pets", isColored: false },
};

export function getPegMark(pegStyle: PegStyle): PegMarkKind {
  return PEG_STYLE_PARTS[pegStyle].mark;
}

/* No peg shows its hue, so a colour's name means nothing to the player. */
export function isNeutralPegStyle(pegStyle: PegStyle): boolean {
  return !PEG_STYLE_PARTS[pegStyle].isColored;
}

/* The peg style for a mark with or without colour. */
export function toPegStyle(mark: PegMarkKind, isColored: boolean): PegStyle {
  const style = PEG_STYLES.find((pegStyle) => {
    const parts = PEG_STYLE_PARTS[pegStyle];

    return parts.mark === mark && parts.isColored === isColored;
  });

  // Never missing: settings.test.ts checks every mark both ways.
  return style ?? "color";
}

type SettingsStore = {
  difficulty: Difficulty;
  setDifficulty: (difficulty: Difficulty) => void;
  /*
   * The Easy variant last played: the one the level picker's first segment
   * starts (0018).
   */
  easyVariant: EasyVariant;
  /* The Classic variant last played, for the picker's middle segment (0018). */
  classicVariant: ClassicVariant;
  /* The Hard variant last played, for the picker's last segment (0018). */
  hardVariant: HardVariant;
  boardTheme: BoardTheme;
  setBoardTheme: (boardTheme: BoardTheme) => void;
  /* Display only: the game clock keeps running for high scores either way. */
  isTimerVisible: boolean;
  setTimerVisible: (isTimerVisible: boolean) => void;
  /* Icons instead of words; hidden text stays in aria-label / title. */
  isMinimalText: boolean;
  setMinimalText: (isMinimalText: boolean) => void;
  /* Check the guess as soon as the last peg is placed; off by default (0008). */
  isAutoSubmit: boolean;
  setAutoSubmit: (isAutoSubmit: boolean) => void;
  /* Sound effects (pegs, checks, game end); on by default (0002). */
  isSoundEnabled: boolean;
  setSoundEnabled: (isSoundEnabled: boolean) => void;
  /* Offer to save a qualifying win under a name; on by default (0010). */
  isHighScoresEnabled: boolean;
  setHighScoresEnabled: (isHighScoresEnabled: boolean) => void;
  /* Tyr's deduced hints and the shield bull; on by default (0011). */
  isHintsEnabled: boolean;
  setHintsEnabled: (isHintsEnabled: boolean) => void;
  /* The daily code's row and help; /daily stays reachable (0012). */
  isDailyEnabled: boolean;
  setDailyEnabled: (isDailyEnabled: boolean) => void;
  /* Pink bull pegs instead of black, for players who find black hard to see. */
  isPinkBull: boolean;
  setPinkBull: (isPinkBull: boolean) => void;
  /* The computer may swap the code after each guess, never lying (0013). */
  isSwapEnabled: boolean;
  setSwapEnabled: (isSwapEnabled: boolean) => void;
  /* A practice win streak caps rows on the next board (0019). */
  isStreakRowsEnabled: boolean;
  setStreakRowsEnabled: (isStreakRowsEnabled: boolean) => void;
  /*
   * The level picker and daily link move into a header menu, leaving the
   * board alone on the page; off by default (0020).
   */
  isFocusMode: boolean;
  setFocusMode: (isFocusMode: boolean) => void;
  /* Marks and counts on a finished practice board; off by default (0014). */
  isGameReviewEnabled: boolean;
  setGameReviewEnabled: (isGameReviewEnabled: boolean) => void;
  pegStyle: PegStyle;
  setPegStyle: (pegStyle: PegStyle) => void;
  /* App interface only; board themes and printing ignore it (0006). */
  colorScheme: ColorScheme;
  setColorScheme: (colorScheme: ColorScheme) => void;
};

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      // Easy for first-time visitors; a saved choice still wins on rehydrate.
      difficulty: "easy",
      setDifficulty: (difficulty) => {
        if (isEasyVariant(difficulty)) {
          set({ difficulty, easyVariant: difficulty });
        } else if (isClassicVariant(difficulty)) {
          set({ difficulty, classicVariant: difficulty });
        } else if (isHardVariant(difficulty)) {
          set({ difficulty, hardVariant: difficulty });
        } else {
          set({ difficulty });
        }
      },
      easyVariant: "easy",
      classicVariant: "classic6",
      hardVariant: "hard6",
      boardTheme: "neon",
      setBoardTheme: (boardTheme) => set({ boardTheme }),
      // Off for first-time visitors; a saved choice still wins on rehydrate.
      isTimerVisible: false,
      setTimerVisible: (isTimerVisible) => set({ isTimerVisible }),
      isMinimalText: false,
      setMinimalText: (isMinimalText) => set({ isMinimalText }),
      isAutoSubmit: false,
      setAutoSubmit: (isAutoSubmit) => set({ isAutoSubmit }),
      isSoundEnabled: true,
      setSoundEnabled: (isSoundEnabled) => set({ isSoundEnabled }),
      isHighScoresEnabled: true,
      setHighScoresEnabled: (isHighScoresEnabled) =>
        set({ isHighScoresEnabled }),
      isHintsEnabled: true,
      setHintsEnabled: (isHintsEnabled) => set({ isHintsEnabled }),
      isDailyEnabled: true,
      setDailyEnabled: (isDailyEnabled) => set({ isDailyEnabled }),
      isPinkBull: false,
      setPinkBull: (isPinkBull) => set({ isPinkBull }),
      isSwapEnabled: false,
      setSwapEnabled: (isSwapEnabled) => set({ isSwapEnabled }),
      isStreakRowsEnabled: false,
      setStreakRowsEnabled: (isStreakRowsEnabled) =>
        set({ isStreakRowsEnabled }),
      isFocusMode: false,
      setFocusMode: (isFocusMode) => set({ isFocusMode }),
      isGameReviewEnabled: false,
      setGameReviewEnabled: (isGameReviewEnabled) =>
        set({ isGameReviewEnabled }),
      pegStyle: "colorPets",
      setPegStyle: (pegStyle) => set({ pegStyle }),
      colorScheme: "dark",
      setColorScheme: (colorScheme) => set({ colorScheme }),
    }),
    {
      name: "app:settings",
      version: 2,
      /*
       * No migrations: a save of another version starts fresh. Returning an
       * empty save (rather than leaving migrate out) drops it without
       * zustand's console error, and rewrites storage at this version.
       */
      migrate: () => ({}) as SettingsStore,
      /*
       * A saved level, board theme or peg style the game doesn't have (renamed
       * or removed) falls back to the default instead of breaking the page.
       */
      merge: (persisted, current) => {
        const state = { ...current, ...(persisted as Partial<SettingsStore>) };

        return {
          ...state,
          difficulty: isDifficulty(state.difficulty)
            ? state.difficulty
            : current.difficulty,
          easyVariant: isEasyVariant(state.easyVariant)
            ? state.easyVariant
            : current.easyVariant,
          classicVariant: isClassicVariant(state.classicVariant)
            ? state.classicVariant
            : current.classicVariant,
          hardVariant: isHardVariant(state.hardVariant)
            ? state.hardVariant
            : current.hardVariant,
          boardTheme: BOARD_THEMES.includes(state.boardTheme)
            ? state.boardTheme
            : current.boardTheme,
          pegStyle: PEG_STYLES.includes(state.pegStyle)
            ? state.pegStyle
            : current.pegStyle,
        };
      },
    },
  ),
);

// Matches --background per scheme, for the browser toolbar.
const THEME_COLORS: Record<ColorScheme, string> = {
  dark: "#0f172a",
  light: "#f1f5f9",
};

/* Mirror the scheme onto <html> so `light-dark()` tokens in index.css follow it. */
export function applyColorScheme(colorScheme: ColorScheme) {
  document.documentElement.dataset.colorScheme = colorScheme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[colorScheme]);
}

/*
 * persist hydrates synchronously from localStorage, so this runs before the
 * first render and a returning light-mode player sees no dark flash.
 */
applyColorScheme(useSettings.getState().colorScheme);
useSettings.subscribe((state, previous) => {
  if (state.colorScheme !== previous.colorScheme) {
    applyColorScheme(state.colorScheme);
  }
});
