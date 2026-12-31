import type { ComponentPropsWithRef } from "react";
import { LuArrowLeft } from "react-icons/lu";

export type BackButtonProps = Omit<
  ComponentPropsWithRef<"button">,
  "children"
> & {
  label: string;
};

export default function BackButton({
  label,
  type = "button",
  className = "",
  ...buttonProps
}: BackButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center gap-1.5 -ml-1.5 px-1.5 py-1.5 rounded-md text-sm font-medium text-muted hover:text-dark hover:bg-hover-subtle active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-[color,background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${className}`.trim()}
      {...buttonProps}
    >
      <LuArrowLeft size={15} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
