import {
  dailyGameInput,
  dailyNumber,
  dailySecret,
  STREAK_MAX_GUESSES,
} from "@/features/daily/daily";
import { saveDailyGame } from "@/features/daily/persistence";
import { useDailyResults } from "@/features/daily/store";
import { gameMachine } from "@/features/game/machine";
import { useSettings } from "@/features/game/store/settings";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { createActor } from "xstate";
import { Daily } from "./Daily";

function renderDaily() {
  render(
    <MemoryRouter>
      <Daily />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.useRealTimers();
});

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
  expect(screen.getByText(/isn't saved in this browser/)).toBeInTheDocument();
  expect(screen.getByRole("timer")).toHaveTextContent(/Next code in/);
  expect(screen.queryByRole("region", { name: "Board" })).toBeNull();
});

/* Wins on the given number of days up to yesterday. */
function winDaysBefore(today: number, count: number) {
  const { record } = useDailyResults.getState();
  for (let day = today - count; day < today; day++) {
    record(day, { isWon: true, guesses: 4, elapsedMs: 60_000 });
  }
}

it.each([
  { maxGuesses: 7, isSaid: true },
  // Nothing changes: the next code has 8 rows again.
  { maxGuesses: 8, isSaid: false },
])(
  "after a loss on $maxGuesses rows, says the rows are back: $isSaid",
  ({ maxGuesses, isSaid }) => {
    useDailyResults.getState().record(dailyNumber(), {
      isWon: false,
      guesses: maxGuesses,
      elapsedMs: 60_000,
      maxGuesses,
    });

    renderDaily();

    expect(
      screen.queryAllByText("The next code is back to 8 rows."),
    ).toHaveLength(isSaid ? 1 : 0);
  },
);

/* Fewer rows without a reason look like a bug (0012). */
it.each([
  { streak: 0, line: null },
  { streak: 1, line: "A streak takes a row away: 7 rows today." },
  { streak: 10, line: "10 wins in a row: 6 rows today." },
])("after $streak wins in a row, says: $line", ({ streak, line }) => {
  // The board's sounds need an AudioContext, which jsdom lacks.
  useSettings.setState({ isSoundEnabled: false });
  winDaysBefore(dailyNumber(), streak);

  renderDaily();

  const lines = screen.queryAllByText(/rows today/);
  expect(lines.map((element) => element.textContent)).toEqual(
    line ? [line] : [],
  );
});

/*
 * A build from before the rows followed the streak dealt everyone 7, and a
 * board keeps its rows from the first guess on (0012).
 */
it.each([
  { streak: 0, lines: 0, rowsDrawn: 7 },
  // With a streak the 8th row is drawn too, capped.
  { streak: 1, lines: 1, rowsDrawn: 8 },
])(
  "blames a streak for a begun 7-row board only if there is one: $streak",
  ({ streak, lines, rowsDrawn }) => {
    // The board's sounds need an AudioContext, which jsdom lacks.
    useSettings.setState({ isSoundEnabled: false });
    const today = dailyNumber();
    winDaysBefore(today, streak);
    const actor = createActor(gameMachine, {
      input: dailyGameInput(today, STREAK_MAX_GUESSES),
    }).start();
    actor.subscribe(saveDailyGame);
    for (const color of dailySecret(today).map(() => "red" as const)) {
      actor.send({ type: "ADD_PEG", color });
    }
    actor.send({ type: "SUBMIT" });

    renderDaily();

    const board = screen.getByRole("region", { name: "Board" });
    expect(screen.queryAllByText(/rows today/)).toHaveLength(lines);
    expect(
      within(board).getAllByRole("listitem", { hidden: true }),
    ).toHaveLength(rowsDrawn);
  },
);

/* The line going would move the board under the player's finger (0012). */
it("keeps the rows line through a game played past midnight", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 8, 23, 59, 50) });
  // The board's sounds need an AudioContext, which jsdom lacks.
  useSettings.setState({ isSoundEnabled: false });
  winDaysBefore(dailyNumber(), 1);
  renderDaily();

  act(() => vi.advanceTimersByTime(11_000));
  fireEvent.click(screen.getAllByRole("button", { name: /^Add / })[0]);

  expect(screen.getByText(/7 rows today/)).toBeInTheDocument();
});

it("deals today's code when it hasn't been played", () => {
  // jsdom has no AudioContext for the board's sounds.
  useSettings.setState({ isSoundEnabled: false });
  renderDaily();

  expect(screen.getByRole("region", { name: "Board" })).toBeInTheDocument();
  expect(screen.queryByText(/isn't saved in this browser/)).toBeNull();
});

/* A file from a device a timezone ahead can hold tomorrow's code too. */
it("keeps the next code done at midnight when it was imported as well", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 8, 23, 59, 58) });
  // The board's sounds need an AudioContext, which jsdom lacks.
  useSettings.setState({ isSoundEnabled: false });
  const today = dailyNumber();
  const { record } = useDailyResults.getState();
  record(today, { isWon: true, guesses: 5, elapsedMs: 90_000 });
  record(today + 1, { isWon: true, guesses: 4, elapsedMs: 60_000 });
  renderDaily();

  act(() => vi.advanceTimersByTime(3000));
  fireEvent.click(screen.getByRole("button", { name: "Play today's code" }));

  expect(
    screen.getByRole("heading", { name: `Daily code ${today + 1}` }),
  ).toBeInTheDocument();
  expect(screen.getByText(/Cracked in 4 guesses/)).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Board" })).toBeNull();
});

/* The same file, imported on a day whose own board was then finished here. */
it("doesn't deal an imported next code again from a finished board", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 8, 23, 59, 50) });
  // The board's sounds need an AudioContext, which jsdom lacks.
  useSettings.setState({ isSoundEnabled: false, isAutoSubmit: false });
  const today = dailyNumber();
  useDailyResults
    .getState()
    .record(today + 1, { isWon: true, guesses: 4, elapsedMs: 60_000 });
  renderDaily();
  for (const color of dailySecret(today)) {
    // The name ends with the colour's keyboard shortcut.
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(`^Add ${color}`) }),
    );
  }
  fireEvent.click(screen.getByRole("button", { name: "Check" }));
  // Finishing the board records a result too; the board must stay to share.
  expect(screen.getByRole("region", { name: "Board" })).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(11_000));
  fireEvent.click(screen.getByRole("button", { name: "Play today's code" }));

  expect(
    screen.getByRole("heading", { name: `Daily code ${today + 1}` }),
  ).toBeInTheDocument();
  expect(screen.getByText(/Cracked in 4 guesses/)).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Board" })).toBeNull();
});
