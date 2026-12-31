import { useId, useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import {
  BookingScheduleSummary,
  BookingServiceList,
} from "./BookingSummaryParts";
import type { BookableServiceSummary } from "../types/serviceType";
import { formatCompactDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";

type CollapsibleBookingSummaryProps = {
  selectedServices: BookableServiceSummary[];
  selectedDate: string;
  selectedTime: string;
};

export default function CollapsibleBookingSummary({
  selectedServices,
  selectedDate,
  selectedTime,
}: CollapsibleBookingSummaryProps) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();

  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.duration_minutes,
    0,
  );

  return (
    <section aria-label="Booking summary" className="card">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-14 px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-hover-subtle active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-dark cursor-pointer transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        <div className="min-w-0">
          <p className="text-sm font-medium text-dark truncate tabular-nums">
            {formatCompactDate(selectedDate)} · {formatTime(selectedTime)}
          </p>
          <p className="text-xs text-muted truncate tabular-nums mt-0.5">
            {selectedServices.length}{" "}
            {selectedServices.length === 1 ? "service" : "services"} ·{" "}
            {formatDuration(totalDuration)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-base font-semibold tracking-tight text-dark tabular-nums">
            ₱{totalPrice}
          </span>
          <LuChevronDown
            size={16}
            aria-hidden="true"
            className={`text-muted transition-transform duration-150 ease-out motion-reduce:transition-none ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="border-t border-border-default px-4 py-4 space-y-3.5"
        >
          <BookingServiceList services={selectedServices} size="sm" />
          <BookingScheduleSummary
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            totalDuration={totalDuration}
            size="sm"
          />
        </div>
      )}
    </section>
  );
}
