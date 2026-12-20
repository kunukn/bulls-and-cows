import { type COLORS, type Color, paletteFor } from "@/features/game/logic";
import { useGameSelector } from "@/features/game/machine-context";
import type { PegStyle } from "@/features/game/store/settings";
import { type ReactNode, useId } from "react";
import { ON_COLOR_FILL, ON_COLOR_LIP, PegShape } from "./PegShape";

/* Path data in a 24×24 box. */
type PetArt = {
  /* Round-capped grooves. */
  strokes: string;
  /* Filled areas: eyes, noses, beaks. */
  fills?: string;
  /*
   * Optical centring, in viewBox units, set by eye: a drawing centred on its
   * box looks off when its weight sits to one side, like the turtle's shell.
   */
  nudge?: [x: number, y: number];
};

function dot(x: number, y: number, radius: number): string {
  return `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0z`;
}

function dots(radius: number, centers: [x: number, y: number][]): string {
  return centers.map(([x, y]) => dot(x, y, radius)).join("");
}

/*
 * One pet per colour, the same on every level, like the shapes. The most
 * popular pet comes first in rainbow order, so every palette is sorted (0004).
 */
const PETS: Record<Color, PetArt> = {
  // Dog: ears that hang down beside a long muzzle.
  red: {
    strokes:
      "M6.5 5.5a11 11 0 0 1 11 0V14a5.5 6.5 0 0 1-11 0zM6.5 5.5C3 4 1.5 8.5 2 14c2.5.6 4-1 4.5-3.5M17.5 5.5C21 4 22.5 8.5 22 14c-2.5.6-4-1-4.5-3.5",
    fills: `${dots(1.2, [
      [9.7, 10],
      [14.3, 10],
    ])}M9.8 14h4.4L12 16.8z`,
  },
  // Cat: pointed ears on a wide face.
  orange: {
    strokes:
      "M4 3.5 8.6 6.8a10 10 0 0 1 6.8 0L20 3.5V13c0 4.5-3.5 7.5-8 7.5S4 17.5 4 13z",
    fills: `${dots(1.3, [
      [8.8, 12],
      [15.2, 12],
    ])}M10.4 15.4h3.2L12 17.2z`,
  },
  // Fish: one almond and a tail fin.
  yellow: {
    strokes: "M2.5 12C5.5 6 12 5 16.5 12 12 19 5.5 18 2.5 12zM16.5 12l5-5v10z",
    fills: dot(7.5, 11, 1.4),
    nudge: [-0.3, 0],
  },
  // Budgie: upright on its perch, hooked beak, long tail.
  green: {
    strokes:
      "M7.5 8a4.8 4.8 0 0 1 9.5-1c.4 3 2 4.5 2 8 0 2.5 0 4 .8 6.5-3.5-.5-5-1.8-6.3-3.5C9.5 17.5 7.5 14 7.5 8zM12.5 11.5c0 2.5 1 4 3 5",
    fills: `${dot(11.7, 7.3, 1.2)}M7.8 6 3.8 9.8 7.8 11.3z`,
    nudge: [-0.7, -0.4],
  },
  // Rabbit: two long ears above a round face.
  cyan: {
    strokes: `${dot(12, 16, 5.5)}M9.8 10.5C7 8 6.2 2 8.3 2s3 4.5 2.8 8.3M14.2 10.5C17 8 17.8 2 15.7 2s-3 4.5-2.8 8.3`,
    fills: `${dots(1.1, [
      [9.9, 15],
      [14.1, 15],
    ])}M10.8 17.3h2.4L12 18.7z`,
    nudge: [0, 0.4],
  },
  // Guinea pig: a loaf from the side, its back half one dark patch.
  blue: {
    strokes:
      "M2 14C2 10.5 4.5 8 8 7c6-2.2 14 0 14 7 0 3-1.5 4.5-4 4.5H5.5C3.2 18.5 2 16.8 2 14zM6.5 18.5V20M17.5 18.5V20",
    fills: `${dot(6, 12.3, 1.3)}M8.6 7.2c3 .2 4.2 2.6 2.6 5.3-2-.6-3.2-2.8-2.6-5.3zM14.5 6c-1.8 4-1.8 8.5 0 12.5H18c2.5 0 4-1.5 4-4.5 0-5-3.5-7.6-7.5-8z`,
  },
  // Hamster: solid ears and full cheek pouches, wider than the head.
  purple: {
    strokes:
      "M12 5c4 0 6.8 2.3 7.4 5.6 1.8 1.4 2.6 3 2.6 4.7 0 3.4-3.6 5.2-10 5.2S2 18.7 2 15.3c0-1.7.8-3.3 2.6-4.7C5.2 7.3 8 5 12 5z",
    fills: `${dots(1.3, [
      [9, 10.8],
      [15, 10.8],
    ])}${dots(2.9, [
      [5.4, 5.6],
      [18.6, 5.6],
    ])}M10.4 13.6h3.2L12 15.4zM2 15.3c0-1 .4-2 1-2.8 3.6.2 6 3.2 5.6 7.8C4.5 19.7 2 18 2 15.3zM22 15.3c0-1-.4-2-1-2.8-3.6.2-6 3.2-5.6 7.8 4.1-.6 6.6-2.3 6.6-5z`,
  },
  // Turtle: a dome on two feet, head out in front.
  pink: {
    strokes:
      "M2.5 16a7.3 7.8 0 0 1 14.6 0zM17.1 16h1.7c3.7 0 3.7-5.5.7-5.5-1.6 0-2.4 1-2.6 2.3M6 16v3.5M13.5 16v3.5",
    fills: "M9.8 10.5l2.6 2.8h-5.2z",
    nudge: [0, -1.8],
  },
};

