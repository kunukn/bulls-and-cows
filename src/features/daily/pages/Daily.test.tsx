import { dailyNumber } from "@/features/daily/daily";
import { useDailyResults } from "@/features/daily/store";
import { useSettings } from "@/features/game/store/settings";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { Daily } from "./Daily";

function renderDaily() {
  render(
    <MemoryRouter>
      <Daily />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
  useDailyResults.setState(useDailyResults.getInitialState(), true);
});

/* Import brings today's result but not its board (0017); one try a day (0012). */
it("shows an imported day as done instead of dealing its code again", () => {
  useDailyResults
    .getState()
    .record(dailyNumber(), { isWon: true, guesses: 6, elapsedMs: 651_928 });

  renderDaily();

  expect(screen.getByText(/Cracked in 6 guesses/)).toBeInTheDocument();
  expect(screen.getByText(/another browser/)).toBeInTheDocument();
  expect(screen.getByRole("timer")).toHaveTextContent(/Next code in/);
  expect(screen.queryByRole("region", { name: "Board" })).toBeNull();
});

it("deals today's code when it hasn't been played", () => {
  // jsdom has no AudioContext for the board's sounds.
  useSettings.setState({ isSoundEnabled: false });
  renderDaily();

  expect(screen.getByRole("region", { name: "Board" })).toBeInTheDocument();
  expect(screen.queryByText(/another browser/)).toBeNull();
});
