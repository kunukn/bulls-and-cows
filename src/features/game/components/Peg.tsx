import {
  COLORS,
  type Color,
  type Difficulty,
  paletteFor,
} from "@/features/game/logic";
import { useGameSelector } from "@/features/game/machine-context";
import {
  isNeutralPegStyle,
  type PegStyle,
  useSettings,
} from "@/features/game/store/settings";
import { cn } from "@/utils/cn";
import { PegMark } from "./PegMark";
import { PEG_SIZE } from "./rowLayout";

/* Insert animations (keyframes in index.css); literal for Tailwind's scanner. */
export const PEG_INSERT_ANIMATIONS = [
  "motion-safe:animate-peg-pop",
  "motion-safe:animate-peg-drop",
  "motion-safe:animate-peg-ripple",
  "motion-safe:animate-peg-tip",
  "motion-safe:animate-peg-rattle",
] as const;

/*
 * Stable unsigned 32-bit hash of a placed peg. Integer hash (xorshift-multiply),
 * not a linear sum: a linear seed lines up with palette order, e.g. red, blue,
 * green, yellow all got one variant.
 */
export function hashPeg(rowNumber: number, slot: number, color: Color): number {
  let hash = (rowNumber * 31 + slot) * 31 + COLORS.indexOf(color);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash ^= hash >>> 16;

  return hash >>> 0;
}

/*
 * Varies the insert animation across slots without Math.random(): the same
 * slot and colour always get the same variant, so re-renders stay pure.
 */
export function pickInsertAnimation(
  rowNumber: number,
  slot: number,
  color: Color,
): string {
  return PEG_INSERT_ANIMATIONS[
    hashPeg(rowNumber, slot, color) % PEG_INSERT_ANIMATIONS.length
  ];
}

/* Literal class names so Tailwind's scanner picks them up. */
export const PEG_CLASS: Record<Color, string> = {
  red: "bg-peg-red",
  blue: "bg-peg-blue",
  green: "bg-peg-green",
  yellow: "bg-peg-yellow",
  purple: "bg-peg-purple",
  orange: "bg-peg-orange",
  pink: "bg-peg-pink",
  cyan: "bg-peg-cyan",
};

/*
 * Marked pegs without colour (Shape, Numbers, Pets; 0004): every colour shares
 * one neutral plastic (ivory in light, slate in dark; tokens in index.css),
 * with a thin ring so the pegs still stand out on light boards and the light
 * app theme.
 */
const NEUTRAL_PEG_CLASS = "bg-(--peg-shape-only-head) ring-1 ring-black/25";

/*
 * Plain pegs without colour (0004). The ring is a mid grey, so it shows around
 * the darkest peg on a dark board and around the lightest on a light one.
 */
const GREY_PEG_CLASS = "ring-1 ring-zinc-500";

/*
 * OKLCH lightness of a level's first and last grey. Any darker and the first
 * blends into the Classic board, leaving only its ring, like an empty hole.
 */
const GREY_DARKEST = 0.35;
const GREY_LIGHTEST = 0.97;

/*
 * Even steps over the level's own palette, dark to light, so a level with few
 * colours gets greys that are far apart. The colours' real brightness would
 * make red, blue and purple look the same.
 */
function getPegGrey(color: Color, difficulty: Difficulty): string {
  const palette = paletteFor(difficulty);
  const step = (GREY_LIGHTEST - GREY_DARKEST) / (palette.length - 1);
  const lightness = GREY_DARKEST + palette.indexOf(color) * step;

  return `oklch(${lightness.toFixed(3)} 0 0)`;
}

type PegFill = {
  className: string;
  style?: React.CSSProperties;
};

/* Fill for a colour peg (board and palette) in the chosen peg style. */
export function getPegFill(
  color: Color,
  pegStyle: PegStyle,
  difficulty: Difficulty,
): PegFill {
  if (pegStyle === "grey") {
    return {
      className: GREY_PEG_CLASS,
      style: { backgroundColor: getPegGrey(color, difficulty) },
    };
  }

  return {
    className: isNeutralPegStyle(pegStyle)
      ? NEUTRAL_PEG_CLASS
      : PEG_CLASS[color],
  };
}

type Props = {
  color: Color | null;
  className?: string;
  /* For per-peg animation delays. */
  style?: React.CSSProperties;
};

export function Peg({ color, className, style }: Props) {
  const pegStyle = useSettings((state) => state.pegStyle);
  const difficulty = useGameSelector((snapshot) => snapshot.context.difficulty);
  const fill = color && getPegFill(color, pegStyle, difficulty);

  return (
    <span
      aria-hidden
      style={{ ...fill?.style, ...style }}
      className={cn(
        PEG_SIZE,
        "grid place-items-center rounded-full",
        fill
          ? cn(fill.className, "shadow-[inset_0_-3px_4px_rgb(0_0_0/0.35)]")
          : "bg-board-hole shadow-[inset_0_2px_4px_var(--board-hole-shade)] ring-1 ring-board-hole-ring",
        className,
      )}
    >
      {color && <PegMark color={color} pegStyle={pegStyle} />}
    </span>
  );
}
