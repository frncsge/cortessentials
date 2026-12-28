import type { BookingStatus } from "../types/bookingType";

type BadgeStatus = BookingStatus | "active" | "hidden";

type StatusBadgeProps = {
  status: BadgeStatus;
};

const statusStyles: Record<BadgeStatus, string> = {
  confirmed: "bg-success-subtle text-success border-success-border",
  completed: "bg-light text-secondary border-border-default",
  cancelled: "bg-danger-subtle text-danger border-danger-border",
  active: "bg-success-subtle text-success border-success-border",
  hidden: "bg-light text-secondary border-border-default",
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center text-xs font-medium capitalize px-2.5 py-1 rounded-full border whitespace-nowrap ${statusStyles[status]}`}
    >
      {status}
    </span>
  );
}
