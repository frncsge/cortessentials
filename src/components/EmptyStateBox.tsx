import type { ComponentPropsWithRef, ReactNode } from "react";

export type EmptyStateBoxProps = ComponentPropsWithRef<"div"> & {
  icon?: ReactNode;
  title?: string;
  description: string;
  compact?: boolean;
};

export default function EmptyStateBox({
  icon,
  title,
  description,
  compact = false,
  className = "",
  ...divProps
}: EmptyStateBoxProps) {
  return (
    <div
      className={`rounded-lg border border-dashed border-border-strong bg-surface-subtle text-center flex flex-col items-center justify-center ${
        compact ? "px-4 py-5 gap-1" : "px-5 py-7 gap-1.5"
      } ${className}`.trim()}
      {...divProps}
    >
      {icon && (
        <span className="text-muted mb-0.5" aria-hidden="true">
          {icon}
        </span>
      )}
      {title && <p className="text-sm font-medium text-dark">{title}</p>}
      <p className="text-sm text-muted max-w-xs">{description}</p>
    </div>
  );
}
