import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BoardTheme } from "@/features/game/boardThemes";
import {
  isClassicVariant,
  isDifficulty,
  isHardVariant,
  toCurrentDifficultyId,
  type ClassicVariant,
  type Difficulty,
  type HardVariant,
} from "@/features/game/logic";

export const COLOR_SCHEMES = ["dark", "light"] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number];

/* How colour pegs are told apart: hue, hue + moulded shape, or shape only (0004). */
export const PEG_STYLES = ["color", "colorShape", "shape"] as const;

export type PegStyle = (typeof PEG_STYLES)[number];

type SettingsStore = {
  difficulty: Difficulty;
  setDifficulty: (difficulty: Difficulty) => void;
  /*
   * The Classic variant last played: the one the level picker's middle
   * segment starts (0018).
   */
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
        if (isClassicVariant(difficulty)) {
          set({ difficulty, classicVariant: difficulty });
        } else if (isHardVariant(difficulty)) {
          set({ difficulty, hardVariant: difficulty });
        } else {
          set({ difficulty });
        }
      },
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
      isGameReviewEnabled: false,
      setGameReviewEnabled: (isGameReviewEnabled) =>
        set({ isGameReviewEnabled }),
      pegStyle: "color",
      setPegStyle: (pegStyle) => set({ pegStyle }),
      colorScheme: "dark",
      setColorScheme: (colorScheme) => set({ colorScheme }),
    }),
    {
      name: "app:settings",
      /*
       * v1: the Metal board ("gunmetal") was replaced by Felt (0007).
       * v2: the Shapes switch (isPegShapes) became the pegStyle choice (0004).
       * v3: level ids were named after their colour counts, and Hard became
       * a family; a player on the old Hard (now Hard 8) keeps it as the
       * variant the picker shows (0018).
       */
      version: 3,
      migrate: (persistedState, version) => {
        const { isPegShapes, ...state } = persistedState as SettingsStore & {
          isPegShapes?: boolean;
        };
        const boardTheme: string = state.boardTheme;
        if (version < 1 && boardTheme === "gunmetal") {
          state.boardTheme = "felt";
        }
        if (version < 2) {
          state.pegStyle = isPegShapes ? "colorShape" : "color";
        }
        if (version < 3) {
          const difficulty = toCurrentDifficultyId(state.difficulty);
          if (isDifficulty(difficulty)) state.difficulty = difficulty;

          const classicVariant = toCurrentDifficultyId(state.classicVariant);
          if (isClassicVariant(classicVariant)) {
            state.classicVariant = classicVariant;
          }
          if (isHardVariant(difficulty)) state.hardVariant = difficulty;
        }

        return state;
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
