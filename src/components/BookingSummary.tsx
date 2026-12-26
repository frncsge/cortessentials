import { LuCalendar, LuClock } from "react-icons/lu";
import EmptyStateBox from "./EmptyStateBox";
import type { Service } from "../types/serviceType";
import { formatDisplayDate } from "../utils/date";
import { addMinutesToTime, formatDuration, formatTime } from "../utils/time";

type BookingSummaryProps = {
  selectedServices: Service[];
  selectedDate?: string | null;
  selectedTime?: string | null;
  ctaLabel?: string;
  onCtaClick?: () => void;
  ctaDisabled?: boolean;
};

export default function BookingSummary({
  selectedServices,
  selectedDate,
  selectedTime,
  ctaLabel,
  onCtaClick,
  ctaDisabled,
}: BookingSummaryProps) {
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.duration_minutes,
    0,
  );

  const timeRange =
    selectedTime && totalDuration > 0
      ? `${formatTime(selectedTime)} – ${formatTime(addMinutesToTime(selectedTime, totalDuration))}`
      : null;

  return (
    <section
      aria-label="Booking summary"
      className="card p-6 space-y-5 border-border-default"
    >
      {/* Header */}
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-subheading tracking-tight text-dark">
          Booking Summary
        </h2>
        {selectedServices.length > 0 && (
          <span className="text-xs font-medium text-muted tabular-nums">
            {selectedServices.length}{" "}
            {selectedServices.length === 1 ? "service" : "services"}
          </span>
        )}
      </div>

      {/* Selected Services */}
      {selectedServices.length === 0 ? (
        <EmptyStateBox
          description="Select a service to build your appointment."
          compact
        />
      ) : (
        <ul className="space-y-3">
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
      )}

      {/* Appointment Schedule */}
      {selectedDate && (
        <dl className="rounded-lg bg-surface-subtle border border-border-subtle px-3.5 py-3 space-y-2 text-sm">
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
            <dd
              className={`text-right tabular-nums ${
                timeRange ? "font-medium text-dark" : "text-muted"
              }`}
            >
              {timeRange ?? "Select a time"}
            </dd>
          </div>
        </dl>
      )}

      {/* Total */}
      <div className="border-t border-border-default pt-4 flex items-baseline justify-between gap-4">
        <div>
          <span className="text-sm font-medium text-dark block">Total</span>
          {totalDuration > 0 && (
            <span className="text-xs text-muted tabular-nums">
              {formatDuration(totalDuration)}
            </span>
          )}
        </div>
        <span className="text-xl font-semibold tracking-tight text-dark tabular-nums">
          {selectedServices.length > 0 ? `₱${totalPrice}` : "—"}
        </span>
      </div>

      {/* Primary CTA */}
      {ctaLabel && onCtaClick && (
        <button
          type="button"
          onClick={onCtaClick}
          disabled={ctaDisabled}
          className="btn-primary w-full text-sm transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          {ctaLabel}
        </button>
      )}
    </section>
  );
}
