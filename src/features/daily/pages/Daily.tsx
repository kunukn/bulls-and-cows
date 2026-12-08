import { DailyMachineProvider } from "@/features/daily/DailyMachineProvider";
import { DailyDoneElsewhere } from "@/features/daily/components/DailyDoneElsewhere";
import { DailyHeader } from "@/features/daily/components/DailyHeader";
import { dailyNumber } from "@/features/daily/daily";
import { isPlayedElsewhere } from "@/features/daily/persistence";
import { Play } from "@/features/game/pages/Play";
import { useState } from "react";

/* The play page, run on the daily code's own game (0012). */
export function Daily() {
  /*
   * Decided once, on arrival: a game finished on this page records a result
   * too, and its board must stay. Null once the board is to be shown.
   */
  const [elsewhereDay, setElsewhereDay] = useState(() => {
    const today = dailyNumber();

    return isPlayedElsewhere(today) ? today : null;
  });

  if (elsewhereDay !== null) {
    return (
      <div className="flex flex-col gap-4">
        <DailyHeader number={elsewhereDay} />
        <DailyDoneElsewhere
          number={elsewhereDay}
          onPlayNext={() => setElsewhereDay(null)}
        />
      </div>
    );
  }

  return (
    <DailyMachineProvider>
      <Play />
    </DailyMachineProvider>
  );
}
