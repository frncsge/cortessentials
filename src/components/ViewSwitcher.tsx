import { useCallback, useRef, useState, type ReactNode } from "react";
import { LuCheck, LuChevronDown } from "react-icons/lu";
import { useDismiss } from "../hooks/useDismiss";
import PopoverPanel from "./PopoverPanel";

export type ViewSwitcherOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
};

type ViewSwitcherProps<T extends string> = {
  options: readonly ViewSwitcherOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  width?: number;
};

export default function ViewSwitcher<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  width = 216,
}: ViewSwitcherProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const handleDismiss = useCallback(() => {
    setIsOpen(false);
  }, []);

  useDismiss({
    isOpen,
    containerRef,
    additionalRefs: [panelRef],
    onDismiss: handleDismiss,
    returnFocusRef: triggerRef,
  });

  const activeOption =
    options.find((option) => option.value === value) ?? options[0];

  if (!activeOption) return null;

  return (
    <div ref={containerRef} className="inline-flex">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={`${ariaLabel}: ${activeOption.label}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 -ml-1 text-xl md:text-2xl font-medium tracking-tight hover:text-dark hover:bg-hover-subtle active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition-[background-color,color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
          isOpen ? "bg-hover-subtle text-dark" : "text-muted"
        }`}
      >
        <span>{activeOption.label}</span>
        <LuChevronDown
          size={18}
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-150 ease-out motion-reduce:transition-none ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      <PopoverPanel
        isOpen={isOpen}
        anchorRef={triggerRef}
        panelRef={panelRef}
        ariaLabel={ariaLabel}
        role="menu"
        align="left"
        width={width}
        className="p-1.5!"
      >
        <div className="flex flex-col">
          {options.map((option) => {
            const isActive = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  setIsOpen(false);
                  if (!isActive) {
                    onChange(option.value);
                  }
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left text-sm cursor-pointer transition-[background-color,color] duration-150 ease-out motion-reduce:transition-none ${
                  isActive
                    ? "bg-surface-subtle text-dark font-medium"
                    : "text-dark font-medium hover:bg-hover-subtle"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {option.icon && (
                    <span
                      aria-hidden="true"
                      className={`shrink-0 ${
                        isActive ? "text-dark" : "text-muted"
                      }`}
                    >
                      {option.icon}
                    </span>
                  )}
                  <span className="truncate">{option.label}</span>
                </span>
                {isActive && (
                  <LuCheck
                    size={15}
                    aria-hidden="true"
                    className="shrink-0 text-dark"
                  />
                )}
              </button>
            );
          })}
        </div>
      </PopoverPanel>
    </div>
  );
}
