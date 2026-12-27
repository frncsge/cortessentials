import { formatCompactDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";
import type { Booking, BookingStatus } from "../types/bookingType";
import StatusBadge from "./StatusBadge";

type BookingCardProps = {
  booking: Booking;
  onUpdateStatus: (id: string, status: BookingStatus) => void;
  onEdit: (booking: Booking) => void;
  showDate?: boolean;
  isPast?: boolean;
};

export default function BookingCard({
  booking,
  onUpdateStatus,
  onEdit,
  showDate = false,
  isPast = false,
}: BookingCardProps) {
  const pastContentClass = isPast
    ? "opacity-75 group-hover:opacity-100 transition-opacity"
    : "";

  return (
    <div
      className={`card p-5 space-y-6 group ${
        isPast
          ? "bg-surface-subtle! border-dashed! border-border-strong! shadow-none!"
          : ""
      }`}
    >
      {/* row 1 */}
      <div className="flex items-center justify-between gap-2">
        <p className={`text-sm font-medium tabular-nums ${pastContentClass}`}>
          {showDate && (
            <>
              {formatCompactDate(booking.booking_date)}
              <span className="text-muted font-normal"> · </span>
            </>
          )}
          {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
          <span className="text-muted font-normal">
            {" "}
            · {formatDuration(booking.total_duration_minutes)}
          </span>
        </p>

        <StatusBadge status={booking.status} />
      </div>

      {/* row 2 */}
      <div
        className={`flex items-start justify-between gap-4 ${pastContentClass}`}
      >
        <div className="space-y-1">
          <p className="font-medium">{booking.client_name}</p>
          <p className="text-sm text-muted">
            {booking.services.map((s) => s.name).join(", ")}
          </p>
          <p className="text-sm text-muted">
            {booking.client_phone} · {booking.client_email}
          </p>
          {booking.notes && (
            <p className="text-sm text-muted italic">"{booking.notes}"</p>
          )}
        </div>
        <p className="font-medium shrink-0">₱{booking.total_price}</p>
      </div>

      {/* row 3 */}
      {booking.status === "confirmed" && (
        <div className="flex items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={() => onUpdateStatus(booking.id, "cancelled")}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-light border border-border-strong hover:bg-danger-subtle hover:text-danger hover:border-danger-border cursor-pointer transition"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(booking)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-light border border-border-strong hover:bg-hover-subtle cursor-pointer transition"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onUpdateStatus(booking.id, "completed")}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-dark text-light hover:bg-dark-hover cursor-pointer transition"
            >
              Complete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
