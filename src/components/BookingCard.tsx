import { useState } from "react";
import { AnimatePresence, easeOut, motion, useReducedMotion } from "motion/react";
import { LuBan, LuCheck, LuChevronDown, LuPencil } from "react-icons/lu";
import { formatCompactDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";
import type { Booking, BookingStatus } from "../types/bookingType";
import ActionMenu, { type ActionMenuItem } from "./ActionMenu";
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

  const actionItems: ActionMenuItem[] =
    booking.status === "confirmed"
      ? [
          {
            label: "Mark as completed",
            icon: <LuCheck size={15} />,
            onClick: () => onUpdateStatus(booking.id, "completed"),
          },
          {
            label: "Edit booking",
            icon: <LuPencil size={15} />,
            onClick: () => onEdit(booking),
          },
          {
            label: "Cancel booking",
            icon: <LuBan size={15} />,
            tone: "danger",
            separatorBefore: true,
            onClick: () => onUpdateStatus(booking.id, "cancelled"),
          },
        ]
      : [];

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
        <div className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-baseline">
          <dt className="text-muted">Client</dt>
          <dd className="font-medium text-dark min-w-0 break-words">
            {booking.client_name}
          </dd>
        </div>

        <div className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-baseline">
          <dt className="text-muted">Services</dt>
          <dd className="text-secondary min-w-0 break-words">
            {booking.services.map((s) => s.name).join(", ")}
          </dd>
        </div>

        <div className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-baseline">
          <dt className="text-muted">Total</dt>
          <dd className="text-secondary tabular-nums">
            ₱{booking.total_price}
          </dd>
        </div>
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
              <div className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-baseline">
                <dt className="text-muted">Duration</dt>
                <dd className="text-secondary tabular-nums">
                  {formatDuration(booking.total_duration_minutes)}
                </dd>
              </div>

              <div className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-baseline">
                <dt className="text-muted">Phone</dt>
                <dd className="text-secondary tabular-nums min-w-0 break-words">
                  {booking.client_phone}
                </dd>
              </div>

              <div className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-baseline">
                <dt className="text-muted">Email</dt>
                <dd className="text-secondary min-w-0 break-all">
                  {booking.client_email}
                </dd>
              </div>

              {booking.notes && (
                <div className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-baseline">
                  <dt className="text-muted">Notes</dt>
                  <dd className="text-secondary italic min-w-0 break-words">
                    &ldquo;{booking.notes}&rdquo;
                  </dd>
                </div>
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
