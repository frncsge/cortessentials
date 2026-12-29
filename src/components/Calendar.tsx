import { useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { toDateString } from "../utils/date";
import { Skeleton } from "./Skeleton";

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
  size?: "compact" | "comfortable";
  highlightToday?: boolean;
  loading?: boolean;
};

const WEEKDAYS = [
  { key: "sun", label: "S", short: "Sun", full: "Sunday" },
  { key: "mon", label: "M", short: "Mon", full: "Monday" },
  { key: "tue", label: "T", short: "Tue", full: "Tuesday" },
  { key: "wed", label: "W", short: "Wed", full: "Wednesday" },
  { key: "thu", label: "T", short: "Thu", full: "Thursday" },
  { key: "fri", label: "F", short: "Fri", full: "Friday" },
  { key: "sat", label: "S", short: "Sat", full: "Saturday" },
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
  size = "compact",
  highlightToday = true,
  loading = false,
}: CalendarProps) {
  const isComfortable = size === "comfortable";
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const startDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const [today] = useState(() => new Date());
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

  const navButtons = [
    {
      key: "prev",
      label: "Previous month",
      disabled: isPrevMonthDisabled,
      onClick: () => onMonthChange(new Date(year, month - 1, 1)),
      icon: LuChevronLeft,
    },
    {
      key: "next",
      label: "Next month",
      disabled: isNextMonthDisabled,
      onClick: () => onMonthChange(new Date(year, month + 1, 1)),
      icon: LuChevronRight,
    },
  ] as const;

  return (
    <div
      className={
        embedded
          ? "w-full"
          : isComfortable
            ? "card p-4 sm:p-5 w-full"
            : "card p-4 w-full"
      }
    >
      {/* calendar's header */}
      <div
        className={`flex items-center gap-2 justify-between ${
          isComfortable ? "mb-4" : "mb-3"
        }`}
      >
        <h2
          className={
            isComfortable
              ? "text-base font-semibold tracking-tight text-dark"
              : "text-sm font-semibold tracking-tight text-dark"
          }
        >
          {monthLabel}
        </h2>

        <div className="flex items-center gap-0.5">
          {navButtons.map(({ key, label, disabled, onClick, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-label={label}
              title={label}
              disabled={disabled}
              className={`rounded-lg text-dark hover:bg-hover-subtle active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:active:scale-100 transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
                isComfortable ? "p-2" : "p-1.5"
              }`}
              onClick={onClick}
            >
              <Icon size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      {/* calendar's weekday labels */}
      <div
        className={`grid grid-cols-7 text-center font-medium text-muted ${
          isComfortable
            ? "text-[11px] sm:text-xs mb-2"
            : "text-[11px] mb-1.5"
        }`}
      >
        {WEEKDAYS.map((day) => (
          <div key={day.key} aria-label={day.full}>
            {isComfortable ? day.short : day.label}
          </div>
        ))}
      </div>

      {/* Days of the calendar */}
      {loading ? (
        <div
          className={`grid grid-cols-7 ${isComfortable ? "gap-1" : "gap-0.5"}`}
          role="status"
          aria-label="Loading available dates"
        >
          <span className="sr-only">Loading available dates...</span>
          {Array.from({ length: startDayOfWeek }).map((_, index) => (
            <div key={`empty-loading-${index}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, index) => (
            <Skeleton
              key={`loading-${index}`}
              className={`w-full rounded-lg ${
                isComfortable ? "h-10 sm:h-11" : "h-8"
              }`}
            />
          ))}
        </div>
      ) : (
        <div
          className={`grid grid-cols-7 ${isComfortable ? "gap-1" : "gap-0.5"}`}
        >
          {Array.from({ length: startDayOfWeek }).map((_, index) => (
            <div key={`empty-${index}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, index) => index + 1).map(
            (day) => {
              const dateStr = toDateString(new Date(year, month, day));
              const isSelected =
                selectedDate !== null && dateStr === selectedDate;
              const isToday = dateStr === todayStr;
              const isHighlighted = highlightedDates?.has(dateStr) ?? false;
              const isMuted = mutedDates?.has(dateStr) ?? false;
              const isPast = disablePast && dateStr < todayStr;
              const isAfterMax = maxDate !== null && dateStr > maxDate;
              const isDisabled =
                isPast || isAfterMax || (disabledDates?.has(dateStr) ?? false);

              const stateClasses = isDisabled
                ? isComfortable
                  ? "text-muted/35 cursor-not-allowed"
                  : "text-muted/40 cursor-not-allowed"
                : isSelected
                  ? `bg-dark text-light cursor-pointer active:scale-[0.95] ${
                      isComfortable ? "font-semibold" : "font-medium"
                    }`
                  : isToday && highlightToday
                    ? `border border-dark font-medium cursor-pointer active:scale-[0.95] hover:bg-hover-subtle ${
                        isMuted
                          ? "text-muted/50 hover:text-dark"
                          : "text-dark"
                      }`
                    : isMuted
                      ? "text-muted/50 hover:bg-hover-subtle hover:text-dark cursor-pointer active:scale-[0.95]"
                      : `${
                          isComfortable ? "font-medium" : ""
                        } text-dark hover:bg-hover-subtle cursor-pointer active:scale-[0.95]`;

              return (
                <button
                  key={day}
                  type="button"
                  disabled={isDisabled}
                  aria-pressed={isSelected}
                  aria-current={isToday ? "date" : undefined}
                  onClick={() => onSelectDate(dateStr)}
                  className={`relative w-full rounded-lg flex flex-col items-center justify-center tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-1 transition-[background-color,border-color,color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
                    isComfortable
                      ? "h-10 sm:h-11 text-sm"
                      : "h-8 text-[13px]"
                  } ${stateClasses}`}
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
      )}
    </div>
  );
}