type MouldedMarkProps = {
  /* Drawn in white; only its outline counts. */
  children: ReactNode;
  /* On a colour peg instead of the neutral plastic. */
  isOnColor: boolean;
  /*
   * What the mark says, as text in the DOM, where tests read it. Nothing
   * reads it out or shows it as a tooltip: the svg is aria-hidden and takes
   * no pointer.
   */
  title?: string;
};

/*
 * A mark moulded into a peg head, with PegShape's recess: the lower lip
 * first, then the same mark on top, in PegShape's paints for that head
 * (0004). The art is a mask with one paint poured through it: the paints are
 * see-through, so overlapping parts drawn directly would show darker patches.
 */
function MouldedMark({ children, isOnColor, title }: MouldedMarkProps) {
  const maskId = useId();

  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="pointer-events-none size-7/10"
    >
      {title && <title>{title}</title>}
      <mask
        id={maskId}
        maskUnits="userSpaceOnUse"
        x={0}
        y={0}
        width={24}
        height={24}
      >
        {children}
      </mask>
      <g transform="translate(0 0.9)">
        <rect
          width={24}
          height={24}
          mask={`url(#${maskId})`}
          style={{
            fill: isOnColor ? ON_COLOR_LIP : "var(--peg-shape-only-lip)",
          }}
        />
      </g>
      <rect
        width={24}
        height={24}
        mask={`url(#${maskId})`}
        style={{
          fill: isOnColor ? ON_COLOR_FILL : "var(--peg-shape-only-fill)",
        }}
      />
    </svg>
  );
}

/* One path per colour, so a new colour does not typecheck without a digit. */
type DigitStrokes<Palette extends readonly unknown[]> = {
  readonly [Index in keyof Palette]: string;
};

/*
 * The digits 1 to 8 as one pen stroke each in a 24×24 box, in a neat school
 * hand: a stick 1, an open 4, a 7 without a crossbar. Drawn instead of set in
 * a font so they match the pets and look the same on every device (0004).
 * Each is centred by eye, not on its box.
 */
const DIGIT_STROKES: DigitStrokes<typeof COLORS> = [
  "M12 4v16",
  "M7.5 8.5a4.5 4.5 0 0 1 9 0c0 2.5-2 4.5-9 11.5h9.5",
  "M7.5 4h9l-5 6.5c3.5 0 5.5 2 5.5 4.75S14.5 20 12 20c-2 0-3.7-.8-4.8-2.3",
  "M10.5 4 6.5 14.5h11M14.5 7v13",
  "M16 4H9l-.8 7c1.2-.9 2.6-1.3 4-1.3 3 0 5 2.2 5 5.1S15 20 12 20c-2 0-3.7-.8-4.8-2.3",
  "M15 4c-4.5 3-7.5 6.5-7.5 11a4.5 5 0 0 0 9 0 4.5 5 0 0 0-9 0",
  "M7.5 4h9.5L10.5 20",
  "M12 11.8a3.9 3.9 0 1 0 0-7.8 3.9 3.9 0 0 0 0 7.8zm0 0a4.5 4.1 0 1 0 0 8.2 4.5 4.1 0 0 0 0-8.2z",
];

type PegDigitProps = {
  digit: number;
  isOnColor: boolean;
};

/*
 * A digit moulded into a peg head. Apart from PegNumber so it can be drawn
 * without a game, as the icons page does. The pen is wider than the pets':
 * a digit has far less ink, so their pen looks thin on it.
 */
export function PegDigit({ digit, isOnColor }: PegDigitProps) {
  return (
    <MouldedMark isOnColor={isOnColor} title={String(digit)}>
      <path
        d={DIGIT_STROKES[digit - 1]}
        fill="none"
        stroke="white"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </MouldedMark>
  );
}

type MarkProps = {
  color: Color;
  isOnColor: boolean;
};

/*
 * The colour's shortcut digit on the level in play, so it follows the palette
 * instead of the colour: pink is 7 on Classic 7 and 8 on Classic 8 (0004).
 */
function PegNumber({ color, isOnColor }: MarkProps) {
  const digit = useGameSelector(
    (snapshot) => paletteFor(snapshot.context.difficulty).indexOf(color) + 1,
  );

  return <PegDigit digit={digit} isOnColor={isOnColor} />;
}

function PegPet({ color, isOnColor }: MarkProps) {
  const { strokes, fills, nudge: [nudgeX, nudgeY] = [0, 0] } = PETS[color];

  return (
    <MouldedMark isOnColor={isOnColor}>
      <g transform={`translate(${nudgeX} ${nudgeY})`}>
        <path
          d={strokes}
          fill="none"
          stroke="white"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d={fills} fill="white" />
      </g>
    </MouldedMark>
  );
}

type Props = {
  color: Color;
  pegStyle: PegStyle;
};

/*
 * What a peg's head carries in the chosen peg style: nothing, a shape, a
 * number or a pet. Goes with getPegFill(), which picks the head's plastic.
 */
export function PegMark({ color, pegStyle }: Props) {
  switch (pegStyle) {
    case "color":
    case "grey":
      return null;

    case "colorShape":
      return <PegShape color={color} className="size-3/5" />;

    case "shape":
      return <PegShape color={color} isShapeOnly className="size-3/5" />;

    case "colorNumbers":
      return <PegNumber color={color} isOnColor />;

    case "colorPets":
      return <PegPet color={color} isOnColor />;

    case "numbers":
      return <PegNumber color={color} isOnColor={false} />;

    case "pets":
      return <PegPet color={color} isOnColor={false} />;
  }
}
