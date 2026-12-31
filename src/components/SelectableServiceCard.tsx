import type { ComponentPropsWithRef } from "react";
import { LuCheck, LuClock } from "react-icons/lu";
import type { SelectableServiceItem } from "../types/serviceType";
import { formatDuration } from "../utils/time";

export type SelectableServiceCardProps = Omit<
  ComponentPropsWithRef<"button">,
  "children" | "onToggle"
> & {
  service: SelectableServiceItem;
  isSelected: boolean;
  onToggle: (id: string) => void;
};

export default function SelectableServiceCard({
  service,
  isSelected,
  onToggle,
  type = "button",
  className = "",
  onClick,
  ...buttonProps
}: SelectableServiceCardProps) {
  const description = service.description?.trim();

  return (
    <button
      type={type}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) {
          onToggle(service.id);
        }
      }}
      aria-pressed={isSelected}
      className={`card w-full border p-4 sm:p-5 text-left flex items-start justify-between gap-4 cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 transition-[background-color,border-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
        isSelected
          ? "bg-surface-subtle border-dark"
          : "border-border-strong hover:bg-hover-subtle hover:border-border-hover"
      } ${className}`.trim()}
      {...buttonProps}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <span
          aria-hidden="true"
          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-[background-color,border-color,color] duration-150 ease-out motion-reduce:transition-none ${
            isSelected
              ? "bg-dark text-light border-dark"
              : "border-border-strong bg-light"
          }`}
        >
          {isSelected && <LuCheck size={13} strokeWidth={2.5} />}
        </span>

        <div className="min-w-0 space-y-1">
          <p className="text-base font-semibold tracking-tight text-dark leading-snug">
            {service.name}
          </p>
          {description && (
            <p className="text-xs text-muted leading-relaxed line-clamp-2">
              {description}
            </p>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary tabular-nums">
            <LuClock size={13} aria-hidden="true" />
            <span>{formatDuration(service.duration_minutes)}</span>
          </span>
        </div>
      </div>

      <span className="text-base sm:text-lg font-semibold tracking-tight text-dark tabular-nums shrink-0 leading-snug">
        ₱{service.price}
      </span>
    </button>
  );
}
