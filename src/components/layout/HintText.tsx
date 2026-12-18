import { Peg } from "@/features/game/components/Peg";
import { COLORS, type Color } from "@/features/game/logic";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";

/*
 * One private-use character per colour. It goes through t() and Intl lists
 * like a colour's name, so each language puts it where the name would go.
 */
const FIRST_PLACEHOLDER = 0xe000;

const PLACEHOLDER_COLORS = new Map(
  COLORS.map((color) => [placeholderFor(color), color]),
);

export function placeholderFor(color: Color): string {
  return String.fromCodePoint(FIRST_PLACEHOLDER + COLORS.indexOf(color));
}

/* A hint with a small peg in place of each colour placeholder (0011). */
export function HintText({ text }: { text: string }) {
  const { t } = useTranslation();

  // The capture group keeps the placeholders in the result.
  return text.split(/([\uE000-\uF8FF])/).map((part, index) => {
    const color = PLACEHOLDER_COLORS.get(part);

    return (
      <Fragment key={index}>
        {color ? (
          <>
            <Peg
              color={color}
              // Taller than the line of text, so it must not push lines apart.
              className="-my-1 inline-grid size-6 align-middle sm:size-6 desk:size-6 big:size-6"
            />
            <span className="sr-only">{t(`colors.${color}`)}</span>
          </>
        ) : (
          part
        )}
      </Fragment>
    );
  });
}
