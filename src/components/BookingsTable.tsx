import type { Booking, BookingStatus } from "../types/bookingType";
import { formatCompactDate } from "../utils/date";
import { formatTime } from "../utils/time";
import { buildBookingActionItems } from "./bookingActions";
import DataTable, {
  type DataTableColumn,
  type DataTableSection,
} from "./DataTable";
import StatusBadge from "./StatusBadge";

type BookingsTableProps = {
  bookings: Booking[];
  pastBookings?: Booking[];
  showDate?: boolean;
  onView: (booking: Booking) => void;
  onUpdateStatus: (id: string, status: BookingStatus) => void;
  onEdit: (booking: Booking) => void;
};

export default function BookingsTable({
  bookings,
  pastBookings = [],
  showDate = false,
  onView,
  onUpdateStatus,
  onEdit,
}: BookingsTableProps) {
  const columns: DataTableColumn<Booking>[] = [
    {
      key: "client",
      header: "Client",
      render: (booking) => (
        <p
          className="font-medium text-dark truncate max-w-52"
          title={booking.client_name}
        >
          {booking.client_name}
        </p>
      ),
    },
    {
      key: "services",
      header: "Services",
      cellClassName: "max-w-64",
      render: (booking) => {
        const servicesText = booking.services.map((s) => s.name).join(", ");
        return (
          <p
            className="text-secondary truncate"
            title={
              booking.notes
                ? `${servicesText} — "${booking.notes}"`
                : servicesText
            }
          >
            {servicesText}
          </p>
        );
      },
    },
    {
      key: "time",
      header: showDate ? "Date & Time" : "Time",
      cellClassName: "whitespace-nowrap tabular-nums",
      render: (booking) => (
        <span className="text-secondary">
          {showDate && `${formatCompactDate(booking.booking_date)} · `}
          {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cellClassName: "whitespace-nowrap",
      render: (booking) => <StatusBadge status={booking.status} />,
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cellClassName: "whitespace-nowrap tabular-nums",
      render: (booking) => (
        <span className="text-secondary">₱{booking.total_price}</span>
      ),
    },
  ];

  const sections: DataTableSection<Booking>[] = [
    { key: "upcoming", rows: bookings },
    ...(pastBookings.length > 0
      ? [
          {
            key: "past",
            label: `Past bookings (${pastBookings.length})`,
            rows: pastBookings,
          },
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      sections={sections}
      getRowKey={(booking) => booking.id}
      getRowActions={(booking) => ({
        ariaLabel: `Actions for ${booking.client_name}`,
        items: buildBookingActionItems({
          booking,
          onView,
          onUpdateStatus,
          onEdit,
        }),
      })}
    />
  );
}
