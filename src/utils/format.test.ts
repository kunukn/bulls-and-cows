import { formatDuration } from "@/utils/format";
import { describe, expect, it } from "vitest";

const MINUTE = 60_000;

describe("formatDuration", () => {
  it("shows minutes and zero-padded seconds", () => {
    expect(formatDuration(83_400)).toBe("1:23");
  });

  it("shows times up to 999:59 as they are", () => {
    expect(formatDuration(433 * MINUTE + 38_000)).toBe("433:38");
    expect(formatDuration(999 * MINUTE + 59_999)).toBe("999:59");
  });

  it("caps longer times at 999:59 so they keep their width", () => {
    expect(formatDuration(1000 * MINUTE)).toBe("999:59");
    expect(formatDuration(7 * 24 * 60 * MINUTE)).toBe("999:59");
  });
});
