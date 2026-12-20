import {
  consistentCodes,
  countCodesLeft,
  DIFFICULTIES,
  dodgeSecret,
  generateSecret,
  paletteFor,
  scoreGuess,
  type Color,
} from "./logic";

const codeOf = (letters: string): Color[] => {
  const map: Record<string, Color> = {
    R: "red",
    B: "blue",
    G: "green",
    Y: "yellow",
    P: "purple",
    O: "orange",
    C: "cyan",
  };

  return [...letters].map((letter) => map[letter]);
};

describe("scoreGuess", () => {
  it.each([
    ["RGBY", "RGBY", 4, 0],
    ["RGBY", "YBGR", 0, 4],
    ["RGBY", "POPO", 0, 0],
    ["RRGB", "RRRR", 2, 0],
    ["RRGB", "GRRY", 1, 2],
    ["RGBY", "RRRR", 1, 0],
    ["RRBB", "BBRR", 0, 4],
    ["RGGB", "GGRR", 1, 2],
  ])(
    "secret %s, guess %s → %i black %i white",
    (secret, guess, black, white) => {
      expect(scoreGuess(codeOf(secret), codeOf(guess))).toEqual({
        black,
        white,
      });
    },
  );
});

describe("paletteFor", () => {
  it("orders colours like a rainbow", () => {
    expect(paletteFor("classic6")).toEqual([
      "red",
      "orange",
      "yellow",
      "green",
      "cyan",
      "purple",
    ]);
    expect(paletteFor("hard8")).toEqual([
      "red",
      "orange",
      "yellow",
      "green",
      "cyan",
      "blue",
      "purple",
      "pink",
    ]);
  });

  it("gives Easy 4 the four colours that are easiest to tell apart", () => {
    expect(paletteFor("easy4")).toEqual(["red", "yellow", "cyan", "purple"]);
  });

  it("leaves blue out of six-colour palettes", () => {
    expect(paletteFor("easy")).toEqual(paletteFor("classic6"));
    expect(paletteFor("classic6")).not.toContain("blue");
  });

  it("gives Classic 4 the same four colours, in the same order, as Easy 4", () => {
    expect(paletteFor("classic4")).toEqual(paletteFor("easy4"));
  });

  it("gives Classic 8 the same eight colours, in the same order, as Hard", () => {
    expect(paletteFor("classic8")).toEqual(paletteFor("hard8"));
  });
});

describe("generateSecret", () => {
  it("uses the configured length and palette", () => {
    const secret = generateSecret("hard8");
    const palette = paletteFor("hard8");

    expect(secret).toHaveLength(DIFFICULTIES.hard8.pegs);
    expect(palette).toEqual(expect.arrayContaining(secret));
  });

  it("never repeats colours on easy", () => {
    for (let run = 0; run < 50; run++) {
      const secret = generateSecret("easy");

      expect(new Set(secret).size).toBe(secret.length);
    }
  });

  it("uses each of the four colours once on Easy 4", () => {
    for (let run = 0; run < 50; run++) {
      expect(generateSecret("easy4").toSorted()).toEqual(
        codeOf("RYCP").toSorted(),
      );
    }
  });

  it("is deterministic with an injected RNG", () => {
    expect(generateSecret("classic4", () => 0)).toEqual(codeOf("RRRR"));
    expect(generateSecret("classic6", () => 0)).toEqual(codeOf("RRRR"));
    expect(generateSecret("easy", () => 0)).toEqual(codeOf("ROYG"));
  });
});

