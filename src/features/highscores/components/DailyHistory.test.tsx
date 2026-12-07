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

/* The result rows, without heading rows: a row of cells is a finished day. */
function resultRows(): HTMLElement[] {
  return screen
    .getAllByRole("row")
    .filter((row) => within(row).queryAllByRole("cell").length > 0);
}

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
  useDailyResults.setState(useDailyResults.getInitialState(), true);
});

it("lists finished days newest first, each with its own date", () => {
  // All in November 2026, so the list isn't folded into months.
  record(1, { isWon: true, guesses: 5, elapsedMs: 83_400 });
  record(8, { isWon: true, guesses: 3, elapsedMs: 61_000 });
  record(3, { isWon: true, guesses: 4, elapsedMs: 45_000 });

  renderHistory();

  const firstCells = resultRows().map(
    (row) => within(row).getAllByRole("cell")[0].textContent,
  );
  expect(firstCells).toEqual(["8", "3", "1"]);
  // Daily #1 is 23 November 2026 (0012), so #3 is two days later.
  const third = within(resultRows()[1]);
  expect(third.getByText("Nov 25, 2026")).toBeInTheDocument();
  expect(third.getByText("4")).toBeInTheDocument();
  expect(third.getByText("0:45")).toBeInTheDocument();
});

it("folds the days by month once there's more than one, the newest two open", () => {
  // Daily #1 is 23 November 2026 (0012): #9 is 1 December, #40 is 1 January.
  record(1, { isWon: true, guesses: 5, elapsedMs: 83_400 });
  record(9, { isWon: true, guesses: 4, elapsedMs: 61_000 });
  record(10, { isWon: true, guesses: 6, elapsedMs: 45_000 });
  record(40, { isWon: false, guesses: 8, elapsedMs: 90_000 });

  renderHistory();

  const months = screen.getAllByRole("group");
  expect(months.map((month) => month.hasAttribute("open"))).toEqual([
    true,
    true,
    false,
  ]);
  const [january, december, november] = months.map((month) => within(month));
  expect(january.getByText("January 2027")).toBeInTheDocument();
  expect(january.getByText("0 of 1 solved")).toBeInTheDocument();
  expect(december.getByText("2 of 2 solved")).toBeInTheDocument();
  // Inside a month the year is already said.
  expect(december.getByText("Dec 1")).toBeInTheDocument();
  expect(november.getByText("November 2026")).toBeInTheDocument();
  expect(november.getByText("1 of 1 solved")).toBeInTheDocument();
});

it("keeps one plain list while every day is in the same month", () => {
  record(1, { isWon: true, guesses: 5, elapsedMs: 83_400 });
  record(8, { isWon: true, guesses: 3, elapsedMs: 61_000 });

  renderHistory();

  expect(screen.queryByRole("group")).not.toBeInTheDocument();
  expect(resultRows()).toHaveLength(2);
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
