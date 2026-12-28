import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, easeOut, motion, useReducedMotion } from "motion/react";

type PopoverPlacement = "bottom" | "top";

type PopoverPosition = {
  placement: PopoverPlacement;
  left: number;
  width: number;
  top?: number;
  bottom?: number;
};

type PopoverPanelProps = {
  isOpen: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  panelRef?: RefObject<HTMLDivElement | null>;
  ariaLabel: string;
  role?: "dialog" | "menu";
  align?: "left" | "right";
  width?: number;
  className?: string;
  children: ReactNode;
};

const VIEWPORT_MARGIN = 16;
const ANCHOR_OFFSET = 8;
const DESKTOP_BREAKPOINT = 640;
const DESKTOP_WIDTH = 320;

function computePosition(
  anchorEl: HTMLElement,
  panelEl: HTMLElement | null,
  align: "left" | "right",
  explicitWidth?: number,
): PopoverPosition {
  const anchorRect = anchorEl.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const maxAvailableWidth = Math.max(0, vw - VIEWPORT_MARGIN * 2);
  const width =
    explicitWidth !== undefined
      ? Math.min(explicitWidth, maxAvailableWidth)
      : vw < DESKTOP_BREAKPOINT
        ? Math.min(anchorRect.width, maxAvailableWidth)
        : Math.min(DESKTOP_WIDTH, maxAvailableWidth);

  const rawLeft =
    align === "left" ? anchorRect.left : anchorRect.right - width;
  const maxLeft = Math.max(VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN);
  const left = Math.min(Math.max(VIEWPORT_MARGIN, rawLeft), maxLeft);

  const panelHeight = panelEl?.offsetHeight ?? 0;
  const spaceBelow = vh - anchorRect.bottom - ANCHOR_OFFSET - VIEWPORT_MARGIN;
  const spaceAbove = anchorRect.top - ANCHOR_OFFSET - VIEWPORT_MARGIN;
  const shouldFlipAbove =
    panelHeight > 0 && spaceBelow < panelHeight && spaceAbove > spaceBelow;

  if (shouldFlipAbove) {
    return {
      placement: "top",
      left,
      width,
      bottom: vh - anchorRect.top + ANCHOR_OFFSET,
    };
  }

  return {
    placement: "bottom",
    left,
    width,
    top: anchorRect.bottom + ANCHOR_OFFSET,
  };
}

type PopoverFooterProps = {
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
  doneLabel?: string;
  onDone: () => void;
};

export function PopoverFooter({
  actionLabel,
  onAction,
  actionDisabled = false,
  doneLabel = "Done",
  onDone,
}: PopoverFooterProps) {
  return (
    <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
      <button
        type="button"
        onClick={onAction}
        disabled={actionDisabled}
        className="text-xs font-medium text-muted hover:text-dark disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
      >
        {actionLabel}
      </button>
      <button
        type="button"
        onClick={onDone}
        className="text-xs font-medium text-dark hover:underline cursor-pointer"
      >
        {doneLabel}
      </button>
    </div>
  );
}

export default function PopoverPanel({
  isOpen,
  anchorRef,
  panelRef,
  ariaLabel,
  role = "dialog",
  align = "right",
  width,
  className = "",
  children,
}: PopoverPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const internalPanelRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<PopoverPosition | null>(null);

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      internalPanelRef.current = node;
      if (panelRef) {
        panelRef.current = node;
      }
    },
    [panelRef],
  );

  const updatePosition = useCallback(() => {
    const anchorEl = anchorRef.current;
    if (!anchorEl) return;

    const next = computePosition(
      anchorEl,
      internalPanelRef.current,
      align,
      width,
    );
    setPosition((prev) => {
      if (
        prev &&
        prev.placement === next.placement &&
        prev.left === next.left &&
        prev.width === next.width &&
        prev.top === next.top &&
        prev.bottom === next.bottom
      ) {
        return prev;
      }
      return next;
    });
  }, [anchorRef, align, width]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => updatePosition())
        : null;

    if (resizeObserver) {
      if (anchorRef.current) resizeObserver.observe(anchorRef.current);
      if (internalPanelRef.current) {
        resizeObserver.observe(internalPanelRef.current);
      }
    }

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      resizeObserver?.disconnect();
    };
  }, [isOpen, anchorRef, updatePosition]);

  if (typeof document === "undefined") return null;

  const placement = position?.placement ?? "bottom";
  const yOffset = placement === "top" ? 4 : -4;
  const transformOrigin = `${placement === "top" ? "bottom" : "top"} ${
    align === "left" ? "left" : "right"
  }`;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={setRefs}
          role={role}
          aria-label={ariaLabel}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.97, y: yOffset }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 1, scale: 1, y: 0 }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.1 } }
              : {
                  opacity: 0,
                  scale: 0.97,
                  y: yOffset,
                  transition: { duration: 0.12, ease: easeOut },
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.1 }
              : { duration: 0.15, ease: easeOut }
          }
          style={{
            left: position?.left ?? 0,
            top: position?.top,
            bottom: position?.bottom,
            width: position?.width,
            transformOrigin,
            visibility: position ? "visible" : "hidden",
          }}
          className={`fixed z-70 card border border-border-default p-4 shadow-md ${className}`.trim()}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
