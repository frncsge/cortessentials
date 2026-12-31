import { LuCalendar, LuClock } from "react-icons/lu";
import type { BookableServiceSummary } from "../types/serviceType";
import { formatDisplayDate, formatToolbarDate } from "../utils/date";
import { addMinutesToTime, formatDuration, formatTime } from "../utils/time";

export type BookingSummarySize = "sm" | "md";

const SERVICE_LIST_STYLES: Record<
  BookingSummarySize,
  { list: string; row: string; duration: string }
> = {
  sm: { list: "space-y-2", row: "gap-3", duration: "" },
  md: { list: "space-y-3", row: "gap-4", duration: "mt-0.5" },
};

const SCHEDULE_STYLES: Record<
  BookingSummarySize,
  {
    container: string;
    row: string;
    label: string;
    iconSize: number;
  }
> = {
  sm: {
    container: "border-t border-border-subtle pt-3 space-y-1.5 text-xs",
    row: "gap-2",
    label: "gap-1.5",
    iconSize: 12,
  },
  md: {
    container: "border-t border-border-subtle pt-4 space-y-2 text-sm",
    row: "gap-3",
    label: "gap-2",
    iconSize: 14,
  },
};

type BookingServiceListProps = {
  services: BookableServiceSummary[];
  size?: BookingSummarySize;
};

export function BookingServiceList({
  services,
  size = "md",
}: BookingServiceListProps) {
  const styles = SERVICE_LIST_STYLES[size];

  return (
    <ul className={styles.list}>
      {services.map((service) => (
        <li
          key={service.id}
          className={`flex items-start justify-between text-sm ${styles.row}`}
        >
          <div className="min-w-0">
            <p className="font-medium text-dark leading-snug">{service.name}</p>
            <p className={`text-xs text-muted tabular-nums ${styles.duration}`}>
              {formatDuration(service.duration_minutes)}
            </p>
          </div>
          <span className="font-medium text-dark tabular-nums shrink-0 leading-snug">
            ₱{service.price}
          </span>
        </li>
      ))}
    </ul>
  );
}

type BookingScheduleSummaryProps = {
  selectedDate: string;
  selectedTime: string;
  totalDuration: number;
  size?: BookingSummarySize;
  currentYear?: string;
};

export function BookingScheduleSummary({
  selectedDate,
  selectedTime,
  totalDuration,
  size = "md",
  currentYear,
}: BookingScheduleSummaryProps) {
  const styles = SCHEDULE_STYLES[size];
  const timeRange =
    totalDuration > 0
      ? `${formatTime(selectedTime)} – ${formatTime(addMinutesToTime(selectedTime, totalDuration))}`
      : formatTime(selectedTime);

  const crossesYear =
    Boolean(currentYear) && selectedDate.slice(0, 4) !== currentYear;
  const formattedDate =
    size === "sm"
      ? formatToolbarDate(selectedDate, crossesYear)
      : formatDisplayDate(selectedDate);

  return (
    <dl className={styles.container}>
      <div className={`flex items-center justify-between ${styles.row}`}>
        <dt
          className={`inline-flex items-center text-muted shrink-0 ${styles.label}`}
        >
          <LuCalendar size={styles.iconSize} aria-hidden="true" />
          <span>Date</span>
        </dt>
        <dd className="font-medium text-dark text-right">{formattedDate}</dd>
      </div>
      <div className={`flex items-center justify-between ${styles.row}`}>
        <dt
          className={`inline-flex items-center text-muted shrink-0 ${styles.label}`}
        >
          <LuClock size={styles.iconSize} aria-hidden="true" />
          <span>Time</span>
        </dt>
        <dd className="font-medium text-dark text-right tabular-nums">
          {timeRange}
        </dd>
      </div>
    </dl>
  );
}
