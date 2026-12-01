import { dailyNumber } from "@/features/daily/daily";
import { useDailyResults } from "@/features/daily/store";
import { useSettings } from "@/features/game/store/settings";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { DailyHistory } from "./DailyHistory";

const { record } = useDailyResults.getState();

function renderHistory() {
  render(
    <MemoryRouter>
      <DailyHistory />
    </MemoryRouter>,
  );
}

/* The table's rows without its heading row. */
function resultRows(): HTMLElement[] {
  return screen.getAllByRole("row").slice(1);
}

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
  useDailyResults.setState(useDailyResults.getInitialState(), true);
});

it("lists finished days newest first, each with its own date", () => {
  record(1, { isWon: true, guesses: 5, elapsedMs: 83_400 });
  record(12, { isWon: true, guesses: 3, elapsedMs: 61_000 });
  record(3, { isWon: true, guesses: 4, elapsedMs: 45_000 });

  renderHistory();

  const firstCells = resultRows().map(
    (row) => within(row).getAllByRole("cell")[0].textContent,
  );
  expect(firstCells).toEqual(["12", "3", "1"]);
  // Daily #1 is 23 November 2026 (0012), so #3 is two days later.
  const third = within(resultRows()[1]);
  expect(third.getByText("Nov 25, 2026")).toBeInTheDocument();
  expect(third.getByText("4")).toBeInTheDocument();
  expect(third.getByText("0:45")).toBeInTheDocument();
});

it("says a lost day wasn't solved instead of counting its guesses", () => {
  record(2, { isWon: false, guesses: 8, elapsedMs: 120_000 });

  renderHistory();

  const [lost] = resultRows();
  expect(within(lost).getByText("Not solved")).toBeInTheDocument();
  expect(within(lost).queryByText("8")).not.toBeInTheDocument();
});

it("offers today's code until it has been finished", () => {
  record(dailyNumber() - 1, { isWon: true, guesses: 4, elapsedMs: 50_000 });
  renderHistory();

  expect(
    screen.getByRole("link", { name: "Play today's code" }),
  ).toBeInTheDocument();
});

it("marks today's row and stops offering today's code once it's finished", () => {
  record(dailyNumber() - 1, { isWon: true, guesses: 4, elapsedMs: 50_000 });
  record(dailyNumber(), { isWon: false, guesses: 8, elapsedMs: 70_000 });
  renderHistory();

  const [today, yesterday] = resultRows();
  expect(today).toHaveAttribute("aria-current", "date");
  expect(yesterday).not.toHaveAttribute("aria-current");
  expect(
    screen.queryByRole("link", { name: "Play today's code" }),
  ).not.toBeInTheDocument();
});

it("sums the listed days up as stats and a chart of wins", () => {
  const today = dailyNumber();
  // Two wins in a row up to yesterday, after a loss and a skipped day.
  record(today - 4, { isWon: false, guesses: 8, elapsedMs: 200_000 });
  record(today - 2, { isWon: true, guesses: 4, elapsedMs: 50_000 });
  record(today - 1, { isWon: true, guesses: 5, elapsedMs: 60_000 });

  renderHistory();

  // Each name with its number, paired the way a screen reader meets them.
  const names = screen.getAllByRole("term").map((term) => term.textContent);
  const values = screen
    .getAllByRole("definition")
    .map((definition) => definition.textContent);
  expect(
    Object.fromEntries(names.map((name, index) => [name, values[index]])),
  ).toEqual({
    Played: "3",
    "Win rate": "67%",
    Streak: "2",
    "Best streak": "2",
  });

  // One win each in 4 and 5 guesses; the loss after 8 guesses is no win in 8.
  const chart = within(
    screen.getByRole("list", { name: "Wins by number of guesses" }),
  );
  expect(chart.getByText("4: 1")).toBeInTheDocument();
  expect(chart.getByText("5: 1")).toBeInTheDocument();
  expect(chart.getByText("8: 0")).toBeInTheDocument();
});

it("explains an empty list instead of showing empty stats", () => {
  renderHistory();

  expect(screen.getByText(/No daily codes yet/)).toBeInTheDocument();
  expect(screen.queryByText("Played")).not.toBeInTheDocument();
});
