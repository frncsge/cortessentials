import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LuX } from "react-icons/lu";

type ModalSize = "sm" | "md" | "lg";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  size?: ModalSize;
  children: ReactNode;
};

type ModalSectionProps = {
  children: ReactNode;
  className?: string;
};

const sizeClasses: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
};

export function ModalBody({ children, className = "" }: ModalSectionProps) {
  return (
    <div
      className={`px-6 py-5 overflow-y-auto min-h-0 flex-1 ${className}`.trim()}
    >
      {children}
    </div>
  );
}

type ModalFooterProps = ModalSectionProps & {
  align?: "between" | "end";
};

export function ModalFooter({
  children,
  align = "between",
  className = "",
}: ModalFooterProps) {
  return (
    <div
      className={`px-6 py-4 border-t border-border-subtle bg-canvas shrink-0 flex items-center gap-4 ${
        align === "end" ? "justify-end" : "justify-between"
      } ${className}`.trim()}
    >
      {children}
    </div>
  );
}

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = "md",
  children,
}: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 bg-dark/40 backdrop-blur-xs z-60 flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`card w-full ${sizeClasses[size]} max-h-full flex flex-col shadow-lg`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-subtle flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <h2 id={titleId} className="ui-subheading">
              {title}
            </h2>
            {subtitle}
          </div>

          <button
            type="button"
            aria-label="Close modal"
            className="p-1.5 -mr-1.5 -mt-0.5 rounded-lg text-muted hover:text-dark hover:bg-hover-subtle active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition shrink-0"
            onClick={onClose}
          >
            <LuX size={18} />
          </button>
        </div>

        <div className="flex flex-col min-h-0 flex-1">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
