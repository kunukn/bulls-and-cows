import {
  CLASSIC_VARIANTS,
  DIFFICULTIES,
  EASY_VARIANTS,
  HARD_VARIANTS,
  isClassicVariant,
  isEasyVariant,
  isHardVariant,
  type Difficulty,
} from "@/features/game/logic";
import { useSettings } from "@/features/game/store/settings";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/utils/cn";
import { ChevronDown, Circle, Palette, Rows4, Star } from "lucide-react";
import { useRef, useState } from "react";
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
 * No wrapping: a name that can break anywhere ("クラシック 8") would fold
 * onto a second line instead of widening its segment.
 * Each unselected segment has its own outline: without one, the ▾ of a
 * family segment reads as belonging to the segment it sits next to.
 */
const SEGMENT_CLASS =
  "group flex-1 rounded-md text-center text-sm font-medium whitespace-nowrap text-subtle ring-1 ring-border transition-colors ring-inset has-[input:checked]:bg-selected has-[input:checked]:text-selected-foreground has-[input:checked]:ring-2 has-[input:checked]:ring-selected-ring has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-ring";

/*
 * Selected: one step lighter, since muted text fades on the selected fill.
 * Slate, not the selected tint: a sky peg dot would read as a blue peg.
 */
const SEGMENT_COUNTS_CLASS =
  "justify-center gap-1.5 group-has-[input:checked]:text-subtle sm:gap-2.5";

/*
 * A menu of levels as one grid: name, pegs, colours, and rows where a
 * family needs them. Each row is a subgrid (LEVEL_MENU_ROW_CLASS) and its
 * LevelCounts unwrap into the columns ("contents"), so every count sits
 * under the same count in the rows above, whatever a name's or a count's
 * width. The row repeats the gap: a subgrid's own gap would replace it.
 */
export function levelMenuGridClass(isRowsShown: boolean): string {
  return cn(
    "grid gap-x-2.5",
    isRowsShown
      ? "grid-cols-[1fr_auto_auto_auto]"
      : "grid-cols-[1fr_auto_auto]",
  );
}

export const LEVEL_MENU_ROW_CLASS =
  "col-span-full grid grid-cols-subgrid gap-x-2.5 py-2 pointer-coarse:py-3";

// The gap before the counts, on top of the grid's.
export const LEVEL_MENU_NAME_CLASS = "pe-1.5 font-medium";

function familyStars(difficulty: Difficulty): number {
  if (isClassicVariant(difficulty)) return 2;

  if (isHardVariant(difficulty)) return 3;

  return 1;
}

/*
 * Whether pegs and colours alone would show two of a family's variants the
 * same (Easy and Easy Mini), so the rows have to be shown too.
 */
export function isRowsNeeded(variants: readonly Difficulty[]): boolean {
  const counts = new Set(
    variants.map((key) => {
      const { pegs, colors } = DIFFICULTIES[key];

      return `${pegs}:${colors}`;
    }),
  );

  return counts.size < variants.length;
}

/*
 * A level's name, or with Minimal text its family's stars (1 Easy, 2
 * Classic, 3 Hard); the name stays for screen readers + tooltip.
 */
export function LevelName({
  difficulty,
  className,
}: {
  difficulty: Difficulty;
  className?: string;
}) {
  const { t } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const name = t(`difficulty.${difficulty}`);

  if (!isMinimalText) return <span className={className}>{name}</span>;

  return (
    <span title={name} className={cn("flex items-center gap-0.5", className)}>
      {Array.from({ length: familyStars(difficulty) }, (_, star) => (
        <Star
          key={star}
          aria-hidden
          className="size-3.5 fill-current sm:size-4"
        />
      ))}
      <span className="sr-only">{name}</span>
    </span>
  );
}

/*
 * What a segment shows for a level: its name and counts, or its stars. With
 * stars, rows too where the counts alone would show two variants the same.
 */
function SegmentContent({
  difficulty,
  isRowsShown,
}: {
  difficulty: Difficulty;
  isRowsShown: boolean;
}) {
  const { t } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);

  if (isMinimalText) {
    // Stars for the family, the counts below for the variant.
    return (
      <>
        <LevelName difficulty={difficulty} className="h-5 justify-center" />
        <LevelCounts
          difficulty={difficulty}
          isRowsShown={isRowsShown}
          className={SEGMENT_COUNTS_CLASS}
        />
      </>
    );
  }

  return (
    <>
      {t(`difficulty.${difficulty}`)}
      <LevelCounts difficulty={difficulty} className={SEGMENT_COUNTS_CLASS} />
    </>
  );
}

/*
 * Icon + count instead of words; the words stay for screen readers + tooltip.
 * Rows only where pegs and colours can't tell a family's variants apart.
 */
