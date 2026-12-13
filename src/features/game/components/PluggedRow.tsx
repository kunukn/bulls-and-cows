import { cn } from "@/utils/cn";
import { Flame } from "lucide-react";
import {
  FEEDBACK_COLUMN,
  NUMBER_COLUMN,
  PEG_SIZE,
  PEGS_COLUMN,
  ROW_LAYOUT,
} from "./rowLayout";

type Props = {
  rowNumber: number;
  pegs: number;
};

/*
 * A row taken away by a long daily streak (0012): its holes are capped with
 * a plate in the secret shield's own plastic, as a real board would be, so
 * the board keeps its height and shows the missing row. Hidden from screen
 * readers: the board's list has its playable rows, the line above the board
 * says how many, and a capped row can't be played.
 */
export function PluggedRow({ rowNumber, pegs }: Props) {
  return (
    <li aria-hidden className={cn(ROW_LAYOUT, "rounded-lg")}>
      <span
        className={cn(
          NUMBER_COLUMN,
          "text-end text-xs text-board-label tabular-nums opacity-50",
        )}
      >
        {rowNumber}
      </span>
      {/* The row's own gaps, so the caps sit over the holes above. */}
      <div className="-me-2 flex flex-1 items-center gap-3 rounded-lg py-1 pe-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_2px_4px_var(--board-shield-drop)] board-shield narrow:gap-1.5">
        <div className={PEGS_COLUMN}>
          {Array.from({ length: pegs }, (_, index) => (
            <span
              key={index}
              className={cn(
                PEG_SIZE,
                "rounded-full bg-board-shield-cap shadow-[inset_0_-2px_3px_rgb(0_0_0/0.25)]",
              )}
            />
          ))}
        </div>
        <span
          className={cn(
            FEEDBACK_COLUMN,
            "grid place-items-center text-board-shield-label",
          )}
        >
          <Flame className="size-4 fill-current desk:size-5" />
        </span>
      </div>
    </li>
  );
}
