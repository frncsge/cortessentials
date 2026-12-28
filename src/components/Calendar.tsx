import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { toDateString } from "../utils/date";

type CalendarProps = {
  currentMonth: Date;
  selectedDate: string | null;
  onMonthChange: (date: Date) => void;
  onSelectDate: (date: string) => void;
  highlightedDates?: Set<string>;
  mutedDates?: Set<string>;
  disabledDates?: Set<string>;
  disablePast?: boolean;
  maxDate?: string | null;
  embedded?: boolean;
};

const WEEKDAYS = [
  { key: "sun", label: "S", full: "Sunday" },
  { key: "mon", label: "M", full: "Monday" },
  { key: "tue", label: "T", full: "Tuesday" },
  { key: "wed", label: "W", full: "Wednesday" },
  { key: "thu", label: "T", full: "Thursday" },
  { key: "fri", label: "F", full: "Friday" },
  { key: "sat", label: "S", full: "Saturday" },
] as const;

export default function Calendar({
  currentMonth,
  selectedDate,
  onMonthChange,
  onSelectDate,
  highlightedDates,
  mutedDates,
  disabledDates,
  disablePast = false,
  maxDate = null,
  embedded = false,
}: CalendarProps) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const startDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const todayStr = toDateString(today);
  const isPrevMonthDisabled =
    disablePast &&
    (year < today.getFullYear() ||
      (year === today.getFullYear() && month <= today.getMonth()));
  const maxYear = maxDate ? Number(maxDate.slice(0, 4)) : null;
  const maxMonth = maxDate ? Number(maxDate.slice(5, 7)) - 1 : null;
  const isNextMonthDisabled =
    maxYear !== null &&
    maxMonth !== null &&
    (year > maxYear || (year === maxYear && month >= maxMonth));

  const monthLabel = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div
      className={
        embedded ? "w-full" : "card p-4 w-full border-border-default"
      }
    >
      {/* calendar's header */}
      <div className="flex items-center mb-3 gap-2 justify-between">
        <h2 className="text-sm font-semibold tracking-tight text-dark">
          {monthLabel}
        </h2>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Previous month"
            disabled={isPrevMonthDisabled}
            className="p-1.5 rounded-lg text-dark hover:bg-hover-subtle active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:active:scale-100 transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
            onClick={() => onMonthChange(new Date(year, month - 1, 1))}
          >
            <LuChevronLeft size={16} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={isNextMonthDisabled}
            className="p-1.5 rounded-lg text-dark hover:bg-hover-subtle active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:active:scale-100 transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
            onClick={() => onMonthChange(new Date(year, month + 1, 1))}
          >
            <LuChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* calendar's weekday labels */}
      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted mb-1.5">
        {WEEKDAYS.map((day) => (
          <div key={day.key} aria-label={day.full}>
            {day.label}
          </div>
        ))}
      </div>

      {/* Days of the calendar */}
      <div className="grid grid-cols-7 gap-0.5">
        {Array.from({ length: startDayOfWeek }).map((_, index) => (
          <div key={`empty-${index}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => index + 1).map(
          (day) => {
            const dateStr = toDateString(new Date(year, month, day));
            const isSelected = selectedDate !== null && dateStr === selectedDate;
            const isToday = dateStr === todayStr;
            const isHighlighted = highlightedDates?.has(dateStr) ?? false;
            const isMuted = mutedDates?.has(dateStr) ?? false;
            const isPast = disablePast && dateStr < todayStr;
            const isAfterMax = maxDate !== null && dateStr > maxDate;
            const isDisabled =
              isPast || isAfterMax || (disabledDates?.has(dateStr) ?? false);

            return (
              <button
                key={day}
                type="button"
                disabled={isDisabled}
                onClick={() => onSelectDate(dateStr)}
                className={`relative h-8 w-full rounded-lg flex flex-col items-center justify-center text-[13px] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-1 transition-[background-color,border-color,color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
                  isDisabled
                    ? "text-muted/40 cursor-not-allowed"
                    : isSelected
                      ? "bg-dark text-light font-medium cursor-pointer active:scale-[0.95]"
                      : isToday
                        ? `border border-dark font-medium cursor-pointer active:scale-[0.95] hover:bg-hover-subtle ${
                            isMuted
                              ? "text-muted/50 hover:text-dark"
                              : "text-dark"
                          }`
                        : isMuted
                          ? "text-muted/50 hover:bg-hover-subtle hover:text-dark cursor-pointer active:scale-[0.95]"
                          : "text-dark hover:bg-hover-subtle cursor-pointer active:scale-[0.95]"
                }`}
              >
                <span>{day}</span>
                <span
                  className={`absolute bottom-1 w-1 h-1 rounded-full ${
                    isHighlighted
                      ? isSelected
                        ? "bg-light"
                        : "bg-dark"
                      : "opacity-0"
                  }`}
                />
              </button>
            );
          },
        )}
      </div>
    </div>
  );
}
