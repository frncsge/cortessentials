import type { ReactNode } from "react";

type DetailRowProps = {
  label: string;
  children: ReactNode;
  align?: "baseline" | "center";
  className?: string;
  valueClassName?: string;
};

export default function DetailRow({
  label,
  children,
  align = "baseline",
  className = "",
  valueClassName = "",
}: DetailRowProps) {
  return (
    <div
      className={`grid grid-cols-[6.5rem_1fr] gap-3 ${
        align === "center" ? "items-center" : "items-baseline"
      } ${className}`.trim()}
    >
      <dt className="text-muted">{label}</dt>
      <dd className={`min-w-0 ${valueClassName}`.trim()}>{children}</dd>
    </div>
  );
}
