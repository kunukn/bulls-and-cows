import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useGameActorRef } from "@/features/game/machine-context";
import { newGameEvent } from "@/features/game/newGame";
import { useSettings } from "@/features/game/store/settings";
import { ChevronDown, Eye, Flag, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";

// 44px rows on touch screens (Apple's minimum target); mouse keeps it compact.
const touchItemClass = "pointer-coarse:py-3";

/*
 * Lives in the info row above the board, away from Check, so a missed tap on
 * the main action can't land on it. Opening the menu is the deliberate first
 * step, so its items act without a further confirm dialog. Practice only: the
 * daily code has no Give up (0012).
 */
export function GameMenu() {
  const { t } = useTranslation();
  const actor = useGameActorRef();
  const isMinimalText = useSettings((state) => state.isMinimalText);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        title={isMinimalText ? t("game.giveUp") : undefined}
        className="-my-1.5 flex h-8 items-center gap-1.5 rounded-md px-2 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-card hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-card data-[state=open]:text-foreground"
      >
        <Flag className="size-3.5" />
        <span className={isMinimalText ? "sr-only" : undefined}>
          {t("game.giveUp")}
        </span>
        <ChevronDown className="size-3.5" />
      </DropdownMenuTrigger>
      {/*
       * Always below the button, and capped by CSS: the iPadOS Home Screen
       * app misreports the viewport, as HowItWorksPopover explains. 15.5rem:
       * the button's bottom edge at the top of the page (14.125rem), the
       * menu's offset, and a 16px gutter at the bottom edge.
       */}
      <DropdownMenuContent
        align="end"
        collisionPadding={{ top: 10_000 }}
        className="max-h-[calc(100svh-15.5rem)] w-auto"
      >
        {/* New game first: the item that keeps the code secret is the easy reach. */}
        <DropdownMenuItem
          onSelect={() =>
            actor.send(newGameEvent(actor.getSnapshot().context.difficulty))
          }
          className={touchItemClass}
        >
          <RotateCcw />
          {t("result.newGame")}
        </DropdownMenuItem>
        <DropdownMenuSeparator className="pointer-coarse:my-2" />
        {/* Red marks the item that ends the game and reveals the code. */}
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => actor.send({ type: "GIVE_UP" })}
          className={touchItemClass}
        >
          <Eye />
          {t("game.revealCode")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
