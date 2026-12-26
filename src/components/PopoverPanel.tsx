import type { ReactNode } from "react";

type PopoverPanelProps = {
  ariaLabel: string;
  align?: "left" | "right";
  className?: string;
  children: ReactNode;
};

export default function PopoverPanel({
  ariaLabel,
  align = "right",
  className = "",
  children,
}: PopoverPanelProps) {
  return (
    <div
      role="dialog"
      aria-label={ariaLabel}
      className={`absolute ${
        align === "left" ? "left-0" : "right-0"
      } top-full mt-2 z-30 w-full sm:w-80 card p-4 shadow-md ${className}`.trim()}
    >
      {children}
    </div>
  );
}
