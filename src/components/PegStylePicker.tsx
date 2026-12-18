import { getPegClass } from "@/features/game/components/Peg";
import { PegMark } from "@/features/game/components/PegMark";
import { paletteFor } from "@/features/game/logic";
import { PEG_STYLES, type PegStyle } from "@/features/game/store/settings";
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
 * Native radio group of tiles, like BoardThemePicker; each shows real pegs in
 * its style. One group, so colour and mark can't both be off (0004).
 */
export function PegStylePicker({ value, onChange }: Props) {
  const { t } = useTranslation();
  const descriptionId = useId();

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={descriptionId}>
      <legend className="mb-2 font-medium">{t("common.pegStyle")}</legend>
      <div className="grid grid-cols-2 gap-2">
        {PEG_STYLES.map((style) => (
          <label
            key={style}
            className="flex cursor-pointer flex-col gap-1.5 rounded-lg p-1.5 text-center text-sm text-subtle ring-1 ring-border transition-colors has-checked:bg-selected has-checked:text-selected-foreground has-checked:ring-2 has-checked:ring-selected-outline has-focus-visible:outline-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name="settings-peg-style"
              value={style}
              checked={value === style}
              onChange={() => onChange(style)}
              className="sr-only"
            />
            <span
              aria-hidden
              className="flex h-9 items-center justify-center gap-1.5"
            >
              {SAMPLE_COLORS.map((color) => (
                <span
                  key={color}
                  className={cn(
                    "grid size-6 place-items-center rounded-full shadow-[inset_0_-2px_3px_rgb(0_0_0/0.35)]",
                    getPegClass(color, style),
                  )}
                >
                  <PegMark color={color} pegStyle={style} />
                </span>
              ))}
            </span>
            {t(`common.pegStyles.${style}`)}
          </label>
        ))}
      </div>
      <p id={descriptionId} className="text-sm text-muted-foreground">
        {t("common.pegStyleDescription")}
      </p>
    </fieldset>
  );
}
