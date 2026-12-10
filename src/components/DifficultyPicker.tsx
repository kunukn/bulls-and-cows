import {
  CLASSIC_VARIANTS,
  DIFFICULTIES,
  DIFFICULTY_KEYS,
  isClassicVariant,
  type ClassicVariant,
  type Difficulty,
} from "@/features/game/logic";
import { useSettings } from "@/features/game/store/settings";
import { cn } from "@/utils/cn";
import { ChevronDown, Circle, Palette, Star } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";

type Props = {
  value: Difficulty;
  onChange: (difficulty: Difficulty) => void;
  name: string;
  legend: string;
};

/*
 * Lucide's palette draws its four paint dots as <circle>s after the outline.
 * Paint them like pegs (clockwise from the left: red, yellow, green, blue) and
 * thicken them, or the colour doesn't show at 16px. Dimmed so they don't
 * outshine the board's real pegs.
 */
const COLOURFUL_PALETTE_CLASS =
  "[&>circle]:stroke-[3.5] [&>circle]:opacity-60 [&>circle:nth-of-type(1)]:fill-peg-green [&>circle:nth-of-type(1)]:stroke-peg-green [&>circle:nth-of-type(2)]:fill-peg-blue [&>circle:nth-of-type(2)]:stroke-peg-blue [&>circle:nth-of-type(3)]:fill-peg-red [&>circle:nth-of-type(3)]:stroke-peg-red [&>circle:nth-of-type(4)]:fill-peg-yellow [&>circle:nth-of-type(4)]:stroke-peg-yellow";

/*
 * `has-[input:checked]`, not `has-checked`: the chosen <option> of the
 * variant <select> is :checked too, and would light its segment for good.
 * No wrapping: a name that can break anywhere ("クラシック++") would fold
 * onto a second line instead of widening its segment.
 * Each unselected segment has its own outline: without one, the ▾ of the
 * Classic segment reads as belonging to Hard, the segment it sits next to.
 */
const SEGMENT_CLASS =
  "group flex-1 rounded-md text-center text-sm font-medium whitespace-nowrap text-subtle ring-1 ring-border transition-colors ring-inset has-[input:checked]:ring-transparent has-[input:checked]:bg-control has-[input:checked]:text-foreground has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-ring";

const PLAIN_SEGMENT_CLASS = cn(
  SEGMENT_CLASS,
  "cursor-pointer px-1 py-1.5 sm:px-2",
);

/* What a segment shows for a level: its name and counts, or its stars. */
function SegmentContent({ difficulty }: { difficulty: Difficulty }) {
  const { t } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const { pegs, colors } = DIFFICULTIES[difficulty];

  if (isMinimalText) {
    // One star per level; the name stays for screen readers + tooltip.
    return (
      <span
        title={t(`difficulty.${difficulty}`)}
        className="flex h-5 items-center justify-center gap-0.5"
      >
        {Array.from(
          { length: DIFFICULTY_KEYS.indexOf(difficulty) + 1 },
          (_, star) => (
            <Star
              key={star}
              aria-hidden
              className="size-3.5 fill-current sm:size-4"
            />
          ),
        )}
        <span className="sr-only">{t(`difficulty.${difficulty}`)}</span>
      </span>
    );
  }

  return (
    <>
      {t(`difficulty.${difficulty}`)}
      {/* Icon + count instead of words; the words stay for screen readers + tooltip. */}
      {/* Selected: one step lighter, since muted text fades on the lighter control fill. */}
      <span className="flex items-center justify-center gap-1.5 text-xs font-normal text-muted-foreground group-has-[input:checked]:text-subtle sm:gap-2.5">
        <span
          title={t("difficulty.pegs", { pegs })}
          className="inline-flex items-center gap-1"
        >
          <Circle aria-hidden className="size-2.5 fill-current" />
          <span aria-hidden>{pegs}</span>
          <span className="sr-only">{t("difficulty.pegs", { pegs })}</span>
        </span>
        <span
          title={t("difficulty.colors", { colors })}
          className="inline-flex items-center gap-1"
        >
          <Palette
            aria-hidden
            className={`size-4 ${COLOURFUL_PALETTE_CLASS}`}
          />
          <span aria-hidden>{colors}</span>
          <span className="sr-only">{t("difficulty.colors", { colors })}</span>
        </span>
      </span>
    </>
  );
}

