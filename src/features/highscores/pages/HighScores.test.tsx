import { useDailyResults } from "@/features/daily/store";
import { GameActorProvider } from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { useHighScores } from "../store";
import { HighScores } from "./HighScores";

function renderHighScores() {
  render(
    <MemoryRouter>
      <GameActorProvider options={{ input: { difficulty: "classic6" } }}>
        <HighScores />
      </GameActorProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
  useDailyResults.setState(useDailyResults.getInitialState(), true);
  useHighScores.setState(useHighScores.getInitialState(), true);
  useHighScores
    .getState()
    .recordGame("classic6", { id: 1, isWon: true, guesses: 5 });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Clear all scores", () => {
  it("says the scores are cleared and keeps keyboard focus in the row", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderHighScores();

    await userEvent.click(
      screen.getByRole("button", { name: "Clear all scores" }),
    );

    expect(screen.getByRole("status")).toHaveTextContent("Scores cleared");
    expect(screen.getByRole("button", { name: "Import" })).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: "Clear all scores" }),
    ).not.toBeInTheDocument();
  });

  it("changes nothing and says nothing when the question is declined", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    renderHighScores();
    const clearAll = screen.getByRole("button", { name: "Clear all scores" });

    await userEvent.click(clearAll);

    expect(screen.getByRole("status")).toHaveTextContent("");
    expect(clearAll).toBeInTheDocument();
    expect(useHighScores.getState().stats.classic6.played).toBe(1);
  });
});
