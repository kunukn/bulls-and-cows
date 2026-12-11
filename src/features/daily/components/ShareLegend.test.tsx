import { render, screen } from "@testing-library/react";
import { ShareLegend } from "./ShareLegend";

/* The symbols the legend explains, in the order it lists them. */
function listedSymbols(): string[] {
  return screen.getAllByRole("term").map((term) => term.textContent ?? "");
}

test("without marks, every symbol a post can show is explained", () => {
  render(<ShareLegend />);

  expect(listedSymbols()).toEqual([
    "⚫",
    "⚪",
    "◽",
    "208",
    "🍀",
    "🌈",
    "☔",
    "⛈️",
    "🎯",
    "🪙",
    "🎲",
    "🔥",
    "4/7",
  ]);
  expect(screen.getByText("A very lucky break")).toBeInTheDocument();
});

test("with marks, only those, beside the circles and counts", () => {
  render(<ShareLegend marks={["unlucky", "lucky"]} />);

  expect(listedSymbols()).toEqual(["⚫", "⚪", "◽", "208", "🍀", "☔", "4/7"]);
  expect(screen.queryByText("Very bad luck")).not.toBeInTheDocument();
});
