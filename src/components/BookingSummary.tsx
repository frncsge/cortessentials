import { useState } from "react";
import {
  BookingScheduleSummary,
  BookingServiceList,
  type BookingSummarySize,
} from "./BookingSummaryParts";
import type { Service } from "../types/serviceType";
import { toDateString } from "../utils/date";
import { formatDuration } from "../utils/time";

const SUMMARY_STYLES: Record<
  BookingSummarySize,
  {
    card: string;
    header: string;
    empty: string;
    totalRow: string;
    totalLabel: string;
    totalPrice: string;
    cta: string;
  }
> = {
  sm: {
    card: "card p-4 space-y-3.5",
    header: "gap-2",
    empty: "text-xs text-muted py-1",
    totalRow: "pt-3 gap-3",
    totalLabel: "text-xs",
    totalPrice: "text-base",
    cta: "text-xs sm:text-sm",
  },
  md: {
    card: "card p-5 sm:p-6 space-y-5",
    header: "gap-3",
    empty: "text-sm text-muted py-1",
    totalRow: "pt-4 gap-4",
    totalLabel: "text-sm",
    totalPrice: "text-xl",
    cta: "text-sm",
  },
};

type BookingSummaryProps = {
  selectedServices: Service[];
  selectedDate?: string | null;
  selectedTime?: string | null;
  ctaLabel?: string;
  onCtaClick?: () => void;
  ctaDisabled?: boolean;
  size?: BookingSummarySize;
};

export default function BookingSummary({
  selectedServices,
  selectedDate,
  selectedTime,
  ctaLabel,
  onCtaClick,
  ctaDisabled,
  size = "md",
}: BookingSummaryProps) {
  const styles = SUMMARY_STYLES[size];
  const [currentYear] = useState(() => toDateString(new Date()).slice(0, 4));

  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.duration_minutes,
    0,
  );

  return (
    <section aria-label="Booking summary" className={styles.card}>
      {/* Header */}
      <div className={`flex items-baseline justify-between ${styles.header}`}>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Summary
        </h2>
        {selectedServices.length > 0 && (
          <span className="text-xs text-muted tabular-nums">
            {selectedServices.length}{" "}
            {selectedServices.length === 1 ? "service" : "services"}
          </span>
        )}
      </div>

      {/* Selected Services */}
      {selectedServices.length === 0 ? (
        <p className={styles.empty}>
          Select a service to build your appointment.
        </p>
      ) : (
        <BookingServiceList services={selectedServices} size={size} />
      )}

      {/* Appointment Schedule (only shown once both date and time are chosen) */}
      {selectedDate && selectedTime && (
        <BookingScheduleSummary
          selectedDate={selectedDate}
          selectedTime={selectedTime}
          totalDuration={totalDuration}
          size={size}
          currentYear={currentYear}
        />
      )}

      {/* Total */}
      <div
        className={`border-t border-border-default flex items-baseline justify-between ${styles.totalRow}`}
      >
        <div>
          <span className={`font-medium text-dark block ${styles.totalLabel}`}>
            Total
          </span>
          {totalDuration > 0 && (
            <span className="text-xs text-muted tabular-nums">
              {formatDuration(totalDuration)}
            </span>
          )}
        </div>
        <span
          className={`font-semibold tracking-tight text-dark tabular-nums ${styles.totalPrice}`}
        >
          {selectedServices.length > 0 ? `₱${totalPrice}` : "—"}
        </span>
      </div>

      {/* Primary CTA */}
      {ctaLabel && onCtaClick && (
        <button
          type="button"
          onClick={onCtaClick}
          disabled={ctaDisabled}
          className={`btn-primary w-full ${styles.cta}`}
        >
          {ctaLabel}
        </button>
      )}
    </section>
  );
}
