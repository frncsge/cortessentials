import { LuBan, LuCheck, LuEye, LuPencil } from "react-icons/lu";
import type { Booking, BookingStatus } from "../types/bookingType";
import { formatCompactDate } from "../utils/date";
import { formatTime } from "../utils/time";
import ActionMenu, { type ActionMenuItem } from "./ActionMenu";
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
  const renderRow = (booking: Booking) => {
    const servicesText = booking.services.map((s) => s.name).join(", ");

    const actionItems: ActionMenuItem[] = [
      {
        label: "View details",
        icon: <LuEye size={15} />,
        onClick: () => onView(booking),
      },
      ...(booking.status === "confirmed"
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
              tone: "danger" as const,
              separatorBefore: true,
              onClick: () => onUpdateStatus(booking.id, "cancelled"),
            },
          ]
        : []),
    ];

    const cellBorder = "border-b border-border-subtle group-last:border-b-0";

    return (
      <tr key={booking.id} className="group bg-light">
        <td className={`px-4 py-4 align-middle ${cellBorder}`}>
          <p
            className="font-medium text-dark truncate max-w-52"
            title={booking.client_name}
          >
            {booking.client_name}
          </p>
        </td>

        <td className={`px-4 py-4 align-middle max-w-64 ${cellBorder}`}>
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
        </td>

        <td
          className={`px-4 py-4 align-middle whitespace-nowrap tabular-nums ${cellBorder}`}
        >
          <span className="text-secondary">
            {showDate && `${formatCompactDate(booking.booking_date)} · `}
            {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
          </span>
        </td>

        <td className={`px-4 py-4 align-middle whitespace-nowrap ${cellBorder}`}>
          <StatusBadge status={booking.status} />
        </td>

        <td
          className={`px-4 py-4 align-middle whitespace-nowrap tabular-nums text-right ${cellBorder}`}
        >
          <span className="text-secondary">₱{booking.total_price}</span>
        </td>

        <td
          className={`px-3 py-4 align-middle whitespace-nowrap text-right ${cellBorder}`}
        >
          <ActionMenu
            ariaLabel={`Actions for ${booking.client_name}`}
            items={actionItems}
          />
        </td>
      </tr>
    );
  };

  return (
    <div className="px-6 pb-4">
      <table className="w-full border-separate border-spacing-0 text-left">
        <thead className="text-xs font-medium text-muted">
          <tr className="bg-surface-subtle">
            <th scope="col" className="px-4 py-3 font-medium rounded-l-lg">
              Client
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Services
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {showDate ? "Date & Time" : "Time"}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-medium text-right">
              Amount
            </th>
            <th scope="col" className="px-3 py-3 w-12 rounded-r-lg">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody className="text-sm">
          {bookings.map((booking) => renderRow(booking))}

          {pastBookings.length > 0 && (
            <>
              <tr className="bg-surface-subtle">
                <td
                  colSpan={6}
                  className="px-4 py-2 text-xs font-medium text-muted tabular-nums rounded-lg"
                >
                  Past bookings ({pastBookings.length})
                </td>
              </tr>
              {pastBookings.map((booking) => renderRow(booking))}
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}
