import {
  GameActorProvider,
  useGameActorRef,
} from "@/features/game/machine-context";
import { useEffect, useState } from "react";
import { dailyGameInput, dailyNumber, nextDailyEvent } from "./daily";
import {
  isPlayedElsewhere,
  loadDailyGame,
  recordDailyResult,
  saveDailyGame,
} from "./persistence";
import { dailyMaxGuessesFor } from "./store";

type SyncProps = {
  /* Moved on to a day that already has a result; must be a stable function. */
  onPlayedElsewhere: (day: number) => void;
};

type Props = SyncProps & {
  children: React.ReactNode;
};

/*
 * Runs the daily code as a second game beside the practice one: the same
 * machine, dealt from the date, with its own save. Components inside read
 * this game through the usual game hooks.
 */
export function DailyMachineProvider({ children, onPlayedElsewhere }: Props) {
  // Read once at mount; a later day arrives through NEXT_DAILY.
  const [today] = useState(() => dailyNumber());

  return (
    <GameActorProvider
      options={{
        input: dailyGameInput(today, dailyMaxGuessesFor(today)),
        snapshot: loadDailyGame(today),
      }}
    >
      <DailySync onPlayedElsewhere={onPlayedElsewhere} />
      {children}
    </GameActorProvider>
  );
}

function DailySync({ onPlayedElsewhere }: SyncProps) {
  const actorRef = useGameActorRef();

  useEffect(() => {
    const subscription = actorRef.subscribe((snapshot) => {
      const { dailyNumber: day } = snapshot.context;
      /*
       * An import can hold the next day too, a timezone ahead. Its try is
       * used, so the board isn't dealt, nor saved over the finished one (0012).
       */
      if (
        day !== null &&
        snapshot.matches("playing") &&
        isPlayedElsewhere(day)
      ) {
        onPlayedElsewhere(day);

        return;
      }

      saveDailyGame(snapshot);
      recordDailyResult(snapshot);
    });

    /*
     * An installed app is resumed, not reloaded, so yesterday's untouched
     * board would still be showing. The machine ignores this for a game
     * under way and when the day hasn't changed. A finished board stays, so
     * its result can still be shared: Play today's code moves on (0012).
     */
    function startTodayWhenVisible() {
      if (document.visibilityState !== "visible") return;

      if (!actorRef.getSnapshot().matches("playing")) return;

      const day = dailyNumber();
      actorRef.send(nextDailyEvent(day, dailyMaxGuessesFor(day)));
    }

    document.addEventListener("visibilitychange", startTodayWhenVisible);

    return () => {
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange", startTodayWhenVisible);
    };
  }, [actorRef, onPlayedElsewhere]);

  return null;
}
