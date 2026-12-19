import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GameActorProvider } from "@/features/game/machine-context";
import type { PegStyle } from "@/features/game/store/settings";
import en from "@/i18n/locales/en.json";
import { PegStylePicker } from "./PegStylePicker";

function renderPicker(value: PegStyle) {
  const onChange = vi.fn<(pegStyle: PegStyle) => void>();
  // Number pegs read the level in play, as they do in the Settings drawer.
  render(
    <GameActorProvider options={{ input: { difficulty: "classic6" } }}>
      <PegStylePicker value={value} onChange={onChange} />
    </GameActorProvider>,
  );

  return onChange;
}

const getTile = (name: string) => screen.getByRole("radio", { name });
const getColorSwitch = () =>
  screen.getByRole("switch", { name: en.common.pegColor });

test("turning colour off keeps the mark", async () => {
  const onChange = renderPicker("colorPets");

  await userEvent.click(getColorSwitch());

  expect(onChange).toHaveBeenCalledWith("pets");
});

test("picking another mark keeps colour off", async () => {
  const onChange = renderPicker("pets");

  await userEvent.click(getTile(en.common.pegMarks.numbers));

  expect(onChange).toHaveBeenCalledWith("numbers");
});

test("picking another mark keeps colour on", async () => {
  const onChange = renderPicker("colorShape");

  await userEvent.click(getTile(en.common.pegMarks.pets));

  expect(onChange).toHaveBeenCalledWith("colorPets");
});

test("plain pegs turn grey without colour (0004)", async () => {
  const onChange = renderPicker("color");

  await userEvent.click(getColorSwitch());

  expect(onChange).toHaveBeenCalledWith("grey");
});

test("picking plain pegs keeps colour off", async () => {
  const onChange = renderPicker("shape");

  await userEvent.click(getTile(en.common.pegMarks.plain));

  expect(onChange).toHaveBeenCalledWith("grey");
});

test("grey pegs show as plain and get their colour back", async () => {
  const onChange = renderPicker("grey");

  expect(getTile(en.common.pegMarks.plain)).toBeChecked();
  expect(getColorSwitch()).not.toBeChecked();

  await userEvent.click(getColorSwitch());

  expect(onChange).toHaveBeenCalledWith("color");
});
