import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { Difficulty } from "@/features/game/logic";
import {
  useGameActorRef,
  useGameSelector,
} from "@/features/game/machine-context";
import { newGameEvent } from "@/features/game/newGame";
import { useSettings } from "@/features/game/store/settings";
import { useState } from "react";
import { useTranslation } from "react-i18next";

/*
 * Starts a level, asking first when that would throw away a game in
 * progress. Shared by the level picker on the page and the header's game
 * selector (0020). Render `abandonDialog` next to whatever calls
 * `changeDifficulty`. `onStart` runs once the new game is dealt.
 */
export function useChangeDifficulty(onStart?: () => void) {
  const { t } = useTranslation();
  const actor = useGameActorRef();
  const isPlaying = useGameSelector((snapshot) => snapshot.matches("playing"));
  const hasProgress = useGameSelector(
    (snapshot) => snapshot.context.startedAt > 0,
  );
  const setDifficulty = useSettings((state) => state.setDifficulty);
  // Difficulty waiting on the abandon dialog; null while it is closed.
  const [pendingDifficulty, setPendingDifficulty] = useState<Difficulty | null>(
    null,
  );

  function startGame(next: Difficulty) {
    setDifficulty(next);
    actor.send(newGameEvent(next));
    onStart?.();
  }

  function changeDifficulty(next: Difficulty) {
    if (isPlaying && hasProgress) {
      setPendingDifficulty(next);

      return;
    }

    startGame(next);
  }

  const abandonDialog = (
    <ConfirmDialog
      isOpen={pendingDifficulty !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) setPendingDifficulty(null);
      }}
      title={t("game.abandonConfirm")}
      description={t("game.abandonDescription")}
      confirmLabel={t("game.abandon")}
      onConfirm={() => pendingDifficulty && startGame(pendingDifficulty)}
    />
  );

  return { changeDifficulty, abandonDialog };
}
