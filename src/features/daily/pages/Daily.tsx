import { DailyMachineProvider } from "@/features/daily/DailyMachineProvider";
import { DailyDoneElsewhere } from "@/features/daily/components/DailyDoneElsewhere";
import { DailyHeader } from "@/features/daily/components/DailyHeader";
import { dailyNumber } from "@/features/daily/daily";
import { isPlayedElsewhere } from "@/features/daily/persistence";
import { Play } from "@/features/game/pages/Play";
import { useState } from "react";

/*
 * Today's number when it has a result but no board here (0012); the file
 * that brought it can hold a day still to come here, a timezone ahead.
 */
function dayPlayedElsewhere(): number | null {
  const today = dailyNumber();

  return isPlayedElsewhere(today) ? today : null;
}

/* The play page, run on the daily code's own game (0012). */
export function Daily() {
  /*
   * Decided on arrival and when the page moves on to a new day, never in
   * between: a game finished on this page records a result too, and its board
   * must stay.
   * Null once the board is to be shown.
   */
  const [elsewhereDay, setElsewhereDay] = useState(dayPlayedElsewhere);

  if (elsewhereDay !== null) {
    return (
      <div className="flex flex-col gap-4">
        <DailyHeader number={elsewhereDay} />
        <DailyDoneElsewhere
          number={elsewhereDay}
          onPlayNext={() => setElsewhereDay(dayPlayedElsewhere())}
        />
      </div>
    );
  }

  return (
    <DailyMachineProvider onPlayedElsewhere={setElsewhereDay}>
      <Play />
    </DailyMachineProvider>
  );
}
