import { paths } from "@/app/paths";
import { paletteFor } from "@/features/game/logic";
import { gameMachine } from "@/features/game/machine";
import { GameMachineProvider } from "@/features/game/machine-context";
import { saveGame } from "@/features/game/persistence";
import { useSettings } from "@/features/game/store/settings";
import en from "@/i18n/locales/en.json";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { createActor } from "xstate";
import { GameSelector } from "./GameSelector";

/* Each test starts as a new player: no save, store back to its defaults. */
beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
});

/* The selector in the header of either play page, as Layout places it. */
function renderSelector(path: string = paths.play) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <GameMachineProvider>
        <Routes>
          <Route
            path={paths.play}
            element={
              <>
                <GameSelector isDailyPage={false} />
                <p>Practice page</p>
              </>
            }
          />
          <Route path={paths.daily} element={<GameSelector isDailyPage />} />
        </Routes>
      </GameMachineProvider>
    </MemoryRouter>,
  );
}

async function openMenu() {
  await userEvent.click(
    screen.getByRole("button", { name: en.common.gameSelector }),
  );
}

/*
 * A row's name runs its level name into its counts ("Easy4 pegs…"), so
 * "Easy" must not also match "Easy Mini".
 */
function getLevel(levelName: string) {
  return screen.getByRole("menuitemradio", {
    name: (name) =>
      name.startsWith(levelName) &&
      /^(\d|$)/.test(name.slice(levelName.length)),
  });
}

it("starts the level picked and ticks it next time", async () => {
  renderSelector();

  await openMenu();
  await userEvent.click(getLevel(en.difficulty.classic8));

  expect(useSettings.getState().difficulty).toBe("classic8");

  await openMenu();

  expect(getLevel(en.difficulty.classic8)).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

it.each([
  { isDailyEnabled: true, count: 1 },
  { isDailyEnabled: false, count: 0 },
])(
  "lists today's daily code only with the Daily code switch on: $isDailyEnabled",
  async ({ isDailyEnabled, count }) => {
    useSettings.setState({ isDailyEnabled });
    renderSelector();

    await openMenu();

    expect(
      screen.queryAllByRole("menuitem", { name: /Daily code/ }),
    ).toHaveLength(count);
  },
);

it("asks before a pick throws away a game in progress", async () => {
  const actor = createActor(gameMachine, {
    input: { difficulty: "easy" },
  }).start();
  actor.send({ type: "ADD_PEG", color: paletteFor("easy")[0] });
  saveGame(actor.getSnapshot());
  renderSelector();

  await openMenu();
  await userEvent.click(getLevel(en.difficulty.hard6));

  expect(
    await screen.findByRole("alertdialog", { name: en.game.abandonConfirm }),
  ).toBeInTheDocument();
  expect(useSettings.getState().difficulty).toBe("easy");
});

it("on the daily page, starts the level and goes to the practice page", async () => {
  renderSelector(paths.daily);

  await openMenu();

  // Today's code is the page itself, and no level is being played there.
  expect(screen.queryByRole("menuitem", { name: /Daily code/ })).toBeNull();
  expect(getLevel(en.difficulty.easy)).toHaveAttribute("aria-checked", "false");

  await userEvent.click(getLevel(en.difficulty.easy));

  expect(await screen.findByText("Practice page")).toBeInTheDocument();
  expect(useSettings.getState().difficulty).toBe("easy");
});
