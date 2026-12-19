import { Switch } from "@/components/ui/switch";
import { getPegFill } from "@/features/game/components/Peg";
import { PegMark } from "@/features/game/components/PegMark";
import { paletteFor } from "@/features/game/logic";
import { useGameSelector } from "@/features/game/machine-context";
import {
  getPegMark,
  isNeutralPegStyle,
  PEG_MARKS,
  toPegStyle,
  type PegStyle,
} from "@/features/game/store/settings";
import { cn } from "@/utils/cn";
import { useId } from "react";
import { useTranslation } from "react-i18next";

type Props = {
  value: PegStyle;
  onChange: (pegStyle: PegStyle) => void;
};

// Every level starts with these three, so the sample is true on all of them.
const SAMPLE_COLORS = paletteFor("easy4").slice(0, 3);

/*
 * A peg style is a mark with or without colour, so it is picked in two parts:
 * a native radio group of tiles for the mark, like BoardThemePicker, and a
 * switch for the colour. The tiles show real pegs as the switch leaves them.
 * Plain pegs without colour are greys, so no combination leaves the pegs
 * looking the same (0004).
 */
export function PegStylePicker({ value, onChange }: Props) {
  const { t } = useTranslation();
  const descriptionId = useId();
  const colorId = useId();
  const mark = getPegMark(value);
  const isColored = !isNeutralPegStyle(value);
  const difficulty = useGameSelector((snapshot) => snapshot.context.difficulty);

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={descriptionId}>
      <legend className="mb-2 font-medium">{t("common.pegStyle")}</legend>
      <div className="grid grid-cols-2 gap-2">
        {PEG_MARKS.map((tileMark) => {
          const tileStyle = toPegStyle(tileMark, isColored);

          return (
            <label
              key={tileMark}
              className="flex cursor-pointer flex-col gap-1.5 rounded-lg p-1.5 text-center text-sm text-subtle ring-1 ring-border transition-colors has-checked:bg-selected has-checked:text-selected-foreground has-checked:ring-2 has-checked:ring-selected-outline has-focus-visible:outline-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="settings-peg-mark"
                value={tileMark}
                checked={mark === tileMark}
                onChange={() => onChange(tileStyle)}
                className="sr-only"
              />
              <span
                aria-hidden
                className="flex h-9 items-center justify-center gap-1.5"
              >
                {SAMPLE_COLORS.map((color) => {
                  const fill = getPegFill(color, tileStyle, difficulty);

                  return (
                    <span
                      key={color}
                      style={fill.style}
                      className={cn(
                        "grid size-6 place-items-center rounded-full shadow-[inset_0_-2px_3px_rgb(0_0_0/0.35)]",
                        fill.className,
                      )}
                    >
                      <PegMark color={color} pegStyle={tileStyle} />
                    </span>
                  );
                })}
              </span>
              {t(`common.pegMarks.${tileMark}`)}
            </label>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={colorId} className="text-sm">
          {t("common.pegColor")}
        </label>
        <Switch
          id={colorId}
          checked={isColored}
          onCheckedChange={(isChecked) => onChange(toPegStyle(mark, isChecked))}
        />
      </div>
      <p id={descriptionId} className="text-sm text-muted-foreground">
        {t("common.pegStyleDescription")}
      </p>
    </fieldset>
  );
}
