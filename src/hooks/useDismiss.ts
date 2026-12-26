import { useEffect, type RefObject } from "react";

type UseDismissOptions = {
  isOpen: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onDismiss: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
  captureEscape?: boolean;
};

export function useDismiss({
  isOpen,
  containerRef,
  onDismiss,
  returnFocusRef,
  captureEscape = false,
}: UseDismissOptions) {
  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onDismiss();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (captureEscape) {
          event.stopPropagation();
        }
        onDismiss();
        returnFocusRef?.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown, captureEscape);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown, captureEscape);
    };
  }, [isOpen, containerRef, onDismiss, returnFocusRef, captureEscape]);
}
