import { formatCompactDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";
import type { Booking, BookingStatus } from "../types/bookingType";
import { buildBookingActionItems } from "./bookingActions";
import DetailCard from "./DetailCard";
import DetailRow from "./DetailRow";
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
  const actionItems = buildBookingActionItems({
    booking,
    onUpdateStatus,
    onEdit,
  });

  return (
    <DetailCard
      dashed={isPast}
      title={
        <>
          {showDate && (
            <>
              {formatCompactDate(booking.booking_date)}
              <span className="text-muted font-normal"> · </span>
            </>
          )}
          {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
        </>
      }
      titleClassName="tabular-nums"
      status={<StatusBadge status={booking.status} />}
      actionMenu={{
        ariaLabel: `Actions for ${booking.client_name}`,
        items: actionItems,
      }}
      expandableContent={
        <>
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
        </>
      }
    >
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
    </DetailCard>
  );
}
