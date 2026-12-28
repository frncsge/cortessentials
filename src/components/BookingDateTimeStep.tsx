import BookingStepHeader from "./BookingStepHeader";
import Calendar from "./Calendar";
import TimeSlotPicker from "./TimeSlotPicker";
import { formatCompactDate } from "../utils/date";
import { formatDuration } from "../utils/time";

type BookingDateTimeStepProps = {
  currentMonth: Date;
  selectedDate: string;
  todayStr: string;
  maxDate?: string | null;
  onMonthChange: (date: Date) => void;
  onSelectDate: (date: string) => void;
  disabledDates: Set<string>;
  availableSlots: string[];
  selectedTime: string | null;
  onSelectTime: (time: string) => void;
  loadingSchedule: boolean;
  loadingSlots: boolean;
  isClosed: boolean;
  isOutOfWindow: boolean;
  hasOpenDateInMonth: boolean;
  canBrowseOtherMonths: boolean;
  totalDuration: number;
  onBack: () => void;
};

export default function BookingDateTimeStep({
  currentMonth,
  selectedDate,
  todayStr,
  maxDate = null,
  onMonthChange,
  onSelectDate,
  disabledDates,
  availableSlots,
  selectedTime,
  onSelectTime,
  loadingSchedule,
  loadingSlots,
  isClosed,
  isOutOfWindow,
  hasOpenDateInMonth,
  canBrowseOtherMonths,
  totalDuration,
  onBack,
}: BookingDateTimeStepProps) {
  const crossesYear =
    maxDate !== null && maxDate.slice(0, 4) !== todayStr.slice(0, 4);

  return (
    <div className="space-y-5">
      <BookingStepHeader
        title="Pick a date & time"
        subtitle={`Showing available slots for your ${formatDuration(totalDuration)} session.`}
        backLabel="Back to services"
        onBack={onBack}
      />

      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-5 items-start">
        <div className="space-y-2.5">
          <Calendar
            currentMonth={currentMonth}
            selectedDate={selectedDate}
            onMonthChange={onMonthChange}
            onSelectDate={onSelectDate}
            disabledDates={disabledDates}
            disablePast
            maxDate={maxDate}
          />

          {maxDate && (
            <p className="text-xs text-muted px-1">
              Bookings open through{" "}
              <span className="font-medium text-secondary tabular-nums">
                {formatCompactDate(maxDate, crossesYear)}
              </span>
              .
            </p>
          )}
        </div>

        <TimeSlotPicker
          selectedDate={selectedDate}
          availableSlots={availableSlots}
          selectedTime={selectedTime}
          onSelectTime={onSelectTime}
          loading={loadingSchedule || loadingSlots}
          isClosed={isClosed}
          isOutOfWindow={isOutOfWindow}
          hasOpenDateInMonth={hasOpenDateInMonth}
          canBrowseOtherMonths={canBrowseOtherMonths}
          totalDuration={totalDuration}
        />
      </div>
    </div>
  );
}
