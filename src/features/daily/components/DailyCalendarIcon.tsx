import type { Color } from "@/features/game/logic";
import { useSettings } from "@/features/game/store/settings";

/* Fill classes for the dots, literal so Tailwind's scanner picks them up. */
const DOT_FILL_CLASS = {
  red: "fill-peg-red",
  orange: "fill-peg-orange",
  yellow: "fill-peg-yellow",
  green: "fill-peg-green",
  cyan: "fill-peg-cyan",
  purple: "fill-peg-purple",
  pink: "fill-peg-pink",
  blue: "fill-peg-blue",
} satisfies Record<Color, string>;

// One per day dot, in reading order: top row, then bottom row.
const DOT_COLORS: Color[] = [
  "green",
  "orange",
  "yellow",
  "green",
  "cyan",
  "purple",
];
const DOT_COLUMNS = [8, 12, 16];
const DOT_ROWS = [13, 17];

type Props = {
  className?: string;
};

/*
 * Lucide's CalendarDays with its day dots in peg colours. The dots
 * are a touch bigger than lucide's so the hue reads at 20px. Shape-only
 * pegs (0004) keep them in currentColor, since colour carries nothing there.
 */
export function DailyCalendarIcon({ className }: Props) {
  const isShapeOnly = useSettings((state) => state.pegStyle === "shape");

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M8 2v3" />
      <path d="M16 2v3" />
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18" />
      {DOT_ROWS.flatMap((cy, rowIndex) =>
        DOT_COLUMNS.map((cx, columnIndex) => {
          const color = DOT_COLORS[rowIndex * DOT_COLUMNS.length + columnIndex];

          return (
            <circle
              key={`${cx},${cy}`}
              cx={cx}
              cy={cy}
              r={1.5}
              stroke="none"
              className={isShapeOnly ? "fill-current" : DOT_FILL_CLASS[color]}
            />
          );
        }),
      )}
    </svg>
  );
}
