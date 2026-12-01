import type { LucideIcon } from "lucide-react";

type Props = {
  label: string;
  icon: LucideIcon;
  isMinimalText: boolean;
};

/* Column header: the word, or an icon with the word kept for screen readers. */
export function HeaderLabel({ label, icon: Icon, isMinimalText }: Props) {
  if (!isMinimalText) return label;

  return (
    <span title={label} className="inline-flex">
      <Icon aria-hidden className="size-4" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
