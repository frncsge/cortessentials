import type { ComponentPropsWithRef, ReactNode } from "react";
import { LuCircleAlert, LuX } from "react-icons/lu";

export type InlineAlertTone = "danger" | "warning";

export type InlineAlertProps = ComponentPropsWithRef<"div"> & {
  tone?: InlineAlertTone;
  floating?: boolean;
  compact?: boolean;
  showIcon?: boolean;
  dismissLabel?: string;
  onDismiss?: () => void;
  action?: ReactNode;
};

const TONE_CLASSES: Record<InlineAlertTone, string> = {
  danger: "bg-danger-subtle border-danger-border text-danger",
  warning: "bg-warning-subtle border-warning-border text-warning",
};

export default function InlineAlert({
  tone = "danger",
  floating = false,
  compact = false,
  showIcon = false,
  dismissLabel = "Dismiss alert",
  onDismiss,
  action,
  role = "alert",
  className = "",
  children,
  ...divProps
}: InlineAlertProps) {
  const radiusClass = floating ? "rounded-2xl shadow-map-float" : "rounded-xl";
  const paddingClass = compact ? "px-4 py-2" : "p-4";
  const alignClass = compact ? "items-center" : "items-start";

  return (
    <div
      role={role}
      className={`${radiusClass} ${paddingClass} border ${TONE_CLASSES[tone]} flex ${alignClass} justify-between gap-2 text-xs leading-relaxed ${className}`.trim()}
      {...divProps}
    >
      <div className={`flex ${alignClass} gap-2 min-w-0 flex-1`}>
        {showIcon && (
          <LuCircleAlert
            size={16}
            className="shrink-0 mt-0.5"
            aria-hidden="true"
          />
        )}
        <div className="min-w-0 flex-1">{children}</div>
      </div>

      {action}

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="h-6 w-6 -mr-1 inline-flex items-center justify-center rounded-md hover:opacity-80 shrink-0 cursor-pointer"
        >
          <LuX size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
