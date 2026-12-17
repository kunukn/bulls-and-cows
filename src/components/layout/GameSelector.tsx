import { paths } from "@/app/paths";
import { isRowsNeeded, LevelCounts } from "@/components/DifficultyPicker";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DailyLinkContent } from "@/features/daily/components/DailyLink";
import {
  CLASSIC_VARIANTS,
  EASY_VARIANTS,
  HARD_VARIANTS,
  isDifficulty,
  type Difficulty,
} from "@/features/game/logic";
import { useGameSelector } from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { useChangeDifficulty } from "@/features/game/useChangeDifficulty";
import { Layers } from "lucide-react";
import { Fragment, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";

const FAMILIES: readonly (readonly Difficulty[])[] = [
  EASY_VARIANTS,
  CLASSIC_VARIANTS,
  HARD_VARIANTS,
];

// 44px rows on touch screens (Apple's minimum target), as in the ▾ menus.
const ITEM_CLASS = "py-2 pointer-coarse:py-3";

type Props = {
  isDailyPage: boolean;
};

/*
 * Focus mode's way to every level and the daily code, from the header
 * (0020). The menu lists what the page's level picker and daily link would
 * show: the daily code first, then each family's variants with their counts.
 * Layout sits inside the practice game's provider, so on the daily page a
 * pick starts a practice game, then goes to it.
 */
export function GameSelector({ isDailyPage }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isDailyEnabled = useSettings((state) => state.isDailyEnabled);
  const difficulty = useGameSelector((snapshot) => snapshot.context.difficulty);
  const { changeDifficulty, abandonDialog } = useChangeDifficulty(() => {
    if (isDailyPage) navigate(paths.play);
  });
  const isPointerClose = useRef(false);
  // On the daily page no level is being played, so every pick is a change.
  const ticked = isDailyPage ? "" : difficulty;

  function handlePick(next: string) {
    if (!isDifficulty(next) || next === ticked) return;

    changeDifficulty(next);
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t("common.gameSelector")}
            title={t("common.gameSelector")}
            className="text-subtle hover:text-foreground data-[state=open]:bg-card data-[state=open]:text-foreground"
          >
            <Layers className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        {/*
         * Always below the button, and capped by CSS: the iPadOS Home Screen
         * app misreports the viewport, as HowItWorksPopover explains.
         */}
        <DropdownMenuContent
          align="end"
          collisionPadding={{ top: 10_000, right: 16, bottom: 16, left: 16 }}
          className="max-h-[calc(100svh-10rem)] w-auto max-w-[calc(100vw-2rem)]"
          onPointerDownOutside={() => {
            isPointerClose.current = true;
          }}
          onCloseAutoFocus={(event) => {
            /*
             * Closed by a click or tap outside: leave focus where it landed,
             * or the trigger refocused by script would show its ring.
             */
            if (isPointerClose.current) {
              isPointerClose.current = false;
              event.preventDefault();
            }
          }}
        >
          {isDailyEnabled && !isDailyPage && (
            <>
              <DropdownMenuItem
                asChild
                className={`${ITEM_CLASS} gap-4 font-medium`}
              >
                <Link to={paths.daily}>
                  <DailyLinkContent />
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="pointer-coarse:my-2" />
            </>
          )}
          {/*
           * One grid for every level: name, pegs, colours, rows. Each row is
           * a subgrid and its counts unwrap into the columns, so the counts
           * line up down the menu whatever the name or a count's width.
           */}
          <DropdownMenuRadioGroup
            value={ticked}
            onValueChange={handlePick}
            className="grid grid-cols-[1fr_auto_auto_auto] gap-x-2.5"
          >
            {FAMILIES.map((variants, index) => {
              const isRowsShown = isRowsNeeded(variants);

              return (
                <Fragment key={variants[0]}>
                  {index > 0 && (
                    <DropdownMenuSeparator className="col-span-full pointer-coarse:my-2" />
                  )}
                  {variants.map((key) => (
                    <DropdownMenuRadioItem
                      key={key}
                      value={key}
                      className={`${ITEM_CLASS} col-span-full grid grid-cols-subgrid gap-x-2.5`}
                    >
                      <span className="pe-1.5 font-medium">
                        {t(`difficulty.${key}`)}
                      </span>
                      <LevelCounts
                        difficulty={key}
                        isRowsShown={isRowsShown}
                        className="contents"
                      />
                    </DropdownMenuRadioItem>
                  ))}
                </Fragment>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {abandonDialog}
    </>
  );
}
