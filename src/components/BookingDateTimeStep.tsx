import BookingStepHeader from "./BookingStepHeader";
import Calendar from "./Calendar";
import TimeSlotPicker from "./TimeSlotPicker";
import { formatDuration } from "../utils/time";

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
      <BookingStepHeader
        title="Pick a date & time"
        subtitle={`Showing available slots for your ${formatDuration(totalDuration)} session.`}
        backLabel="Back to services"
        onBack={onBack}
      />

      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-5 items-start">
        <Calendar
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          onMonthChange={onMonthChange}
          onSelectDate={onSelectDate}
          disabledDates={disabledDates}
          disablePast
        />

        <TimeSlotPicker
          selectedDate={selectedDate}
          availableSlots={availableSlots}
          selectedTime={selectedTime}
          onSelectTime={onSelectTime}
          loading={loadingSchedule || loadingSlots}
          isClosed={isClosed}
          hasOpenDateInMonth={hasOpenDateInMonth}
          totalDuration={totalDuration}
        />
      </div>
    </div>
  );
}
