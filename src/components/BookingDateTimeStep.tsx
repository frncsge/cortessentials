import { LuArrowLeft } from "react-icons/lu";
import Calendar from "./Calendar";
import { Skeleton } from "./Skeleton";
import { formatDisplayDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";

type BookingDateTimeStepProps = {
  currentMonth: Date;
  selectedDate: string;
  onMonthChange: (date: Date) => void;
  onSelectDate: (date: string) => void;
  disabledDates: Set<string>;
  availableSlots: string[];
  selectedTime: string | null;
  onSelectTime: (time: string) => void;
  loadingSchedule: boolean;
  loadingSlots: boolean;
  isClosed: boolean;
  hasOpenDateInMonth: boolean;
  totalDuration: number;
  onBack: () => void;
};

export default function BookingDateTimeStep({
  currentMonth,
  selectedDate,
  onMonthChange,
  onSelectDate,
  disabledDates,
  availableSlots,
  selectedTime,
  onSelectTime,
  loadingSchedule,
  loadingSlots,
  isClosed,
  hasOpenDateInMonth,
  totalDuration,
  onBack,
}: BookingDateTimeStepProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to services"
            className="p-2 -ml-2 rounded-lg text-muted hover:text-dark hover:bg-black/5 cursor-pointer transition"
          >
            <LuArrowLeft size={22} />
          </button>
          <h1 className="font-display text-heading">Pick a date & time</h1>
        </div>
        <p className="text-muted text-sm">
          Showing available slots for your {formatDuration(totalDuration)}{" "}
          session.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-5 items-start">
        <Calendar
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          onMonthChange={onMonthChange}
          onSelectDate={onSelectDate}
          disabledDates={disabledDates}
          disablePast
        />

        <div className="card p-5 space-y-4">
          <div>
            <h2 className="font-display text-subheading">Available Times</h2>
            <p className="text-xs text-muted mt-0.5">
              {formatDisplayDate(selectedDate)}
            </p>
          </div>

          {loadingSchedule || loadingSlots ? (
            <div
              className="grid grid-cols-2 sm:grid-cols-3 gap-2"
              role="status"
              aria-label="Loading available times"
            >
              <span className="sr-only">Loading available times...</span>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Skeleton key={n} className="h-10 rounded-lg" />
              ))}
            </div>
          ) : !hasOpenDateInMonth ? (
            <p className="text-sm text-muted py-4">
              The shop isn't accepting bookings for this month. Try checking
              another month on the calendar.
            </p>
          ) : isClosed ? (
            <p className="text-sm text-muted py-4">
              Closed on this day. Please pick another date on the calendar.
            </p>
          ) : availableSlots.length === 0 ? (
            <p className="text-sm text-muted py-4">
              No available slots left on this day for a{" "}
              {formatDuration(totalDuration)} session. Try another date.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {availableSlots.map((slot) => {
                const isSelected = selectedTime === slot;

                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onSelectTime(slot)}
                    aria-pressed={isSelected}
                    className={`py-2.5 px-3 rounded-lg text-sm font-medium border cursor-pointer transition ${
                      isSelected
                        ? "bg-dark text-light border-dark"
                        : "bg-white text-dark border-black/15 hover:bg-neutral-100"
                    }`}
                  >
                    {formatTime(slot)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
