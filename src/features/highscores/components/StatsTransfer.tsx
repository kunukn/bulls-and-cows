import { useDailyResults } from "@/features/daily/store";
import { useSettings } from "@/features/game/store/settings";
import { cn } from "@/utils/cn";
import { Download, Upload } from "lucide-react";
import { useRef, type ChangeEvent, type Ref } from "react";
import { useTranslation } from "react-i18next";
import {
  exportStats,
  importStats,
  parseStatsFile,
  statsFileName,
} from "../transfer";
import { hasPracticeData, useHighScores } from "../store";

/* As quiet as Clear all scores: few players move between devices (0017). */
const LINK_CLASS =
  "text-sm text-muted-foreground underline-offset-2 hover:text-foreground";

/* What the last tool at the foot of High scores did, Clear all scores included. */
export type FootStatus = "imported" | "importFailed" | "cleared" | null;

type StatsTransferProps = {
  /* Read out by the status line beside the links. */
  status: FootStatus;
  onStatusChange: (status: FootStatus) => void;
  /* Where focus goes when Clear all scores removes itself. */
  importRef?: Ref<HTMLButtonElement>;
};

/* Export and Import for moving stats to another device, as a file (0017). */
export function StatsTransfer({
  status,
  onStatusChange,
  importRef,
}: StatsTransferProps) {
  const { t } = useTranslation();
  const isMinimalText = useSettings((state) => state.isMinimalText);
  const hasDailyResults = useDailyResults(
    (state) => Object.keys(state.results).length > 0,
  );
  const hasPracticeScores = useHighScores(hasPracticeData);
  // Import stays: a new device, with nothing to export yet, needs it most.
  const hasStatsToExport = hasDailyResults || hasPracticeScores;
  const fileInput = useRef<HTMLInputElement>(null);
  const linkClass = cn(
    LINK_CLASS,
    isMinimalText ? "rounded-md p-2" : "hover:underline",
  );

  function handleExport() {
    const json = JSON.stringify(exportStats());
    const url = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    // A native download: the browser saves it, or offers Files on iOS.
    const link = document.createElement("a");
    link.href = url;
    link.download = statsFileName();
    link.click();
    URL.revokeObjectURL(url);
    onStatusChange(null);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Lets the same file be picked again after a change.
    event.target.value = "";
    if (!file) return;

    const parsed = parseStatsFile(await file.text());
    if (parsed) importStats(parsed);
    onStatusChange(parsed ? "imported" : "importFailed");
  }

  return (
    <div className="flex items-center gap-3">
      {hasStatsToExport && (
        <button
          type="button"
          onClick={handleExport}
          title={t("highScores.exportTitle")}
          className={linkClass}
        >
          {isMinimalText && <Download aria-hidden className="size-5" />}
          <span className={isMinimalText ? "sr-only" : undefined}>
            {t("highScores.export")}
          </span>
        </button>
      )}
      <button
        ref={importRef}
        type="button"
        onClick={() => fileInput.current?.click()}
        title={t("highScores.importTitle")}
        className={linkClass}
      >
        {isMinimalText && <Upload aria-hidden className="size-5" />}
        <span className={isMinimalText ? "sr-only" : undefined}>
          {t("highScores.import")}
        </span>
      </button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        tabIndex={-1}
        aria-hidden
        onChange={handleFile}
        className="hidden"
      />
      {/* <output> is a status region: the result is read out when it changes. */}
      <output className="text-sm text-muted-foreground">
        {status && t(`highScores.${status}`)}
      </output>
    </div>
  );
}