export function LevelCounts({
  difficulty,
  isRowsShown = false,
  className,
}: {
  difficulty: Difficulty;
  isRowsShown?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const { pegs, colors, maxGuesses } = DIFFICULTIES[difficulty];

  return (
    <span
      className={cn(
        "flex items-center text-xs font-normal text-muted-foreground",
        className,
      )}
    >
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
        <Palette aria-hidden className={`size-4 ${COLOURFUL_PALETTE_CLASS}`} />
        <span aria-hidden>{colors}</span>
        <span className="sr-only">{t("difficulty.colors", { colors })}</span>
      </span>
      {isRowsShown && (
        <span
          title={t("help.guesses", { count: maxGuesses })}
          className="inline-flex items-center gap-1"
        >
          <Rows4 aria-hidden className="size-3.5" />
          <span aria-hidden>{maxGuesses}</span>
          <span className="sr-only">
            {t("help.guesses", { count: maxGuesses })}
          </span>
        </span>
      )}
    </span>
  );
}

/*
 * A family segment: a split button. Its body is a radio for the variant it
 * names, the one last used. The ▾ at its inline end opens a menu that goes
 * straight to any variant from any level. The ▾ is a sibling of the label,
 * not a child: a label serves one control.
 */
function FamilySegment<Variant extends Difficulty>({
  variants,
  isVariant,
  playedVariant,
  menuLabel,
  value,
  onChange,
  name,
}: Omit<Props, "legend"> & {
  variants: readonly Variant[];
  isVariant: (value: string) => value is Variant;
  playedVariant: Variant;
  menuLabel: string;
}) {
  const { t } = useTranslation();
  /*
   * The variant this segment last showed selected. It outlives a visit to
   * another level, so browsing high scores doesn't snap back to the played one.
   */
  const [shownVariant, setShownVariant] = useState<Variant | null>(null);
  const familyRadio = useRef<HTMLInputElement>(null);
  const hasPickedVariant = useRef(false);
  const isPointerClose = useRef(false);

  const isFamilySelected = isVariant(value);
  if (isFamilySelected && value !== shownVariant) setShownVariant(value);

  const variant = isFamilySelected ? value : (shownVariant ?? playedVariant);
  const isRowsShown = isRowsNeeded(variants);

  function handleVariantPick(next: string) {
    if (!isVariant(next) || next === value) return;

    hasPickedVariant.current = true;
    onChange(next);
  }

  return (
    /*
     * The padding sits on the wrapper, with the ▾ zone inside its inline-end
     * part, so the segments share the row by their text areas and the ▾
     * comes on top. The label reaches back over the inline-start padding.
     */
    <div
      className={cn(SEGMENT_CLASS, "relative flex ps-1 pe-6 sm:ps-2 sm:pe-9")}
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
        <SegmentContent difficulty={variant} isRowsShown={isRowsShown} />
      </label>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={menuLabel}
          title={menuLabel}
          className="absolute inset-y-0 end-0 flex w-6 cursor-pointer items-center justify-center rounded-e-md border-s border-border focus-visible:outline-2 focus-visible:outline-ring sm:w-9"
        >
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform in-data-[state=open]:rotate-180"
          />
        </DropdownMenuTrigger>
        {/*
         * Always below the ▾, and capped by CSS: the iPadOS Home Screen app
         * misreports the viewport, as HowItWorksPopover explains. 12rem: the
         * ▾'s bottom edge at the top of the page (10.75rem), the menu's
         * offset, and a 16px gutter at the bottom edge.
         */}
        <DropdownMenuContent
          align="end"
          collisionPadding={{ top: 10_000 }}
          className="max-h-[calc(100svh-12rem)] w-auto"
          onPointerDownOutside={() => {
            isPointerClose.current = true;
          }}
          onCloseAutoFocus={(event) => {
            /*
             * After a pick, focus the segment the pick lit, as a tap on its
             * body would: arrows then move between levels from there.
             */
            if (hasPickedVariant.current) {
              hasPickedVariant.current = false;
              isPointerClose.current = false;
              event.preventDefault();
              familyRadio.current?.focus({ preventScroll: true });

              return;
            }

            /*
             * Closed by a click or tap outside: leave focus where it landed.
             * Radix would refocus the trigger by script, and that focus copies
             * :focus-visible from the menu (Radix focused it by script, with
             * nothing focused before), so a mouse close would show the ring.
             */
            if (isPointerClose.current) {
              isPointerClose.current = false;
              event.preventDefault();
            }
          }}
        >
          {/* No variant is ticked on another level, so every pick is a change. */}
          <DropdownMenuRadioGroup
            value={isFamilySelected ? value : ""}
            onValueChange={handleVariantPick}
            className={levelMenuGridClass(isRowsShown)}
          >
            {/* Widened from Variant: i18next can't type a generic key. */}
            {variants.map((key: Difficulty) => (
              <DropdownMenuRadioItem
                key={key}
                value={key}
                className={LEVEL_MENU_ROW_CLASS}
              >
                <span className={LEVEL_MENU_NAME_CLASS}>
                  {t(`difficulty.${key}`)}
                </span>
                <LevelCounts
                  difficulty={key}
                  isRowsShown={isRowsShown}
                  className="contents"
                />
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/*
 * Native radio group styled as a segmented control — arrow-key navigation for
 * free. Three segments, so every level is on screen down to 360px with no
 * scrolling: the Easy, Classic and Hard families (0018). Each is a split
 * button. A long name widens its segment rather than being cut; below
 * 360px a row that still doesn't fit scrolls rather than spilling out.
 */
export function DifficultyPicker({ value, onChange, name, legend }: Props) {
  const { t } = useTranslation();
  const easyVariant = useSettings((state) => state.easyVariant);
  const classicVariant = useSettings((state) => state.classicVariant);
  const hardVariant = useSettings((state) => state.hardVariant);

  return (
    <fieldset className="flex gap-1 overflow-x-auto rounded-lg bg-card p-1">
      <legend className="sr-only">{legend}</legend>
      <FamilySegment
        variants={EASY_VARIANTS}
        isVariant={isEasyVariant}
        playedVariant={easyVariant}
        menuLabel={t("difficulty.easyVariant")}
        value={value}
        onChange={onChange}
        name={name}
      />
      <FamilySegment
        variants={CLASSIC_VARIANTS}
        isVariant={isClassicVariant}
        playedVariant={classicVariant}
        menuLabel={t("difficulty.classicVariant")}
        value={value}
        onChange={onChange}
        name={name}
      />
      <FamilySegment
        variants={HARD_VARIANTS}
        isVariant={isHardVariant}
        playedVariant={hardVariant}
        menuLabel={t("difficulty.hardVariant")}
        value={value}
        onChange={onChange}
        name={name}
      />
    </fieldset>
  );
}
