import { useCallback, useRef } from "react";
import { LuCalendar, LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { useDismiss } from "../hooks/useDismiss";
import { formatToolbarDate } from "../utils/date";
import Calendar from "./Calendar";
import PopoverPanel from "./PopoverPanel";

type ScheduleDateToolbarProps = {
  selectedDate: string;
  todayStr: string;
  currentMonth: Date;
  highlightedDates: Set<string>;
  mutedDates: Set<string>;
  isCalendarOpen: boolean;
  onCalendarOpenChange: (open: boolean) => void;
  onSelectDate: (date: string) => void;
  onMonthChange: (month: Date) => void;
  onStepDay: (delta: number) => void;
  onJumpToday: () => void;
  className?: string;
};

export default function ScheduleDateToolbar({
  selectedDate,
  todayStr,
  currentMonth,
  highlightedDates,
  mutedDates,
  isCalendarOpen,
  onCalendarOpenChange,
  onSelectDate,
  onMonthChange,
  onStepDay,
  onJumpToday,
  className = "",
}: ScheduleDateToolbarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const calendarButtonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const handleDismiss = useCallback(() => {
    onCalendarOpenChange(false);
  }, [onCalendarOpenChange]);

  useDismiss({
    isOpen: isCalendarOpen,
    containerRef: barRef,
    additionalRefs: [popoverRef],
    onDismiss: handleDismiss,
    returnFocusRef: calendarButtonRef,
  });

  const handleTodayClick = () => {
    onJumpToday();
    onCalendarOpenChange(false);
  };

  return (
    <div
      ref={barRef}
      className={`flex items-center justify-between gap-2 ${className}`.trim()}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={handleTodayClick}
          className="btn-outline h-9 px-3! py-0! text-xs shrink-0"
        >
          Today
        </button>

        <div className="inline-flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onStepDay(-1)}
            aria-label="Previous day"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-dark hover:bg-hover-subtle active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            <LuChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStepDay(1)}
            aria-label="Next day"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-dark hover:bg-hover-subtle active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            <LuChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm font-medium text-dark truncate tabular-nums">
          {formatToolbarDate(
            selectedDate,
            selectedDate.slice(0, 4) !== todayStr.slice(0, 4),
          )}
        </p>
      </div>

      <button
        ref={calendarButtonRef}
        type="button"
        onClick={() => onCalendarOpenChange(!isCalendarOpen)}
        aria-label="Choose schedule date"
        aria-expanded={isCalendarOpen}
        aria-haspopup="dialog"
        className={`btn-outline lg:hidden! h-9 w-9 p-0! shrink-0 ${
          isCalendarOpen ? "border-dark! ring-2 ring-dark/10" : ""
        }`}
      >
        <LuCalendar size={16} aria-hidden="true" />
      </button>

      <PopoverPanel
        isOpen={isCalendarOpen}
        anchorRef={barRef}
        panelRef={popoverRef}
        ariaLabel="Choose schedule date"
        align="right"
        width={260}
      >
        <Calendar
          embedded
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          onMonthChange={onMonthChange}
          onSelectDate={(date) => {
            onSelectDate(date);
            onCalendarOpenChange(false);
          }}
          highlightedDates={highlightedDates}
          mutedDates={mutedDates}
        />
      </PopoverPanel>
    </div>
  );
}
