import { COLORS, DIFFICULTY_KEYS, paletteFor } from "@/features/game/logic";
import { describe, expect, it } from "vitest";
import { getPegFill, pickInsertAnimation } from "./Peg";

const SLOTS = [0, 1, 2, 3];

describe("pickInsertAnimation", () => {
  it("varies when the same colour fills a row", () => {
    const variants = SLOTS.map((slot) => pickInsertAnimation(1, slot, "red"));

    expect(new Set(variants).size).toBeGreaterThan(1);
  });

  // Regression: a linear seed gave one variant for colours in palette order.
  it("varies when colours are placed in palette order", () => {
    const variants = SLOTS.map((slot) =>
      pickInsertAnimation(1, slot, COLORS[slot]),
    );

    expect(new Set(variants).size).toBeGreaterThan(1);
  });

  it("is stable for the same slot and colour, so re-renders stay pure", () => {
    expect(pickInsertAnimation(2, 1, "green")).toBe(
      pickInsertAnimation(2, 1, "green"),
    );
  });
});

describe("grey pegs", () => {
  const lightnessOf = (fill: ReturnType<typeof getPegFill>) =>
    Number(/oklch\(([\d.]+) /.exec(String(fill.style?.backgroundColor))?.[1]);

  // Brightness is all that tells these pegs apart, so no two may come close.
  it.each(DIFFICULTY_KEYS)(
    "get clearly lighter along the palette on %s (0004)",
    (difficulty) => {
      const greys = paletteFor(difficulty).map((color) =>
        lightnessOf(getPegFill(color, "grey", difficulty)),
      );
      const steps = greys.slice(1).map((grey, index) => grey - greys[index]);

      expect(Math.min(...steps)).toBeGreaterThan(0.08);
    },
  );
});
