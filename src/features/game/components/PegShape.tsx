import type { Color } from "@/features/game/logic";
import { cn } from "@/utils/cn";

/*
 * One silhouette per colour (24×24 box), so colours can be told apart without
 * seeing hue. Pairs that colour-blind players mix up get the most different
 * outlines: red ▲ / green ✚, cyan ♥ / blue ◆, blue ◆ / purple ☾,
 * purple ☾ / pink 💧. A colour keeps its shape on every difficulty, even
 * where its digit differs.
 *
 * Sized to look equally big, not to fill the box: √(area × convex hull area)
 * is about 160 for most, so a solid heart is drawn smaller than a star. Three
 * are set apart from that. A triangle looks about 19% bigger than a square of
 * the same area (0004), so it has 0.8 of the square's: 135 to 169. The moon
 * (141) is lower by eye, for its height. Scale the path, not the svg, to keep
 * the outline and lip even.
 */
const SHAPE_PATHS: Record<Color, string> = {
  // Raised: halfway between box-centred and centroid-centred.
  red: "M12 2.4 20.6 18.07H3.4z",
  orange: "M5.5 5.5h13v13h-13z",
  yellow:
    "M12 3l2.35 6.26 6.69.3-5.24 4.18 1.78 6.45L12 16.5l-5.58 3.69 1.78-6.45-5.24-4.18 6.69-.3z",
  green: "M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z",
  cyan: "M12 19.65s-7.65-4.675-7.65-9.775a3.825 3.825 0 0 1 7.65-1.275 3.825 3.825 0 0 1 7.65 1.275C19.65 14.975 12 19.65 12 19.65z",
  blue: "M12 3 21 12 12 21 3 12z",
  purple: "M17.5 3.14a9.18 9.18 0 1 0 0 17.72 10.26 10.26 0 0 1 0-17.72z",
  pink: "M12 3c-3 4.5-6.5 8-6.5 11.5a6.5 6.5 0 0 0 13 0C18.5 11 15 7.5 12 3z",
};

/* Paints for a mark on a colour peg: a dark recess, a light lower lip (0004). */
export const ON_COLOR_FILL = "rgb(0 0 0 / 0.72)";
export const ON_COLOR_LIP = "rgb(255 255 255 / 0.55)";

type Props = {
  color: Color;
  className?: string;
  /* Shape peg style: a neutral head, so the shape alone identifies it. */
  isShapeOnly?: boolean;
};

/*
 * A shape moulded into the peg head (0001: honest plastic, no printed icon).
 * Drawn as a recess: dark fill, with a light lower lip where the cut edge
 * catches the light. Shape-only pegs take their paints from the
 * --peg-shape-only-* tokens in index.css, which follow the Appearance (0004).
 */
export function PegShape({ color, className, isShapeOnly = false }: Props) {
  const path = SHAPE_PATHS[color];

  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={cn("pointer-events-none", className)}
    >
      <path
        d={path}
        transform="translate(0 0.9)"
        style={{
          fill: isShapeOnly ? "var(--peg-shape-only-lip)" : ON_COLOR_LIP,
        }}
        strokeLinejoin="round"
      />
      <path
        d={path}
        style={{
          fill: isShapeOnly ? "var(--peg-shape-only-fill)" : ON_COLOR_FILL,
        }}
        stroke="rgb(0 0 0 / 0.3)"
        strokeWidth={0.75}
        strokeLinejoin="round"
      />
    </svg>
  );
}
