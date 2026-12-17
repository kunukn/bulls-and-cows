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
    "×",
    "4/8",
  ]);
  expect(screen.getByText("A very lucky break")).toBeInTheDocument();
  expect(screen.getByText("Days won in a row, on Threads")).toBeInTheDocument();
});

test("a player's own post, streak and all, has no ×: it's the emoji text", () => {
  render(<ShareLegend marks={["streak"]} />);

  expect(listedSymbols()).toEqual(["⚫", "⚪", "◽", "208", "🔥", "4/8"]);
});

test("the score's example has the post's own rows", () => {
  render(<ShareLegend maxGuesses={6} />);

  expect(listedSymbols()).toContain("4/6");
  expect(listedSymbols()).not.toContain("4/8");
});

test("with marks, only those, beside the circles and counts", () => {
  render(<ShareLegend marks={["unlucky", "lucky"]} />);

  expect(listedSymbols()).toEqual(["⚫", "⚪", "◽", "208", "🍀", "☔", "4/8"]);
  expect(screen.queryByText("Very bad luck")).not.toBeInTheDocument();
});
