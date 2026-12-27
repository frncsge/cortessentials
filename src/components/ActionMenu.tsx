import { useCallback, useRef, useState, type ReactNode } from "react";
import { LuEllipsisVertical } from "react-icons/lu";
import { useDismiss } from "../hooks/useDismiss";
import PopoverPanel from "./PopoverPanel";

export type ActionMenuItem = {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
  separatorBefore?: boolean;
};

type ActionMenuProps = {
  ariaLabel: string;
  items: ActionMenuItem[];
  align?: "left" | "right";
  width?: number;
  disabled?: boolean;
};

export default function ActionMenu({
  ariaLabel,
  items,
  align = "right",
  width = 212,
  disabled = false,
}: ActionMenuProps) {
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

  if (items.length === 0) return null;

  return (
    <div ref={containerRef} className="shrink-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`inline-flex items-center justify-center w-8 h-8 -mr-1.5 -mt-0.5 rounded-lg text-muted hover:text-dark hover:bg-hover-subtle active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-[background-color,color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
          isOpen ? "bg-hover-subtle text-dark" : ""
        }`}
      >
        <LuEllipsisVertical size={17} aria-hidden="true" />
      </button>

      <PopoverPanel
        isOpen={isOpen}
        anchorRef={triggerRef}
        panelRef={panelRef}
        ariaLabel={ariaLabel}
        role="menu"
        align={align}
        width={width}
        className="p-1.5!"
      >
        <div className="flex flex-col">
          {items.map((item) => (
            <div key={item.label}>
              {item.separatorBefore && (
                <div
                  role="separator"
                  className="my-1 border-t border-border-subtle"
                />
              )}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setIsOpen(false);
                  item.onClick();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-[background-color,color] duration-150 ease-out motion-reduce:transition-none ${
                  item.tone === "danger"
                    ? "text-danger hover:bg-danger-subtle"
                    : "text-dark hover:bg-hover-subtle"
                }`}
              >
                {item.icon && (
                  <span
                    aria-hidden="true"
                    className={`shrink-0 ${
                      item.tone === "danger" ? "text-danger" : "text-muted"
                    }`}
                  >
                    {item.icon}
                  </span>
                )}
                <span className="truncate">{item.label}</span>
              </button>
            </div>
          ))}
        </div>
      </PopoverPanel>
    </div>
  );
}
