import { useState } from "react";
import { AnimatePresence, easeOut, motion, useReducedMotion } from "motion/react";
import { LuChevronDown } from "react-icons/lu";
import { formatCompactDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";
import type { Booking, BookingStatus } from "../types/bookingType";
import ActionMenu from "./ActionMenu";
import { buildBookingActionItems } from "./bookingActions";
import DetailRow from "./DetailRow";
import StatusBadge from "./StatusBadge";

type BookingCardProps = {
  booking: Booking;
  onUpdateStatus: (id: string, status: BookingStatus) => void;
  onEdit: (booking: Booking) => void;
  showDate?: boolean;
};

export default function BookingCard({
  booking,
  onUpdateStatus,
  onEdit,
  showDate = false,
}: BookingCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const actionItems = buildBookingActionItems({
    booking,
    onUpdateStatus,
    onEdit,
  });

  return (
    <article className="card border border-border-default overflow-hidden">
      {/* Header: Time slot + Status badge + 3-dot ActionMenu */}
      <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-dark tabular-nums truncate">
          {showDate && (
            <>
              {formatCompactDate(booking.booking_date)}
              <span className="text-muted font-normal"> · </span>
            </>
          )}
          {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
        </p>

        <div className="flex items-center gap-1.5 shrink-0">
          <StatusBadge status={booking.status} />
          <ActionMenu
            ariaLabel={`Actions for ${booking.client_name}`}
            items={actionItems}
          />
        </div>
      </div>

      {/* Key-value detail rows */}
      <dl className="divide-y divide-border-subtle text-sm">
        <DetailRow
          label="Client"
          className="px-4 py-2.5"
          valueClassName="font-medium text-dark break-words"
        >
          {booking.client_name}
        </DetailRow>

        <DetailRow
          label="Services"
          className="px-4 py-2.5"
          valueClassName="text-secondary break-words"
        >
          {booking.services.map((s) => s.name).join(", ")}
        </DetailRow>

        <DetailRow
          label="Total"
          className="px-4 py-2.5"
          valueClassName="text-secondary tabular-nums"
        >
          ₱{booking.total_price}
        </DetailRow>
      </dl>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="expanded-details"
            initial={
              prefersReducedMotion
                ? { opacity: 1, height: "auto" }
                : { opacity: 0, height: 0 }
            }
            animate={{ opacity: 1, height: "auto" }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, height: 0 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: easeOut,
            }}
            className="overflow-hidden border-t border-border-subtle"
          >
            <dl className="divide-y divide-border-subtle text-sm">
              <DetailRow
                label="Duration"
                className="px-4 py-2.5"
                valueClassName="text-secondary tabular-nums"
              >
                {formatDuration(booking.total_duration_minutes)}
              </DetailRow>

              <DetailRow
                label="Phone"
                className="px-4 py-2.5"
                valueClassName="text-secondary tabular-nums break-words"
              >
                {booking.client_phone}
              </DetailRow>

              <DetailRow
                label="Email"
                className="px-4 py-2.5"
                valueClassName="text-secondary break-all"
              >
                {booking.client_email}
              </DetailRow>

              {booking.notes && (
                <DetailRow
                  label="Notes"
                  className="px-4 py-2.5"
                  valueClassName="text-secondary italic break-words"
                >
                  &ldquo;{booking.notes}&rdquo;
                </DetailRow>
              )}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable footer */}
      <div className="border-t border-border-subtle">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="w-full py-2.5 inline-flex items-center justify-center gap-1 text-sm font-medium text-secondary hover:text-dark hover:bg-hover-subtle cursor-pointer transition-colors"
        >
          <span>{isExpanded ? "View less" : "View more"}</span>
          <LuChevronDown
            size={15}
            aria-hidden="true"
            className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${
              isExpanded ? "rotate-180" : "rotate-0"
            }`}
          />
        </button>
      </div>
    </article>
  );
}
