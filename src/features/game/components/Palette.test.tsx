import type { Difficulty } from "@/features/game/logic";
import { GameActorProvider } from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { render, screen } from "@testing-library/react";
import { Palette } from "./Palette";

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
});

// Pink's key depends on the level, so a number tied to the colour would lie (0004).
test.each<[Difficulty, string]>([
  ["classic7", "7"],
  ["classic8", "8"],
])("on %s the pink number peg shows its key, %s", (difficulty, digit) => {
  useSettings.setState({ pegStyle: "numbers" });
  render(
    <GameActorProvider options={{ input: { difficulty } }}>
      <Palette />
    </GameActorProvider>,
  );

  expect(
    screen.getByRole("button", { name: `Add pink (key ${digit})` }),
  ).toHaveTextContent(new RegExp(`^${digit}$`));
});
