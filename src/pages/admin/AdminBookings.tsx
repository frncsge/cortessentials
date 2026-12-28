import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ADMIN_SESSION_KEYS,
  useSessionState,
} from "../../hooks/useSessionState";
import {
  formatDisplayDate,
  getMonthKey,
  getMonthRange,
  getMonthStart,
  toDateString,
} from "../../utils/date";
import type { Booking, BookingStatus } from "../../types/bookingType";
import { supabase } from "../../lib/supabase";
import AdminPageHeader from "../../components/AdminPageHeader";
import BookingFilterBar, {
  type FilterServiceOption,
} from "../../components/BookingFilterBar";
import BookingCard from "../../components/BookingCard";
import BookingDetailsModal from "../../components/BookingDetailsModal";
import BookingsTable from "../../components/BookingsTable";
import EmptyStateCard from "../../components/EmptyStateCard";
import {
  BookingCardSkeleton,
  BookingsTableSkeleton,
  Skeleton,
} from "../../components/Skeleton";
import Modal from "../../components/Modal";
import EditBookingForm, {
  type UpdateBookingPayload,
} from "../../components/EditBookingForm";
import {
  ADMIN_SERVICES_QUERY_KEY,
  fetchAdminServices,
} from "./AdminServices";

const BOOKINGS_PAGE_SIZE = 1000;
const ALL_BOOKINGS_QUERY_KEY = ["admin", "bookings", "all"] as const;
const VALID_BOOKING_STATUSES: ReadonlySet<string> = new Set<BookingStatus>([
  "confirmed",
  "completed",
  "cancelled",
]);

type PersistedBookingFilters = {
  explicitDate: string | null;
  searchQuery: string;
  selectedStatuses: BookingStatus[];
  selectedServiceIds: string[];
};

const DEFAULT_BOOKING_FILTERS: PersistedBookingFilters = {
  explicitDate: null,
  searchQuery: "",
  selectedStatuses: [],
  selectedServiceIds: [],
};

function isValidBookingFilters(
  value: unknown,
): value is PersistedBookingFilters {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;

  const hasValidDate =
    candidate.explicitDate === null ||
    (typeof candidate.explicitDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(candidate.explicitDate));

  return (
    hasValidDate &&
    typeof candidate.searchQuery === "string" &&
    Array.isArray(candidate.selectedStatuses) &&
    candidate.selectedStatuses.every(
      (item) => typeof item === "string" && VALID_BOOKING_STATUSES.has(item),
    ) &&
    Array.isArray(candidate.selectedServiceIds) &&
    candidate.selectedServiceIds.every((item) => typeof item === "string")
  );
}

async function fetchAllAdminBookings(): Promise<Booking[]> {
  const all: Booking[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("booking_date", { ascending: true })
      .order("start_time", { ascending: true })
      .range(from, from + BOOKINGS_PAGE_SIZE - 1);

    if (error) throw error;

    const batch = data ?? [];
    all.push(...batch);

    if (batch.length < BOOKINGS_PAGE_SIZE) break;
    from += BOOKINGS_PAGE_SIZE;
  }

  return all;
}

