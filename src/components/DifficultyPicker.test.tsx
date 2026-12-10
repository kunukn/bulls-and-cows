import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import {
  CLASSIC_VARIANTS,
  DIFFICULTIES,
  DIFFICULTY_KEYS,
  type ClassicVariant,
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
 * A segment or menu row is named after its level, then its counts ("Classic4
 * pegs…", as jsdom lays nothing out). A count or the end must follow the
 * name, so "Classic" doesn't find "Classic 7".
 */
function isNamed(difficulty: Difficulty) {
  const levelName = en.difficulty[difficulty];

  return (name: string) =>
    name.startsWith(levelName) && /^(\d|$)/.test(name.slice(levelName.length));
}

function getSegment(difficulty: Difficulty) {
  return screen.getByRole<HTMLInputElement>("radio", {
    name: isNamed(difficulty),
  });
}

function getVariantButton() {
  return screen.getByRole("button", { name: en.difficulty.variant });
}

/* Opens the ▾ menu and returns the row for a variant. */
async function openVariant(variant: ClassicVariant) {
  await userEvent.click(getVariantButton());

  return screen.getByRole("menuitemradio", {
    name: isNamed(variant),
  });
}

describe("the Classic segment", () => {
  it.each(CLASSIC_VARIANTS)(
    "is the selected one on %s, and names it",
    async (variant) => {
      renderPicker(variant);

      expect(getSegment(variant)).toBeChecked();
      expect(getSegment("easy")).not.toBeChecked();
      expect(getSegment("hard")).not.toBeChecked();
      expect(await openVariant(variant)).toBeChecked();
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

    await userEvent.click(await openVariant("classicPlusPlus"));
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

    await userEvent.click(await openVariant("classicPlusPlus"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("classicPlusPlus");
  });

  it("ticks no variant on Easy or Hard, so picking any of them is a change", async () => {
    useSettings.getState().setDifficulty("classicPlus");
    const onChange = renderPicker("hard");

    await userEvent.click(getVariantButton());
    for (const item of screen.getAllByRole("menuitemradio")) {
      expect(item).not.toBeChecked();
    }

    await userEvent.click(
      screen.getByRole("menuitemradio", {
        name: isNamed("classicPlus"),
      }),
    );
    expect(onChange).toHaveBeenCalledExactlyOnceWith("classicPlus");
  });

  it("changes nothing when the variant being played is picked again", async () => {
    const onChange = renderPicker("classicPlus");

    await userEvent.click(await openVariant("classicPlus"));

    expect(onChange).not.toHaveBeenCalled();
  });

  it("stays on the current variant when the change is turned down", async () => {
    // The game page asks before abandoning a game; Cancel changes nothing.
    renderPicker("classic");

    await userEvent.click(await openVariant("classicPlusPlus"));

    expect(getSegment("classic")).toBeChecked();
    expect(await openVariant("classic")).toBeChecked();
  });

  it("hands focus to the segment after a pick, so arrows move between levels", async () => {
    render(<FollowingPicker start="easy" />);

    await userEvent.click(await openVariant("classicPlus"));

    await waitFor(() => expect(getSegment("classicPlus")).toHaveFocus());
  });

  it("gives focus back to the ▾ when the menu is closed without a pick", async () => {
    render(<FollowingPicker start="classic" />);

    await userEvent.click(getVariantButton());
    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(getVariantButton()).toHaveFocus());
  });
});

it("reaches every level, as a segment or in the variant menu", async () => {
  renderPicker("easy");
  const segments = screen
    .getAllByRole<HTMLInputElement>("radio")
    .map((radio) => radio.value);

  await userEvent.click(getVariantButton());
  const reachable = [
    ...segments,
    ...CLASSIC_VARIANTS.filter((variant) =>
      screen.queryByRole("menuitemradio", {
        name: isNamed(variant),
      }),
    ),
  ];

  expect(reachable).toEqual(expect.arrayContaining(DIFFICULTY_KEYS));
});

it("tells the variants apart by their colour counts in the menu", async () => {
  renderPicker("easy");

  for (const variant of CLASSIC_VARIANTS) {
    const item = await openVariant(variant);

    expect(item).toHaveAccessibleName(
      expect.stringContaining(
        en.difficulty.colors.replace(
          "{{colors}}",
          String(DIFFICULTIES[variant].colors),
        ),
      ),
    );
    await userEvent.keyboard("{Escape}");
  }
});

it("keeps every control's name when words are swapped for stars", () => {
  useSettings.getState().setMinimalText(true);
  renderPicker("classicPlusPlus");

  expect(getSegment("easy")).toBeInTheDocument();
  expect(getSegment("classicPlusPlus")).toBeChecked();
  expect(getSegment("hard")).toBeInTheDocument();
  expect(getVariantButton()).toBeInTheDocument();
});
