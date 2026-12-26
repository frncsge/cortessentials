import type { BookingStatus } from "../types/bookingType";

type BadgeStatus = BookingStatus | "active" | "hidden";

type StatusBageProps = {
  status: BadgeStatus;
};

const statusStyles: Record<BadgeStatus, string> = {
  confirmed: "bg-success-subtle text-success",
  completed: "bg-surface-subtle text-secondary",
  cancelled: "bg-danger-subtle text-danger",
  active: "bg-success-subtle text-success",
  hidden: "bg-surface-subtle text-secondary",
};

export default function StatusBadge({ status }: StatusBageProps) {
  return (
    <div
      className={`text-xs font-medium capitalize px-2.5 py-2 rounded-full ${statusStyles[status]}`}
    >
      {status}
    </div>
  );
}