export default function AdminBookings() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusBookingId = searchParams.get("booking");
  const [todayStr] = useState(() => toDateString(new Date()));
  const [filters, setFilters] = useSessionState<PersistedBookingFilters>(
    ADMIN_SESSION_KEYS.bookingsFilters,
    DEFAULT_BOOKING_FILTERS,
    isValidBookingFilters,
  );
  const { explicitDate, searchQuery, selectedStatuses, selectedServiceIds } =
    filters;
  const [calendarMonth, setCalendarMonth] = useState(() =>
    getMonthStart(explicitDate ?? todayStr),
  );
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [viewingBooking, setViewingBooking] = useState<Booking | null>(null);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  // Open a specific booking when navigated here from a notification
  useEffect(() => {
    if (!focusBookingId) return;
    let cancelled = false;

    const openBookingFromNotification = async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("id", focusBookingId)
        .maybeSingle();

      if (cancelled) return;

      if (!error && data) {
        const booking = data as Booking;

        setFilters({
          ...DEFAULT_BOOKING_FILTERS,
          explicitDate: booking.booking_date,
        });
        setCalendarMonth(getMonthStart(booking.booking_date));
        setViewingBooking(booking);

        queryClient.invalidateQueries({
          queryKey: ["admin", "bookings", "day", booking.booking_date],
        });
      }

      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("booking");
          return next;
        },
        { replace: true },
      );
    };

    void openBookingFromNotification();

    return () => {
      cancelled = true;
    };
  }, [focusBookingId, queryClient, setFilters, setSearchParams, todayStr]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasSearchOrFilters =
    normalizedQuery.length > 0 ||
    selectedStatuses.length > 0 ||
    selectedServiceIds.length > 0;
  const isGlobalMode = explicitDate === null && hasSearchOrFilters;
  const isUpcomingMode = explicitDate === null && !hasSearchOrFilters;
  const activeDate = explicitDate ?? todayStr;
  const popoverMonthKey = getMonthKey(calendarMonth);

  // Shared cached services list (filter active for EditBookingForm)
  const { data: allServices = [] } = useQuery({
    queryKey: ADMIN_SERVICES_QUERY_KEY,
    queryFn: fetchAdminServices,
    staleTime: 1000 * 60 * 5,
  });
  const activeServices = allServices.filter((s) => s.is_active);

  // Fast single-day bookings query (soft Today by default or explicit Calendar date)
  const { data: dayBookings = [], isLoading: loadingDay } = useQuery({
    queryKey: ["admin", "bookings", "day", activeDate] as const,
    queryFn: async (): Promise<Booking[]> => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("booking_date", activeDate)
        .order("start_time", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
    enabled: !isGlobalMode && !isUpcomingMode,
    staleTime: 1000 * 30,
  });

  // Indexed upcoming bookings query (today onward, soonest first)
  const { data: upcomingQueryBookings = [], isLoading: loadingUpcoming } =
    useQuery({
      queryKey: ["admin", "bookings", "upcoming", todayStr] as const,
      queryFn: async (): Promise<Booking[]> => {
        const { data, error } = await supabase
          .from("bookings")
          .select("*")
          .gte("booking_date", todayStr)
          .order("booking_date", { ascending: true })
          .order("start_time", { ascending: true });

        if (error) throw error;
        return data ?? [];
      },
      enabled: isUpcomingMode,
      staleTime: 1000 * 30,
    });

  // Lazy cross-month query when searching or filtering without an explicit date
  const { data: allBookings = [], isLoading: loadingAll } = useQuery({
    queryKey: ALL_BOOKINGS_QUERY_KEY,
    queryFn: fetchAllAdminBookings,
    enabled: isGlobalMode,
    staleTime: 1000 * 30,
  });

  // Lazy date-only query for indicator dots while the Calendar popover is open
  const { data: calendarBookingDates = [] } = useQuery({
    queryKey: ["admin", "bookings", "dates", popoverMonthKey] as const,
    queryFn: async (): Promise<string[]> => {
      const { firstDay, lastDay } = getMonthRange(calendarMonth);

      const { data, error } = await supabase
        .from("bookings")
        .select("booking_date")
        .gte("booking_date", firstDay)
        .lte("booking_date", lastDay)
        .neq("status", "cancelled");

      if (error) throw error;
      return Array.from(new Set((data ?? []).map((row) => row.booking_date)));
    },
    enabled: isCalendarOpen,
    staleTime: 1000 * 30,
  });

  const calendarHighlightedDates = new Set(calendarBookingDates);
  const sourceBookings = isGlobalMode
    ? allBookings
    : isUpcomingMode
      ? upcomingQueryBookings
      : dayBookings;
  const loading = isGlobalMode
    ? loadingAll
    : isUpcomingMode
      ? loadingUpcoming
      : loadingDay;

  const serviceOptionMap = new Map<string, FilterServiceOption>();
  for (const service of allServices) {
    serviceOptionMap.set(service.id, { id: service.id, name: service.name });
  }
  for (const booking of sourceBookings) {
    for (const service of booking.services) {
      if (!serviceOptionMap.has(service.id)) {
        serviceOptionMap.set(service.id, {
          id: service.id,
          name: service.name,
        });
      }
    }
  }
  const serviceOptions = Array.from(serviceOptionMap.values());

  const filteredBookings = hasSearchOrFilters
    ? sourceBookings.filter((booking) => {
        if (
          selectedStatuses.length > 0 &&
          !selectedStatuses.includes(booking.status)
        ) {
          return false;
        }

        if (
          selectedServiceIds.length > 0 &&
          !booking.services.some((service) =>
            selectedServiceIds.includes(service.id),
          )
        ) {
          return false;
        }

        if (normalizedQuery.length > 0) {
          const haystack = [
            booking.client_name,
            booking.client_phone,
            booking.client_email,
            booking.notes ?? "",
            ...booking.services.map((service) => service.name),
          ]
            .join(" ")
            .toLowerCase();

          if (!haystack.includes(normalizedQuery)) {
            return false;
          }
        }

        return true;
      })
    : sourceBookings;

  const upcomingFeedBookings = isUpcomingMode
    ? [...filteredBookings].sort(
        (a, b) =>
          a.booking_date.localeCompare(b.booking_date) ||
          a.start_time.localeCompare(b.start_time),
      )
    : [];

  const singleDayBookings =
    !isGlobalMode && !isUpcomingMode
      ? [...filteredBookings].sort((a, b) =>
          a.start_time.localeCompare(b.start_time),
        )
      : [];

  const upcomingBookings = isGlobalMode
    ? filteredBookings
        .filter((booking) => booking.booking_date >= todayStr)
        .sort(
          (a, b) =>
            a.booking_date.localeCompare(b.booking_date) ||
            a.start_time.localeCompare(b.start_time),
        )
    : [];

  const pastBookings = isGlobalMode
    ? filteredBookings
        .filter((booking) => booking.booking_date < todayStr)
        .sort(
          (a, b) =>
            b.booking_date.localeCompare(a.booking_date) ||
            b.start_time.localeCompare(a.start_time),
        )
    : [];

  const handleSearchChange = (value: string) => {
    setFilters((prev) => ({ ...prev, searchQuery: value }));
  };

  const handleToggleStatus = (status: BookingStatus) => {
    setFilters((prev) => ({
      ...prev,
      selectedStatuses: prev.selectedStatuses.includes(status)
        ? prev.selectedStatuses.filter((item) => item !== status)
        : [...prev.selectedStatuses, status],
    }));
  };

  const handleToggleService = (serviceId: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedServiceIds: prev.selectedServiceIds.includes(serviceId)
        ? prev.selectedServiceIds.filter((item) => item !== serviceId)
        : [...prev.selectedServiceIds, serviceId],
    }));
  };

  const handleSelectDate = (date: string) => {
    setFilters((prev) => ({ ...prev, explicitDate: date }));
    setCalendarMonth(getMonthStart(date));
  };

  const handleClearDate = () => {
    setFilters((prev) => ({ ...prev, explicitDate: null }));
    setCalendarMonth(getMonthStart(todayStr));
  };

  const handleResetFilters = () => {
    setFilters((prev) => ({
      ...prev,
      selectedStatuses: [],
      selectedServiceIds: [],
    }));
  };

  const handleClearAll = () => {
    setFilters(DEFAULT_BOOKING_FILTERS);
    setCalendarMonth(getMonthStart(todayStr));
  };

  const handleUpdateStatus = async (
    id: string,
    status: BookingStatus,
  ): Promise<boolean> => {
    if (
      status === "cancelled" &&
      !window.confirm("Are you sure you want to cancel this booking?")
    ) {
      return false;
    }

    if (
      status === "completed" &&
      !window.confirm(
        "Are you sure you want to mark this booking as completed?",
      )
    ) {
      return false;
    }

    const { error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id);

    if (!error) {
      queryClient.setQueriesData<Booking[]>(
        { queryKey: ["admin", "bookings", "day"] },
        (prev) =>
          prev?.map((b) => (b.id === id ? { ...b, status } : b)),
      );

      queryClient.setQueriesData<Booking[]>(
        { queryKey: ["admin", "bookings", "upcoming"] },
        (prev) =>
          prev?.map((b) => (b.id === id ? { ...b, status } : b)),
      );

      queryClient.setQueryData<Booking[]>(ALL_BOOKINGS_QUERY_KEY, (prev) =>
        prev?.map((b) => (b.id === id ? { ...b, status } : b)),
      );

      queryClient.invalidateQueries({
        queryKey: ["admin", "bookings", "dates"],
      });

      return true;
    }

    return false;
  };

  const handleUpdateBooking = async (payload: UpdateBookingPayload) => {
    if (!editingBooking) return;

    const { data, error } = await supabase
      .from("bookings")
      .update(payload)
      .eq("id", editingBooking.id)
      .select()
      .single();

    if (!error && data) {
      const previousDate = editingBooking.booking_date;
      const nextDate = data.booking_date;
      const dateChanged = previousDate !== nextDate;

      queryClient.setQueryData<Booking[]>(
        ["admin", "bookings", "day", previousDate],
        (prev) => {
          if (!prev) return prev;
          if (dateChanged) {
            return prev.filter((b) => b.id !== editingBooking.id);
          }
          return prev
            .map((b) => (b.id === editingBooking.id ? data : b))
            .sort((a, b) => a.start_time.localeCompare(b.start_time));
        },
      );

      if (dateChanged) {
        queryClient.setQueryData<Booking[]>(
          ["admin", "bookings", "day", nextDate],
          (prev) =>
            prev
              ? [...prev.filter((b) => b.id !== data.id), data].sort((a, b) =>
                  a.start_time.localeCompare(b.start_time),
                )
              : prev,
        );
        queryClient.invalidateQueries({
          queryKey: ["admin", "bookings", "day", nextDate],
        });
      }

      queryClient.setQueriesData<Booking[]>(
        { queryKey: ["admin", "bookings", "upcoming"] },
        (prev) => {
          if (!prev) return prev;
          if (nextDate < todayStr) {
            return prev.filter((b) => b.id !== editingBooking.id);
          }
          const exists = prev.some((b) => b.id === data.id);
          const next = exists
            ? prev.map((b) => (b.id === data.id ? data : b))
            : [...prev, data];
          return next.sort(
            (a, b) =>
              a.booking_date.localeCompare(b.booking_date) ||
              a.start_time.localeCompare(b.start_time),
          );
        },
      );

      queryClient.setQueryData<Booking[]>(ALL_BOOKINGS_QUERY_KEY, (prev) =>
        prev
          ?.map((b) => (b.id === editingBooking.id ? data : b))
          .sort(
            (a, b) =>
              a.booking_date.localeCompare(b.booking_date) ||
              a.start_time.localeCompare(b.start_time),
          ),
      );

      queryClient.invalidateQueries({
        queryKey: ["admin", "bookings", "dates"],
      });

      setEditingBooking(null);
    }
  };

  const resultCountLabel = isGlobalMode
    ? `${filteredBookings.length} matching ${filteredBookings.length === 1 ? "booking" : "bookings"}`
    : isUpcomingMode
      ? hasSearchOrFilters
        ? `${upcomingFeedBookings.length} of ${upcomingQueryBookings.length} ${upcomingQueryBookings.length === 1 ? "booking" : "bookings"}`
        : `${upcomingQueryBookings.length} ${upcomingQueryBookings.length === 1 ? "booking" : "bookings"}`
      : hasSearchOrFilters
        ? `${singleDayBookings.length} of ${dayBookings.length} ${dayBookings.length === 1 ? "booking" : "bookings"}`
        : `${dayBookings.length} ${dayBookings.length === 1 ? "booking" : "bookings"}`;

  const countNode = loading ? (
    <Skeleton className="h-4 w-20" />
  ) : (
    <span className="text-sm text-muted tabular-nums whitespace-nowrap">
      {resultCountLabel}
    </span>
  );

  return (
    <div className="max-w-6xl space-y-6 lg:space-y-0 lg:flex lg:flex-col lg:gap-6 lg:flex-1 lg:min-h-0">
      <AdminPageHeader>
        <h1 className="admin-heading">Bookings</h1>
      </AdminPageHeader>

      {/* Unified white card container across mobile and desktop */}
      <div className="bg-light rounded-2xl overflow-hidden lg:flex lg:flex-col lg:min-h-0 lg:mb-10">
        <div className="shrink-0 px-4 py-4 lg:px-6 lg:py-5">
          <BookingFilterBar
            leading={
              <p className="text-sm font-semibold text-dark truncate">
                {isGlobalMode ? (
                  "All bookings"
                ) : isUpcomingMode ? (
                  "Upcoming bookings"
                ) : activeDate === todayStr ? (
                  <>
                    Today
                    <span className="text-muted font-normal">
                      {" "}
                      · {formatDisplayDate(activeDate)}
                    </span>
                  </>
                ) : (
                  formatDisplayDate(activeDate)
                )}
              </p>
            }
            count={countNode}
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            selectedDate={explicitDate}
            todayStr={todayStr}
            calendarMonth={calendarMonth}
            onCalendarMonthChange={setCalendarMonth}
            onSelectDate={handleSelectDate}
            onClearDate={handleClearDate}
            onCalendarOpenChange={setIsCalendarOpen}
            calendarHighlightedDates={calendarHighlightedDates}
            selectedStatuses={selectedStatuses}
            onToggleStatus={handleToggleStatus}
            selectedServiceIds={selectedServiceIds}
            onToggleService={handleToggleService}
            serviceOptions={serviceOptions}
            onResetFilters={handleResetFilters}
            onClearAll={handleClearAll}
          />
        </div>

        {/* Scrollable bookings feed */}
        <section
          aria-label={
            isGlobalMode
              ? "Matching bookings"
              : isUpcomingMode
                ? "Upcoming bookings"
                : "Selected day bookings"
          }
          className="lg:min-h-0 lg:overflow-y-auto"
        >
          {loading ? (
            <div role="status" aria-label="Loading bookings">
              <span className="sr-only">Loading bookings...</span>
              <div className="space-y-3 px-4 pb-4 lg:hidden">
                {[1, 2, 3].map((n) => (
                  <BookingCardSkeleton key={n} />
                ))}
              </div>
              <div className="hidden lg:block">
                <BookingsTableSkeleton />
              </div>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="px-4 pb-4 lg:px-6 lg:pb-6">
              {hasSearchOrFilters ? (
                <EmptyStateCard
                  message={
                    isUpcomingMode
                      ? "No upcoming bookings match your search or filters."
                      : "No bookings match your search or filters."
                  }
                  action={
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="btn-outline text-xs"
                    >
                      Clear filters
                    </button>
                  }
                />
              ) : (
                <EmptyStateCard
                  message={
                    isUpcomingMode
                      ? "No upcoming bookings."
                      : activeDate === todayStr
                        ? "No bookings for today."
                        : "No bookings for this day."
                  }
                />
              )}
            </div>
          ) : isUpcomingMode ? (
            <>
              <div className="hidden lg:block">
                <BookingsTable
                  bookings={upcomingFeedBookings}
                  showDate
                  onView={setViewingBooking}
                  onUpdateStatus={handleUpdateStatus}
                  onEdit={setEditingBooking}
                />
              </div>

              <div className="space-y-3 px-4 pb-4 lg:hidden">
                {upcomingFeedBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onUpdateStatus={handleUpdateStatus}
                    onEdit={setEditingBooking}
                    showDate
                  />
                ))}
              </div>
            </>
          ) : isGlobalMode ? (
            <>
              <div className="hidden lg:block">
                <BookingsTable
                  bookings={upcomingBookings}
                  pastBookings={pastBookings}
                  showDate
                  onView={setViewingBooking}
                  onUpdateStatus={handleUpdateStatus}
                  onEdit={setEditingBooking}
                />
              </div>

              <div className="space-y-3 px-4 pb-4 lg:hidden">
                {upcomingBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onUpdateStatus={handleUpdateStatus}
                    onEdit={setEditingBooking}
                    showDate
                  />
                ))}

                {pastBookings.length > 0 && (
                  <>
                    <div
                      className={`flex items-center gap-3 ${
                        upcomingBookings.length > 0 ? "pt-3" : ""
                      }`}
                    >
                      <div className="h-px flex-1 bg-border-default" />
                      <span className="text-xs font-medium text-muted tabular-nums">
                        Past bookings ({pastBookings.length})
                      </span>
                      <div className="h-px flex-1 bg-border-default" />
                    </div>

                    {pastBookings.map((booking) => (
                      <BookingCard
                        key={booking.id}
                        booking={booking}
                        onUpdateStatus={handleUpdateStatus}
                        onEdit={setEditingBooking}
                        showDate
                        isPast
                      />
                    ))}
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="hidden lg:block">
                <BookingsTable
                  bookings={singleDayBookings}
                  onView={setViewingBooking}
                  onUpdateStatus={handleUpdateStatus}
                  onEdit={setEditingBooking}
                />
              </div>

              <div className="space-y-3 px-4 pb-4 lg:hidden">
                {singleDayBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onUpdateStatus={handleUpdateStatus}
                    onEdit={setEditingBooking}
                    isPast={booking.booking_date < todayStr}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      <BookingDetailsModal
        booking={viewingBooking}
        onClose={() => setViewingBooking(null)}
        onEdit={setEditingBooking}
        onUpdateStatus={handleUpdateStatus}
      />

      <Modal
        isOpen={!!editingBooking}
        onClose={() => setEditingBooking(null)}
        title="Edit Booking"
        size="lg"
        subtitle={
          editingBooking && (
            <p className="text-xs text-muted truncate">
              <span className="font-medium text-secondary">
                {editingBooking.client_name}
              </span>
              {" · "}
              {editingBooking.client_phone}
              {" · "}
              {editingBooking.client_email}
            </p>
          )
        }
      >
        {editingBooking && (
          <EditBookingForm
            booking={editingBooking}
            services={activeServices}
            onSubmit={handleUpdateBooking}
            onCancel={() => setEditingBooking(null)}
          />
        )}
      </Modal>
    </div>
  );
}
