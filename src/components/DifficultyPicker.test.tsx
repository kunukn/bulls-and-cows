import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import {
  CLASSIC_VARIANTS,
  DIFFICULTIES,
  DIFFICULTY_KEYS,
  EASY_VARIANTS,
  HARD_VARIANTS,
  isEasyVariant,
  isHardVariant,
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

type Family = "easy" | "classic" | "hard";

const VARIANT_MENU_LABELS: Record<Family, string> = {
  easy: en.difficulty.easyVariant,
  classic: en.difficulty.classicVariant,
  hard: en.difficulty.hardVariant,
};

function getVariantButton(family: Family = "classic") {
  return screen.getByRole("button", { name: VARIANT_MENU_LABELS[family] });
}

function familyOf(variant: Difficulty): Family {
  if (isEasyVariant(variant)) return "easy";

  return isHardVariant(variant) ? "hard" : "classic";
}

/* Opens its family's ▾ menu and returns the row for a variant. */
async function openVariant(variant: Difficulty) {
  await userEvent.click(getVariantButton(familyOf(variant)));

  return screen.getByRole("menuitemradio", {
    name: isNamed(variant),
  });
}

describe("the Easy segment", () => {
  it.each(EASY_VARIANTS)(
    "is the selected one on %s, and names it",
    async (variant) => {
      renderPicker(variant);

      expect(getSegment(variant)).toBeChecked();
      expect(getSegment("classic6")).not.toBeChecked();
      expect(await openVariant(variant)).toBeChecked();
    },
  );

  it("starts Easy for a new player", async () => {
    const onChange = renderPicker("classic6");

    await userEvent.click(getSegment("easy"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("easy");
  });

  it("goes back to Easy Mini when it was played last", async () => {
    useSettings.getState().setDifficulty("easyMini");
    useSettings.getState().setDifficulty("hard6");
    const onChange = renderPicker("hard6");

    await userEvent.click(getSegment("easyMini"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("easyMini");
  });

  it("shows every variant's rows, as Easy and Easy Mini have the same counts", async () => {
    renderPicker("classic6");

    for (const variant of EASY_VARIANTS) {
      const item = await openVariant(variant);

      expect(item).toHaveAccessibleName(
        expect.stringContaining(
          en.help.guesses_other.replace(
            "{{count}}",
            String(DIFFICULTIES[variant].maxGuesses),
          ),
        ),
      );
      await userEvent.keyboard("{Escape}");
    }
  });

  it("names its rows when words are swapped for stars", () => {
    useSettings.getState().setMinimalText(true);
    renderPicker("easyMini");

    expect(getSegment("easyMini")).toHaveAccessibleName(
      expect.stringContaining(
        en.help.guesses_other.replace(
          "{{count}}",
          String(DIFFICULTIES.easyMini.maxGuesses),
        ),
      ),
    );
  });
});

describe("the Classic segment", () => {
  it.each(CLASSIC_VARIANTS)(
    "is the selected one on %s, and names it",
    async (variant) => {
      renderPicker(variant);

      expect(getSegment(variant)).toBeChecked();
      expect(getSegment("easy")).not.toBeChecked();
      expect(getSegment("hard6")).not.toBeChecked();
      expect(await openVariant(variant)).toBeChecked();
    },
  );

  it("starts Classic for a new player", async () => {
    const onChange = renderPicker("easy");

    await userEvent.click(getSegment("classic6"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("classic6");
  });

  it("goes back to the variant played last", async () => {
    useSettings.getState().setDifficulty("classic7");
    useSettings.getState().setDifficulty("easy");
    const onChange = renderPicker("easy");

    await userEvent.click(getSegment("classic7"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("classic7");
  });

  it("keeps the variant last shown while Easy or Hard is browsed, without changing the one played", async () => {
    render(<FollowingPicker start="easy" />);

    await userEvent.click(await openVariant("classic8"));
    await userEvent.click(getSegment("hard6"));
    expect(getSegment("classic8")).not.toBeChecked();

    await userEvent.click(getSegment("classic8"));

    expect(getSegment("classic8")).toBeChecked();
    expect(useSettings.getState().classicVariant).toBe("classic6");
  });
});

describe("the Hard segment", () => {
  it.each(HARD_VARIANTS)(
    "is the selected one on %s, and names it",
    async (variant) => {
      renderPicker(variant);

      expect(getSegment(variant)).toBeChecked();
      expect(getSegment("classic6")).not.toBeChecked();
      expect(await openVariant(variant)).toBeChecked();
    },
  );

  it("starts Hard, with six colours, for a new player", async () => {
    const onChange = renderPicker("easy");

    await userEvent.click(getSegment("hard6"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("hard6");
  });

  it("goes back to the variant played last", async () => {
    useSettings.getState().setDifficulty("hard8");
    useSettings.getState().setDifficulty("classic6");
    const onChange = renderPicker("classic6");

    await userEvent.click(getSegment("hard8"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("hard8");
  });

  it("goes straight to Hard 8 from a Classic level, in one change", async () => {
    const onChange = renderPicker("classic7");

    await userEvent.click(await openVariant("hard8"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("hard8");
  });

  it("hands focus to its own segment after a pick", async () => {
    render(<FollowingPicker start="easy" />);

    await userEvent.click(await openVariant("hard7"));

    await waitFor(() => expect(getSegment("hard7")).toHaveFocus());
  });
});

describe("the variant menu", () => {
  it("goes straight to a variant from another level, in one change", async () => {
    const onChange = renderPicker("hard8");

    await userEvent.click(await openVariant("classic8"));

    expect(onChange).toHaveBeenCalledExactlyOnceWith("classic8");
  });

  it("ticks no variant on Easy or Hard, so picking any of them is a change", async () => {
    useSettings.getState().setDifficulty("classic7");
    const onChange = renderPicker("hard8");

    await userEvent.click(getVariantButton());
    for (const item of screen.getAllByRole("menuitemradio")) {
      expect(item).not.toBeChecked();
    }

    await userEvent.click(
      screen.getByRole("menuitemradio", {
        name: isNamed("classic7"),
      }),
    );
    expect(onChange).toHaveBeenCalledExactlyOnceWith("classic7");
  });

  it("changes nothing when the variant being played is picked again", async () => {
    const onChange = renderPicker("classic7");

    await userEvent.click(await openVariant("classic7"));

    expect(onChange).not.toHaveBeenCalled();
  });

  it("stays on the current variant when the change is turned down", async () => {
    // The game page asks before abandoning a game; Cancel changes nothing.
    renderPicker("classic6");

    await userEvent.click(await openVariant("classic8"));

    expect(getSegment("classic6")).toBeChecked();
    expect(await openVariant("classic6")).toBeChecked();
  });

  it("hands focus to the segment after a pick, so arrows move between levels", async () => {
    render(<FollowingPicker start="easy" />);

    await userEvent.click(await openVariant("classic7"));

    await waitFor(() => expect(getSegment("classic7")).toHaveFocus());
  });

  it("gives focus back to the ▾ when the menu is closed without a pick", async () => {
    render(<FollowingPicker start="classic6" />);

    await userEvent.click(getVariantButton());
    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(getVariantButton()).toHaveFocus());
  });
});

it("reaches every level, as a segment or in a variant menu", async () => {
  renderPicker("easy");
  const reachable = screen
    .getAllByRole<HTMLInputElement>("radio")
    .map<string>((radio) => radio.value);

  for (const [family, variants] of [
    ["easy", EASY_VARIANTS],
    ["classic", CLASSIC_VARIANTS],
    ["hard", HARD_VARIANTS],
  ] as const) {
    await userEvent.click(getVariantButton(family));
    reachable.push(
      ...variants.filter((variant) =>
        screen.queryByRole("menuitemradio", { name: isNamed(variant) }),
      ),
    );
    await userEvent.keyboard("{Escape}");
  }

  expect(reachable).toEqual(expect.arrayContaining(DIFFICULTY_KEYS));
});

it("tells the variants apart by their colour counts in the menu", async () => {
  renderPicker("easy");

  for (const variant of [...CLASSIC_VARIANTS, ...HARD_VARIANTS]) {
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
  renderPicker("classic8");

  expect(getSegment("easy")).toBeInTheDocument();
  expect(getSegment("classic8")).toBeChecked();
  expect(getSegment("hard6")).toBeInTheDocument();
  expect(getVariantButton("easy")).toBeInTheDocument();
  expect(getVariantButton()).toBeInTheDocument();
  expect(getVariantButton("hard")).toBeInTheDocument();
});

it("tells the variants apart by their colour counts when words are swapped for stars", () => {
  useSettings.getState().setMinimalText(true);
  renderPicker("hard7");

  expect(getSegment("hard7")).toHaveAccessibleName(
    expect.stringContaining(en.difficulty.colors.replace("{{colors}}", "7")),
  );
});
