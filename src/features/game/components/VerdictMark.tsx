import type { GuessVerdict } from "@/features/game/gameReview";
import { cn } from "@/utils/cn";
import { X } from "lucide-react";

export const VERDICT_LABEL_KEYS = {
  fit: "result.reviewFit",
  missed: "result.reviewMissed",
  wasted: "result.reviewWasted",
} as const satisfies Record<GuessVerdict, string>;

/*
 * Shape carries the verdict and colour only backs it up, so it reads for
 * colour-blind players and with Shape-only pegs (0004): a filled dot, a ring,
 * a cross.
 */
const VERDICT_CLASS: Record<GuessVerdict, string> = {
  fit: "size-2.5 rounded-full bg-current text-teal-500",
  missed: "size-2.5 rounded-full border-2 border-current text-amber-500",
  wasted: "text-rose-500",
};

type Props = {
  verdict: GuessVerdict;
  // The mark's name as a hover tooltip, where no words stand beside it.
  title?: string;
  className?: string;
};

/* A game review mark (0014); decorative, so its row or line says it in words. */
export function VerdictMark({ verdict, title, className }: Props) {
  /*
   * One 10px box for every mark, the cross drawn at that size too: a larger
   * cross would hang 1px low and push the marks off one centre line, and a
   * larger box would touch row 10's number.
   */
  return (
    <span
      aria-hidden
      title={title}
      className={cn("grid size-2.5 shrink-0 place-items-center", className)}
    >
      {verdict === "wasted" ? (
        <X className={cn("size-2.5", VERDICT_CLASS.wasted)} strokeWidth={4.5} />
      ) : (
        <span className={VERDICT_CLASS[verdict]} />
      )}
    </span>
  );
}
