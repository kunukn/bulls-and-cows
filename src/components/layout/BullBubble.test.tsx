import { dailyGameInput } from "@/features/daily/daily";
import { TIP_KEYS, type BullLine } from "@/features/game/bullLines";
import { paletteFor } from "@/features/game/logic";
import type { gameMachine } from "@/features/game/machine";
import {
  GameActorProvider,
  useGameActorRef,
} from "@/features/game/machine-context";
import { useSettings } from "@/features/game/store/settings";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { i18n, loadLanguage } from "@/i18n";
import { MemoryRouter } from "react-router";
import type { ActorRefFrom } from "xstate";
import { BullBubble, BullLineText } from "./BullBubble";

type GameActor = ActorRefFrom<typeof gameMachine>;

function renderShieldBull() {
  let actor: GameActor | undefined;
  function GrabActor() {
    actor = useGameActorRef();

    return null;
  }
  render(
    <MemoryRouter>
      <GameActorProvider options={{ input: { difficulty: "classic6" } }}>
        <GrabActor />
        <BullBubble variant="shield" hasNewHint={false} />
      </GameActorProvider>
    </MemoryRouter>,
  );
  if (!actor) throw new Error("No game actor");

  fireEvent.click(screen.getByRole("button", { name: "Hint" }));
  expect(screen.getByRole("dialog", { name: "Tyr says" })).toBeVisible();

  return actor;
}

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState(), true);
});

describe("shield bull bubble", () => {
  it("closes on a new game: its line was about the old one", () => {
    const actor = renderShieldBull();

    act(() => actor.send({ type: "NEW_GAME" }));

    expect(screen.queryByRole("dialog", { name: "Tyr says" })).toBeNull();
  });

  it("stays open while the same game goes on", () => {
    const actor = renderShieldBull();
    const [color] = paletteFor("classic6");

    act(() => actor.send({ type: "ADD_PEG", color }));

    expect(screen.getByRole("dialog", { name: "Tyr says" })).toBeVisible();
  });
});

describe("shield bull bubble on the daily code", () => {
  it("offers to talk about the day instead of a hint", () => {
    render(
      <MemoryRouter>
        <GameActorProvider options={{ input: dailyGameInput(1) }}>
          <BullBubble variant="shield" hasNewHint={false} />
        </GameActorProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByRole("button", { name: "Hint" })).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Ask Tyr about today's code" }),
    );

    // Before the first guess a practice game gives tips; the daily code never.
    const tips = TIP_KEYS.map((key) => i18n.t(key));
    const bubble = screen.getByRole("dialog", { name: "Tyr says" });
    expect(tips).not.toContain(bubble.textContent);
  });
});

describe("level facts in the bubble", () => {
  afterEach(async () => {
    await i18n.changeLanguage("en");
  });

  const textOf = (fact: Extract<BullLine, { kind: "level" }>["fact"]) =>
    render(<BullLineText line={{ kind: "level", fact }} />).container
      .textContent;

  it("writes numbers the English way in English", () => {
    expect(textOf({ kind: "codeCount", codes: 32768 })).toContain("32,768");
    expect(textOf({ kind: "repeatShare", share: 0.722 })).toContain("72%");
  });

  it("writes numbers the Danish way in Danish", async () => {
    await loadLanguage("da");
    await i18n.changeLanguage("da");

    expect(textOf({ kind: "codeCount", codes: 32768 })).toContain("32.768");
    expect(
      textOf({ kind: "carefulAverage", guesses: 4.6, maxGuesses: 8 }),
    ).toContain("4,6");
  });

  it("says your best win in the win line's own words", () => {
    expect(textOf({ kind: "yourBest", guesses: 4, elapsedMs: 42_000 })).toBe(
      "Your best on this level: Cracked in 4 guesses · 0:42",
    );
  });
});

describe("colours in a hint", () => {
  const renderHint = () =>
    render(
      <GameActorProvider options={{ input: { difficulty: "classic7" } }}>
        <BullLineText
          line={{
            kind: "hint",
            hint: { kind: "slotIsOneOf", slot: 4, colors: ["red", "pink"] },
          }}
        />
      </GameActorProvider>,
    ).container;

  it.each(["color", "colorShape", "colorNumbers", "colorPets"] as const)(
    "are named when the pegs have colour (%s)",
    (pegStyle) => {
      useSettings.setState({ pegStyle });

      expect(renderHint()).toHaveTextContent("Slot 4 is red or pink.");
    },
  );

  // The digit is the drawn peg; the name after it is for screen readers.
  it("are drawn as pegs when the pegs have none, in the list's own place", () => {
    useSettings.setState({ pegStyle: "numbers" });

    expect(renderHint()).toHaveTextContent("Slot 4 is 1red or 7pink.");
  });
});
