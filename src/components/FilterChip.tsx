import type { ReactNode } from "react";
import { LuX } from "react-icons/lu";

type FilterChipProps = {
  label: string;
  onRemove: () => void;
  removeAriaLabel?: string;
  icon?: ReactNode;
  tabularNums?: boolean;
};

export default function FilterChip({
  label,
  onRemove,
  removeAriaLabel,
  icon,
  tabularNums = false,
}: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={removeAriaLabel ?? `Remove ${label} filter`}
      className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle border border-border-default px-2.5 py-1 text-xs font-medium text-dark hover:bg-hover-subtle hover:border-border-hover cursor-pointer transition"
    >
      {icon}
      <span className={tabularNums ? "tabular-nums" : undefined}>{label}</span>
      <LuX size={12} aria-hidden="true" className="text-muted" />
    </button>
  );
}
