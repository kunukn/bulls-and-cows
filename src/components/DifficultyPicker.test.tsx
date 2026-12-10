import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import {
  CLASSIC_VARIANTS,
  DIFFICULTIES,
  DIFFICULTY_KEYS,
  type Difficulty,
} from "@/features/game/logic";
import { useSettings } from "@/features/game/store/settings";
import en from "@/i18n/locales/en.json";
import { DifficultyPicker } from "./DifficultyPicker";

/* Each test starts as a new player: no save, store back to its defaults. */
beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
});

function renderPicker(value: Difficulty) {
  const onChange = vi.fn<(difficulty: Difficulty) => void>();
  render(
    <DifficultyPicker
      name="difficulty"
      legend={en.difficulty.legend}
      value={value}
      onChange={onChange}
    />,
  );

  return onChange;
}

/* A page that follows the picker, like High scores does. */
function FollowingPicker({ start }: { start: Difficulty }) {
  const [value, setValue] = useState(start);

  return (
    <DifficultyPicker
      name="difficulty"
      legend={en.difficulty.legend}
      value={value}
      onChange={setValue}
    />
  );
}

/*
 * A segment is named after its level, then its counts ("Classic+4 pegs…"
 * here, as jsdom lays nothing out). A count or the end must follow the name,
 * so "Classic" doesn't find "Classic+".
 */
function getSegment(difficulty: Difficulty) {
  const levelName = en.difficulty[difficulty];

  return screen.getByRole<HTMLInputElement>("radio", {
    name: (name) =>
      name.startsWith(levelName) &&
      /^(\d|$)/.test(name.slice(levelName.length)),
  });
}

function getVariantMenu() {
  return screen.getByRole<HTMLSelectElement>("combobox", {
    name: en.difficulty.variant,
  });
}

describe("the Classic segment", () => {
  it.each(CLASSIC_VARIANTS)(
    "is the selected one on %s, and names it",
    (variant) => {
      renderPicker(variant);

      expect(getSegment(variant)).toBeChecked();
      expect(getSegment("easy")).not.toBeChecked();
      expect(getSegment("hard")).not.toBeChecked();
      expect(getVariantMenu()).toHaveValue(variant);
    },
  );

  it("starts Classic for a new player", async () => {
    const onChange = renderPicker("easy");

    await userEvent.click(getSegment("classic"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("classic");
  });

  it("goes back to the variant played last", async () => {
    useSettings.getState().setDifficulty("classicPlus");
    useSettings.getState().setDifficulty("easy");
    const onChange = renderPicker("easy");

    await userEvent.click(getSegment("classicPlus"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("classicPlus");
  });

  it("keeps the variant last shown while Easy or Hard is browsed, without changing the one played", async () => {
    render(<FollowingPicker start="easy" />);

    await userEvent.selectOptions(getVariantMenu(), "classicPlusPlus");
    await userEvent.click(getSegment("hard"));
    expect(getSegment("classicPlusPlus")).not.toBeChecked();

    await userEvent.click(getSegment("classicPlusPlus"));

    expect(getSegment("classicPlusPlus")).toBeChecked();
    expect(useSettings.getState().classicVariant).toBe("classic");
  });
});

describe("the variant menu", () => {
  it("goes straight to a variant from another level, in one change", async () => {
    const onChange = renderPicker("hard");

    await userEvent.selectOptions(getVariantMenu(), "classicPlusPlus");

    expect(onChange).toHaveBeenCalledExactlyOnceWith("classicPlusPlus");
  });

  it("has no variant chosen on Easy or Hard, so picking any of them is a change", () => {
    useSettings.getState().setDifficulty("classicPlus");
    renderPicker("hard");

    expect(getVariantMenu()).toHaveValue("");
    for (const option of within(
      getVariantMenu(),
    ).getAllByRole<HTMLOptionElement>("option")) {
      expect(option.selected).toBe(option.value === "");
    }
  });

  it("stays on the current variant when the change is turned down", async () => {
    // The game page asks before abandoning a game; Cancel changes nothing.
    renderPicker("classic");

    await userEvent.selectOptions(getVariantMenu(), "classicPlusPlus");

    expect(getVariantMenu()).toHaveValue("classic");
    expect(getSegment("classic")).toBeChecked();
  });

  it("hands focus to the segment after a tap, so number keys reach the board", async () => {
    render(<FollowingPicker start="easy" />);

    await userEvent.selectOptions(getVariantMenu(), "classicPlus");

    expect(getSegment("classicPlus")).toHaveFocus();
  });

  it("keeps focus while the keyboard steps through the variants", () => {
    render(<FollowingPicker start="classic" />);
    const menu = getVariantMenu();
    menu.focus();

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    fireEvent.change(menu, { target: { value: "classicPlus" } });

    expect(menu).toHaveFocus();
    expect(menu).toHaveValue("classicPlus");
  });
});

it("reaches every level, as a segment or in the variant menu", () => {
  renderPicker("easy");
  const reachable = [
    ...screen.getAllByRole<HTMLInputElement>("radio"),
    ...within(getVariantMenu()).getAllByRole<HTMLOptionElement>("option"),
  ].map((control) => control.value);

  expect(reachable).toEqual(expect.arrayContaining(DIFFICULTY_KEYS));
});

it("tells the variants apart by their colour counts in the menu", () => {
  renderPicker("easy");

  for (const variant of CLASSIC_VARIANTS) {
    const option = within(getVariantMenu()).getByRole("option", {
      name: (name) => name.startsWith(`${en.difficulty[variant]} ·`),
    });

    expect(option).toHaveTextContent(
      en.difficulty.colors.replace(
        "{{colors}}",
        String(DIFFICULTIES[variant].colors),
      ),
    );
  }
});

it("keeps every control's name when words are swapped for stars", () => {
  useSettings.getState().setMinimalText(true);
  renderPicker("classicPlusPlus");

  expect(getSegment("easy")).toBeInTheDocument();
  expect(getSegment("classicPlusPlus")).toBeChecked();
  expect(getSegment("hard")).toBeInTheDocument();
  expect(getVariantMenu()).toBeInTheDocument();
});
