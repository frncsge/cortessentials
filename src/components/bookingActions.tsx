import { LuBan, LuCheck, LuEye, LuPencil } from "react-icons/lu";
import type { Booking, BookingStatus } from "../types/bookingType";
import type { ActionMenuItem } from "./ActionMenu";

type BuildBookingActionItemsParams = {
  booking: Booking;
  onUpdateStatus: (id: string, status: BookingStatus) => void;
  onEdit: (booking: Booking) => void;
  onView?: (booking: Booking) => void;
};

export function buildBookingActionItems({
  booking,
  onUpdateStatus,
  onEdit,
  onView,
}: BuildBookingActionItemsParams): ActionMenuItem[] {
  const items: ActionMenuItem[] = [];

  if (onView) {
    items.push({
      label: "View details",
      icon: <LuEye size={15} />,
      onClick: () => onView(booking),
    });
  }

  if (booking.status === "confirmed") {
    items.push(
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
    );
  }

  return items;
}
