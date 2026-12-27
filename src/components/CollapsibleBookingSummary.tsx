import { useId, useState } from "react";
import { LuCalendar, LuChevronDown, LuClock } from "react-icons/lu";
import type { Service } from "../types/serviceType";
import { formatCompactDate, formatDisplayDate } from "../utils/date";
import { addMinutesToTime, formatDuration, formatTime } from "../utils/time";

type CollapsibleBookingSummaryProps = {
  selectedServices: Service[];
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
  const timeRange =
    totalDuration > 0
      ? `${formatTime(selectedTime)} – ${formatTime(addMinutesToTime(selectedTime, totalDuration))}`
      : formatTime(selectedTime);

  return (
    <section
      aria-label="Booking summary"
      className="card border-border-default"
    >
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
          className="border-t border-border-default px-4 py-4 space-y-4"
        >
          <ul className="space-y-2.5">
            {selectedServices.map((service) => (
              <li
                key={service.id}
                className="flex items-start justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-dark leading-snug">
                    {service.name}
                  </p>
                  <p className="text-xs text-muted mt-0.5 tabular-nums">
                    {formatDuration(service.duration_minutes)}
                  </p>
                </div>
                <span className="font-medium text-dark tabular-nums shrink-0 leading-snug">
                  ₱{service.price}
                </span>
              </li>
            ))}
          </ul>

          <dl className="rounded-lg bg-surface-subtle border border-border-subtle px-3.5 py-2.5 space-y-1.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-2 text-muted shrink-0">
                <LuCalendar size={14} aria-hidden="true" />
                <span>Date</span>
              </dt>
              <dd className="font-medium text-dark text-right">
                {formatDisplayDate(selectedDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-2 text-muted shrink-0">
                <LuClock size={14} aria-hidden="true" />
                <span>Time</span>
              </dt>
              <dd className="font-medium text-dark text-right tabular-nums">
                {timeRange}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