describe("dodgeSecret", () => {
  const row = (pegs: string, secret: string) => ({
    pegs: codeOf(pegs),
    ...scoreGuess(codeOf(secret), codeOf(pegs)),
  });
  // Rules out yellow, orange, cyan and purple: only red/green codes are left.
  const redGreenOnly = ["YYYY", "OOOO", "CCCC", "PPPP"].map((pegs) =>
    row(pegs, "RRRR"),
  );

  it("answers with the pins that keep the most codes possible", () => {
    const dodged = dodgeSecret("classic6", [], codeOf("ROCP"), codeOf("RORR"));

    // Of the 1,296 codes, 312 score 0 black / 2 white: the largest group.
    expect(scoreGuess(dodged, codeOf("ROCP"))).toEqual({ black: 0, white: 2 });
  });

  it("keeps the current code when it is in the largest group", () => {
    const dodged = dodgeSecret("classic6", [], codeOf("ROCP"), codeOf("ORYY"));

    expect(dodged).toEqual(codeOf("ORYY"));
  });

  it("never contradicts the pins already shown", () => {
    const rows = [];
    let secret = codeOf("RRRR");
    for (const pegs of ["RROO", "YYGG", "CPRO", "GYOR", "OGYC"]) {
      secret = dodgeSecret("classic6", rows, codeOf(pegs), secret);
      rows.push({ pegs: codeOf(pegs), ...scoreGuess(secret, codeOf(pegs)) });
    }

    expect(consistentCodes("classic6", rows)).toContainEqual(secret);
  });

  it("does not give a win while another code is still possible", () => {
    // 16 red/green codes left; guessing red×4 gets 2 black (6 codes).
    const dodged = dodgeSecret(
      "classic6",
      redGreenOnly,
      codeOf("RRRR"),
      codeOf("RRRR"),
    );

    expect(scoreGuess(dodged, codeOf("RRRR"))).toEqual({ black: 2, white: 0 });
  });

  it("switches away from the guessed code when a group of the same size exists", () => {
    // Only GRRR and RGRR are left; each group holds one code.
    const rows = [...redGreenOnly, row("RRRR", "GRRR"), row("GGRR", "GRRR")];
    expect(consistentCodes("classic6", rows)).toHaveLength(2);

    const dodged = dodgeSecret(
      "classic6",
      rows,
      codeOf("GRRR"),
      codeOf("GRRR"),
    );

    expect(dodged).toEqual(codeOf("RGRR"));
  });

  it("avoids an answer with no pins when a group of the same size exists", () => {
    // Only RRRR and GGGG are left; RRRO scores them 3 black and no pins.
    const rows = [...redGreenOnly, row("GGRR", "GGGG")];

    const dodged = dodgeSecret(
      "classic6",
      rows,
      codeOf("RRRO"),
      codeOf("GGGG"),
    );

    expect(dodged).toEqual(codeOf("RRRR"));
  });

  it("gives the win once the guess is the only code left", () => {
    const rows = [...redGreenOnly, row("GGGG", "RRRR")];

    const dodged = dodgeSecret(
      "classic6",
      rows,
      codeOf("RRRR"),
      codeOf("RRRR"),
    );

    expect(dodged).toEqual(codeOf("RRRR"));
  });
});

describe("countCodesLeft", () => {
  const { pegs } = DIFFICULTIES.classic6;
  const palette = paletteFor("classic6");

  function scoredAgainst(secret: readonly Color[], guesses: Color[][]) {
    return guesses.map((guess) => ({
      pegs: guess,
      ...scoreGuess(secret, guess),
    }));
  }

  test("after a miss: every code without the colours guessed", () => {
    const [first, second, ...others] = palette;
    const secret = Array.from({ length: pegs }, () => others[0]);
    const rows = scoredAgainst(secret, [
      Array.from({ length: pegs }, () => first),
      Array.from({ length: pegs }, () => second),
    ]);

    // Each slot can still hold any colour not ruled out.
    expect(countCodesLeft("classic6", rows)).toEqual([
      (palette.length - 1) ** pegs,
      (palette.length - 2) ** pegs,
    ]);
  });

  test("only shrinks, down to the secret alone on a win", () => {
    const secret = palette.slice(0, pegs);
    const rows = scoredAgainst(secret, [
      palette.slice(1, pegs + 1),
      [...secret].reverse(),
      secret,
    ]);
    const counts = countCodesLeft("classic6", rows);

    expect(counts).toEqual(counts.toSorted((a, b) => b - a));
    expect(counts.at(-1)).toBe(1);
  });
});
