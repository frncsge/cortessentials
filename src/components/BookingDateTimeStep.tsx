import { useRef } from "react";
import BookingStepHeader from "./BookingStepHeader";
import Calendar from "./Calendar";
import TimeSlotPicker from "./TimeSlotPicker";
import { getMonthKey } from "../utils/date";
import { formatDuration } from "../utils/time";

const STICKY_HEADER_CLEARANCE_PX = 72;
const MIN_VISIBLE_SLOTS_HEIGHT_PX = 180;

type BookingDateTimeStepProps = {
  currentMonth: Date;
  selectedDate: string | null;
  maxDate?: string | null;
  onMonthChange: (date: Date) => void;
  onSelectDate: (date: string) => void;
  disabledDates: Set<string>;
  availableSlots: string[];
  selectedTime: string | null;
  onSelectTime: (time: string) => void;
  loadingCalendar: boolean;
  loadingSlots: boolean;
  isClosed: boolean;
  isOutOfWindow: boolean;
  noOpeningsAnywhere: boolean;
  totalDuration: number;
  onBack: () => void;
};

export default function BookingDateTimeStep({
  currentMonth,
  selectedDate,
  maxDate = null,
  onMonthChange,
  onSelectDate,
  disabledDates,
  availableSlots,
  selectedTime,
  onSelectTime,
  loadingCalendar,
  loadingSlots,
  isClosed,
  isOutOfWindow,
  noOpeningsAnywhere,
  totalDuration,
  onBack,
}: BookingDateTimeStepProps) {
  const timeSlotsRef = useRef<HTMLDivElement>(null);
  const visibleSelectedDate =
    selectedDate !== null &&
    selectedDate.slice(0, 7) === getMonthKey(currentMonth)
      ? selectedDate
      : null;

  const handleManualSelectDate = (date: string) => {
    onSelectDate(date);

    requestAnimationFrame(() => {
      const el = timeSlotsRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const isComfortablyVisible =
        rect.top >= STICKY_HEADER_CLEARANCE_PX &&
        rect.top <= viewportHeight - MIN_VISIBLE_SLOTS_HEIGHT_PX;

      if (!isComfortablyVisible) {
        const prefersReduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        el.scrollIntoView({
          behavior: prefersReduced ? "auto" : "smooth",
          block: "start",
        });
      }
    });
  };

  return (
    <div className="space-y-4">
      <BookingStepHeader
        title="Pick a date & time"
        subtitle={`Choose a date, then pick a time for your ${formatDuration(totalDuration)} session.`}
        backLabel="Back to services"
        onBack={onBack}
      />

      <div className="space-y-4">
        <Calendar
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          onMonthChange={onMonthChange}
          onSelectDate={handleManualSelectDate}
          disabledDates={disabledDates}
          disablePast
          maxDate={maxDate}
          size="comfortable"
          highlightToday={false}
          loading={loadingCalendar}
        />

        <div ref={timeSlotsRef} className="scroll-mt-20">
          <TimeSlotPicker
            selectedDate={visibleSelectedDate}
            availableSlots={visibleSelectedDate ? availableSlots : []}
            selectedTime={visibleSelectedDate ? selectedTime : null}
            onSelectTime={onSelectTime}
            loading={loadingCalendar || loadingSlots}
            isClosed={isClosed}
            isOutOfWindow={isOutOfWindow}
            noOpeningsAnywhere={noOpeningsAnywhere}
            totalDuration={totalDuration}
          />
        </div>
      </div>
    </div>
  );
}