/*
 * Native radio group styled as a segmented control — arrow-key navigation for
 * free. Three segments, so every level is on screen down to 320px with no
 * scrolling: Easy, the Classic family, Hard (0018). The middle one is a split
 * button. Its body is a radio for the variant it names, the one last used.
 * The ▾ at its inline end is an invisible native <select> (the OS picker on
 * phones) that goes straight to Classic, Classic+ or Classic++ from any
 * level. The select is a sibling of the label, not a child: a label serves
 * one control. A long name ("Klassisch++") widens its segment rather than
 * being cut.
 */
export function DifficultyPicker({ value, onChange, name, legend }: Props) {
  const { t } = useTranslation();
  const playedVariant = useSettings((state) => state.classicVariant);
  /*
   * The variant this picker last showed selected. It outlives a visit to Easy
   * or Hard, so browsing high scores doesn't snap back to the played one.
   */
  const [shownVariant, setShownVariant] = useState<ClassicVariant | null>(null);
  const familyRadio = useRef<HTMLInputElement>(null);
  const isPointerPick = useRef(false);

  const isFamilySelected = isClassicVariant(value);
  if (isFamilySelected && value !== shownVariant) setShownVariant(value);

  const variant = isFamilySelected ? value : (shownVariant ?? playedVariant);

  function handleVariantChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    if (!isClassicVariant(next)) return;

    /*
     * After a tap or click, hand focus to the radio, where a tap on the body
     * leaves it. Left on the select, digit keys wouldn't reach the board, and
     * iPadOS reopens a select that a closing dialog gives focus back to.
     */
    if (isPointerPick.current) {
      familyRadio.current?.focus({ preventScroll: true });
    }
    onChange(next);
  }

  return (
    <fieldset className="flex gap-1 rounded-lg bg-card p-1">
      <legend className="sr-only">{legend}</legend>
      <label className={PLAIN_SEGMENT_CLASS}>
        <input
          type="radio"
          name={name}
          value="easy"
          checked={value === "easy"}
          onChange={() => onChange("easy")}
          className="sr-only"
        />
        <SegmentContent difficulty="easy" />
      </label>
      {/*
       * The padding sits on the wrapper, with the ▾ zone inside its inline-end
       * part, so the three segments share the row by their text areas and the
       * ▾ comes on top. The label reaches back over the inline-start padding.
       */}
      <div
        className={cn(
          SEGMENT_CLASS,
          "relative flex ps-1 pe-8 sm:ps-2 sm:pe-9 narrow:pe-7",
        )}
      >
        <label className="-ms-1 flex-1 cursor-pointer py-1.5 ps-1 sm:-ms-2 sm:ps-2">
          <input
            ref={familyRadio}
            type="radio"
            name={name}
            value={variant}
            checked={isFamilySelected}
            onChange={() => onChange(variant)}
            className="sr-only"
          />
          <SegmentContent difficulty={variant} />
        </label>
        {/* text-base: iOS zooms the page for a focused control under 16px. */}
        <select
          aria-label={t("difficulty.variant")}
          title={t("difficulty.variant")}
          value={isFamilySelected ? variant : ""}
          onPointerDown={() => {
            isPointerPick.current = true;
          }}
          onKeyDown={() => {
            isPointerPick.current = false;
          }}
          onChange={handleVariantChange}
          className="peer absolute inset-y-0 end-0 w-8 cursor-pointer appearance-none bg-popover text-base text-popover-foreground opacity-0 sm:w-9 narrow:w-7"
        >
          {/* No variant is active on Easy or Hard, so every pick is a change. */}
          {!isFamilySelected && (
            <option value="" disabled>
              {t("difficulty.variant")}
            </option>
          )}
          {CLASSIC_VARIANTS.map((key) => (
            <option key={key} value={key}>
              {`${t(`difficulty.${key}`)} · ${t("difficulty.details", {
                pegs: DIFFICULTIES[key].pegs,
                colors: DIFFICULTIES[key].colors,
              })}`}
            </option>
          ))}
        </select>
        {/* The select is invisible: this draws its ▾ and its focus ring. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 end-0 flex w-8 items-center justify-center rounded-e-md border-s border-border peer-focus-visible:outline-2 peer-focus-visible:outline-ring sm:w-9 narrow:w-7"
        >
          <ChevronDown className="size-4" />
        </span>
      </div>
      <label className={PLAIN_SEGMENT_CLASS}>
        <input
          type="radio"
          name={name}
          value="hard"
          checked={value === "hard"}
          onChange={() => onChange("hard")}
          className="sr-only"
        />
        <SegmentContent difficulty="hard" />
      </label>
    </fieldset>
  );
}
