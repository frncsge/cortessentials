import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { LuBell, LuCalendarPlus, LuCheck } from "react-icons/lu";
import { useDismiss } from "../hooks/useDismiss";
import { useNotifications } from "../hooks/useNotifications";
import type { AdminNotification } from "../types/notificationType";
import {
  formatCompactDate,
  formatRelativeNotificationTime,
  getDateGroupLabel,
  type NotificationDateGroup,
} from "../utils/date";
import { formatTime } from "../utils/time";
import PopoverPanel from "./PopoverPanel";
import { Skeleton } from "./Skeleton";

type NotificationBellProps = {
  align?: "left" | "right";
};

const GROUP_ORDER: readonly NotificationDateGroup[] = [
  "Today",
  "Yesterday",
  "Earlier",
];

function NotificationSkeletonRows() {
  return (
    <div
      className="divide-y divide-border-subtle"
      role="status"
      aria-label="Loading notifications"
    >
      <span className="sr-only">Loading notifications...</span>
      {[1, 2, 3].map((n) => (
        <div key={n} className="px-4 py-3 flex items-start gap-3" aria-hidden="true">
          <Skeleton className="w-9 h-9 rounded-lg shrink-0" />
          <div className="flex-1 space-y-2 min-w-0">
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-6 w-44 rounded-md" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function NotificationBell({
  align = "right",
}: NotificationBellProps) {
  const navigate = useNavigate();
  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead } =
    useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const handleDismiss = useCallback(() => {
    setIsOpen(false);
  }, []);

  useDismiss({
    isOpen,
    containerRef,
    additionalRefs: [panelRef],
    onDismiss: handleDismiss,
    returnFocusRef: triggerRef,
  });

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  const groupedNotifications = useMemo(() => {
    const groups = new Map<NotificationDateGroup, AdminNotification[]>();

    for (const item of notifications) {
      const label = getDateGroupLabel(item.created_at, now);
      const list = groups.get(label);
      if (list) {
        list.push(item);
      } else {
        groups.set(label, [item]);
      }
    }

    return GROUP_ORDER.flatMap((label) => {
      const items = groups.get(label);
      return items && items.length > 0 ? [{ label, items }] : [];
    });
  }, [notifications, now]);

  const handleToggle = () => {
    if (!isOpen) {
      setNow(new Date());
    }
    setIsOpen((prev) => !prev);
  };

  const handleNotificationClick = (notification: AdminNotification) => {
    if (!notification.is_read) {
      void markAsRead(notification.id);
    }
    setIsOpen(false);

    if (notification.entity_type === "booking") {
      navigate(`/admin?booking=${encodeURIComponent(notification.entity_id)}`);
    }
  };

  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);
  const currentYear = String(now.getFullYear());

  return (
    <div ref={containerRef} className="shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`relative inline-flex items-center justify-center w-9 h-9 rounded-lg text-dark hover:bg-hover-subtle active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
          isOpen ? "bg-hover-subtle" : ""
        }`}
      >
        <LuBell size={15} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 inline-flex items-center justify-center min-w-3.5 h-3.5 px-1 rounded-full bg-danger text-light text-[9px] font-semibold leading-none tabular-nums ring-2 ring-light md:ring-canvas"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      <PopoverPanel
        isOpen={isOpen}
        anchorRef={triggerRef}
        panelRef={panelRef}
        ariaLabel="Notifications"
        align={align}
        width={380}
        className="p-0! overflow-hidden"
      >
        {/* Popover header */}
        <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-dark">Notifications</h2>

          <button
            type="button"
            onClick={() => void markAllAsRead()}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:text-dark disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <span>Mark all as read</span>
            <LuCheck size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable notifications feed */}
        <div className="max-h-[min(28rem,70svh)] overflow-y-auto">
          {isLoading ? (
            <NotificationSkeletonRows />
          ) : groupedNotifications.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-2">
              <div className="mx-auto w-9 h-9 rounded-lg bg-surface-subtle border border-border-default flex items-center justify-center text-muted">
                <LuBell size={16} aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-dark">
                  You&apos;re all caught up
                </p>
                <p className="text-xs text-muted">
                  New client bookings will appear here.
                </p>
              </div>
            </div>
          ) : (
            <div className="pb-1">
              {groupedNotifications.map((group, groupIndex) => (
                <div
                  key={group.label}
                  className={
                    groupIndex > 0 ? "border-t border-border-subtle" : ""
                  }
                >
                  <p className="px-4 pt-3 pb-1.5 text-xs font-medium text-muted">
                    {group.label}
                  </p>

                  <div className="divide-y divide-border-subtle">
                    {group.items.map((notification) => {
                      const { metadata } = notification;
                      const serviceNames = Array.isArray(metadata.service_names)
                        ? metadata.service_names
                        : [];
                      const servicesLabel =
                        serviceNames.length > 0
                          ? serviceNames.join(", ")
                          : "an appointment";
                      const crossesYear =
                        Boolean(metadata.booking_date) &&
                        metadata.booking_date.slice(0, 4) !== currentYear;

                      return (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() => handleNotificationClick(notification)}
                          className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-hover-subtle focus-visible:outline-none focus-visible:bg-hover-subtle cursor-pointer transition-colors"
                        >
                          <span className="relative shrink-0 mt-0.5 w-9 h-9 rounded-lg bg-surface-subtle border border-border-default inline-flex items-center justify-center text-dark">
                            <LuCalendarPlus size={16} aria-hidden="true" />
                            {!notification.is_read && (
                              <span
                                aria-label="Unread"
                                className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-danger ring-2 ring-light"
                              />
                            )}
                          </span>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="text-sm leading-snug text-secondary break-words">
                              <span className="font-semibold text-dark">
                                {metadata.client_name}
                              </span>{" "}
                              booked{" "}
                              <span className="font-medium text-dark">
                                {servicesLabel}
                              </span>
                            </p>

                            {metadata.booking_date && metadata.start_time && (
                              <div className="inline-flex items-center flex-wrap gap-x-1.5 gap-y-0.5 rounded-md bg-surface-subtle px-2 py-1 text-xs text-secondary tabular-nums">
                                <span>
                                  {formatCompactDate(
                                    metadata.booking_date,
                                    crossesYear,
                                  )}
                                </span>
                                <span aria-hidden="true" className="text-muted">
                                  ·
                                </span>
                                <span>
                                  {formatTime(metadata.start_time)}
                                  {metadata.end_time
                                    ? ` – ${formatTime(metadata.end_time)}`
                                    : ""}
                                </span>
                                {metadata.total_price !== undefined && (
                                  <>
                                    <span
                                      aria-hidden="true"
                                      className="text-muted"
                                    >
                                      ·
                                    </span>
                                    <span className="font-medium text-dark">
                                      ₱{metadata.total_price}
                                    </span>
                                  </>
                                )}
                              </div>
                            )}

                            {metadata.notes && (
                              <p className="rounded-md border border-border-default bg-light px-2.5 py-1.5 text-xs text-secondary italic line-clamp-2 break-words">
                                &ldquo;{metadata.notes}&rdquo;
                              </p>
                            )}

                            <p className="text-xs text-muted tabular-nums">
                              {formatRelativeNotificationTime(
                                notification.created_at,
                                now,
                              )}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverPanel>
    </div>
  );
}
