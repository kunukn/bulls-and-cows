import { useDailyResults } from "@/features/daily/store";
import { DIFFICULTIES } from "@/features/game/logic";
import { useSettings } from "@/features/game/store/settings";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useHighScores } from "../store";
import { exportStats } from "../transfer";
import { useState } from "react";
import { StatsTransfer, type FootStatus } from "./StatsTransfer";

const { record } = useDailyResults.getState();

function resetStores() {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
  useDailyResults.setState(useDailyResults.getInitialState(), true);
  useHighScores.setState(useHighScores.getInitialState(), true);
}

/*
 * Picks a file the way the native file picker hands it over. Import opens
 * that picker, which jsdom can't show, so the file goes straight to its
 * hidden input: the one place this test reaches past roles.
 */
async function pickFile(contents: string) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("No file input");

  const file = new File([contents], "tyrko-stats.json", {
    type: "application/json",
  });
  await userEvent.upload(input, file);
}

/* The page owns the status line's state; this stands in for it. */
function Transfer() {
  const [status, setStatus] = useState<FootStatus>(null);

  return <StatsTransfer status={status} onStatusChange={setStatus} />;
}

beforeEach(resetStores);

it("says a file isn't a stats file and leaves the stats as they were", async () => {
  record(10, { isWon: true, guesses: 4, elapsedMs: 50_000 });
  const before = useDailyResults.getState().results;
  render(<Transfer />);

  await pickFile(JSON.stringify({ kind: "tyrko-stats", version: 1 }));

  expect(await screen.findByText("Not a stats file")).toBeInTheDocument();
  expect(useDailyResults.getState().results).toEqual(before);
});

it("says so when it imports a file, and adds its days", async () => {
  record(10, { isWon: true, guesses: 4, elapsedMs: 50_000 });
  const exported = JSON.stringify(exportStats());
  resetStores();
  record(11, { isWon: true, guesses: 5, elapsedMs: 60_000 });
  render(<Transfer />);

  await pickFile(exported);

  expect(await screen.findByText("Stats imported")).toBeInTheDocument();
  expect(Object.keys(useDailyResults.getState().results)).toEqual(["10", "11"]);
});

describe("Export", () => {
  const queryExport = () => screen.queryByRole("button", { name: "Export" });

  it("is left out while there's nothing to export, and Import stays", () => {
    render(<Transfer />);

    expect(queryExport()).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import" })).toBeInTheDocument();
  });

  it("is offered once a daily code is finished", () => {
    record(10, { isWon: true, guesses: 4, elapsedMs: 50_000 });
    render(<Transfer />);

    expect(queryExport()).toBeInTheDocument();
  });

  it("is offered for practice stats alone, a lost game included", () => {
    useHighScores.getState().recordGame("classic6", {
      id: 1,
      isWon: false,
      guesses: DIFFICULTIES.classic6.maxGuesses,
    });
    render(<Transfer />);

    expect(queryExport()).toBeInTheDocument();
  });

  it("appears as soon as an import brings stats", async () => {
    record(10, { isWon: true, guesses: 4, elapsedMs: 50_000 });
    const exported = JSON.stringify(exportStats());
    resetStores();
    render(<Transfer />);
    expect(queryExport()).not.toBeInTheDocument();

    await pickFile(exported);

    expect(
      await screen.findByRole("button", { name: "Export" }),
    ).toBeInTheDocument();
  });
});
