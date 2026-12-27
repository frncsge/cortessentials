import { useEffect, useRef, type RefObject } from "react";

type UseDismissOptions = {
  isOpen: boolean;
  containerRef: RefObject<HTMLElement | null>;
  additionalRefs?: RefObject<HTMLElement | null>[];
  onDismiss: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
  captureEscape?: boolean;
};

export function useDismiss({
  isOpen,
  containerRef,
  additionalRefs,
  onDismiss,
  returnFocusRef,
  captureEscape = false,
}: UseDismissOptions) {
  const additionalRefsRef = useRef(additionalRefs);

  useEffect(() => {
    additionalRefsRef.current = additionalRefs;
  }, [additionalRefs]);

  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const isInsideContainer =
        containerRef.current?.contains(target) ?? false;
      const isInsideAdditional =
        additionalRefsRef.current?.some((ref) =>
          ref.current?.contains(target),
        ) ?? false;

      if (!isInsideContainer && !isInsideAdditional) {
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
