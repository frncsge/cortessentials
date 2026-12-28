export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function addDays(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return toDateString(new Date(year, month - 1, day + days));
}

export function getMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getMonthStart(dateStr: string): Date {
  const [year, month] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

export function getMonthRange(currentMonth: Date): {
  firstDay: string;
  lastDay: string;
} {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDay = toDateString(new Date(year, month, 1));
  const lastDay = toDateString(new Date(year, month + 1, 0));

  return { firstDay, lastDay };
}

export function formatDisplayDate(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatCompactDate(
  dateStr: string,
  includeYear = false,
): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
  });
}

export function formatShortDisplayDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatToolbarDate(
  dateStr: string,
  includeYear = false,
): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
  });
}

export type NotificationDateGroup = "Today" | "Yesterday" | "Earlier";

export function getDateGroupLabel(
  isoTimestamp: string,
  now: Date,
): NotificationDateGroup {
  const date = new Date(isoTimestamp);
  const dateStr = toDateString(date);
  const todayStr = toDateString(now);

  if (dateStr === todayStr) return "Today";
  if (dateStr === addDays(todayStr, -1)) return "Yesterday";
  return "Earlier";
}

export function formatRelativeNotificationTime(
  isoTimestamp: string,
  now: Date,
): string {
  const date = new Date(isoTimestamp);
  const diffMs = now.getTime() - date.getTime();
  const isSameDay = toDateString(date) === toDateString(now);

  if (isSameDay && diffMs >= 0) {
    const diffMins = Math.floor(diffMs / 60_000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 6) {
      return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
    }

    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  const sameYear = date.getFullYear() === now.getFullYear();
  const datePart = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  const timePart = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return `${datePart} · ${timePart}`;
}
