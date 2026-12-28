import { useState, type ReactNode } from "react";
import { AnimatePresence, easeOut, motion, useReducedMotion } from "motion/react";
import { LuChevronDown } from "react-icons/lu";
import ActionMenu, { type ActionMenuItem } from "./ActionMenu";

type DetailCardProps = {
  overline?: ReactNode;
  title: ReactNode;
  titleClassName?: string;
  status?: ReactNode;
  actionMenu?: {
    ariaLabel: string;
    items: ActionMenuItem[];
  };
  dashed?: boolean;
  children: ReactNode;
  expandableContent?: ReactNode;
};

export default function DetailCard({
  overline,
  title,
  titleClassName = "",
  status,
  actionMenu,
  dashed = false,
  children,
  expandableContent,
}: DetailCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  return (
    <article
      className={`card border overflow-hidden ${
        dashed
          ? "border-dashed border-border-hover"
          : "border-border-default"
      }`}
    >
      {/* Header: Title + Status badge + 3-dot ActionMenu */}
      <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between gap-2">
        <div className="min-w-0">
          {overline && (
            <p className="text-xs font-medium text-muted tabular-nums truncate">
              {overline}
            </p>
          )}
          <p
            className={`text-sm font-semibold text-dark truncate ${titleClassName}`.trim()}
          >
            {title}
          </p>
        </div>

        {(status || actionMenu) && (
          <div className="flex items-center gap-1.5 shrink-0">
            {status}
            {actionMenu && (
              <ActionMenu
                ariaLabel={actionMenu.ariaLabel}
                items={actionMenu.items}
              />
            )}
          </div>
        )}
      </div>

      {/* Key-value detail rows */}
      <dl className="divide-y divide-border-subtle text-sm">{children}</dl>

      {expandableContent && (
        <>
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.div
                key="expanded-details"
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, height: "auto" }
                    : { opacity: 0, height: 0 }
                }
                animate={{ opacity: 1, height: "auto" }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, height: 0 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.2,
                  ease: easeOut,
                }}
                className="overflow-hidden border-t border-border-subtle"
              >
                <dl className="divide-y divide-border-subtle text-sm">
                  {expandableContent}
                </dl>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expandable footer */}
          <div className="border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-expanded={isExpanded}
              className="w-full py-2.5 inline-flex items-center justify-center gap-1 text-sm font-medium text-secondary hover:text-dark hover:bg-hover-subtle cursor-pointer transition-colors"
            >
              <span>{isExpanded ? "View less" : "View more"}</span>
              <LuChevronDown
                size={15}
                aria-hidden="true"
                className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${
                  isExpanded ? "rotate-180" : "rotate-0"
                }`}
              />
            </button>
          </div>
        </>
      )}
    </article>
  );
}
