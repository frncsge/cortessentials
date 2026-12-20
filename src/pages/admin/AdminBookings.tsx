import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getMonthKey,
  getMonthRange,
  formatDisplayDate,
} from "../../utils/date";
import type { Booking, BookingStatus } from "../../types/bookingType";
import { supabase } from "../../lib/supabase";
import Calendar from "../../components/Calendar";
import BookingCard from "../../components/BookingCard";
import { BookingCardSkeleton, Skeleton } from "../../components/Skeleton";
import Modal from "../../components/Modal";
import EditBookingForm, {
  type UpdateBookingPayload,
} from "../../components/EditBookingForm";
import { useCalendar } from "../../hooks/useCalendar";
import {
  ADMIN_SERVICES_QUERY_KEY,
  fetchAdminServices,
} from "./AdminServices";

export default function AdminBookings() {
  const queryClient = useQueryClient();
  const { currentMonth, selectedDate, handleMonthChange, setSelectedDate } =
    useCalendar();
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  const monthKey = getMonthKey(currentMonth);
  const bookingsQueryKey = ["admin", "bookings", monthKey] as const;

  // Shared cached services list (filter active for EditBookingForm)
  const { data: allServices = [] } = useQuery({
    queryKey: ADMIN_SERVICES_QUERY_KEY,
    queryFn: fetchAdminServices,
    staleTime: 1000 * 60 * 5,
  });
  const activeServices = allServices.filter((s) => s.is_active);

  // Per-month cached bookings (short staleTime so new client bookings refresh silently)
  const { data: bookings = [], isLoading: loading } = useQuery({
    queryKey: bookingsQueryKey,
    queryFn: async (): Promise<Booking[]> => {
      const { firstDay, lastDay } = getMonthRange(currentMonth);

      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .gte("booking_date", firstDay)
        .lte("booking_date", lastDay)
        .order("start_time", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
    staleTime: 1000 * 30,
  });

  const selectedDateBookings = bookings.filter(
    (b) => b.booking_date === selectedDate,
  );

  const datesWithBookings = new Set(
    bookings.filter((b) => b.status !== "cancelled").map((b) => b.booking_date),
  );

  const handleUpdateStatus = async (id: string, status: BookingStatus) => {
    if (
      status === "cancelled" &&
      !window.confirm("Are you sure you want to cancel this booking?")
    ) {
      return;
    }

    if (
      status === "completed" &&
      !window.confirm(
        "Are you sure you want to mark this booking as completed?",
      )
    ) {
      return;
    }

    const { error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id);

    if (!error) {
      queryClient.setQueryData<Booking[]>(bookingsQueryKey, (prev = []) =>
        prev.map((b) => (b.id === id ? { ...b, status } : b)),
      );
    }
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
      const targetMonthKey = data.booking_date.slice(0, 7); // "YYYY-MM"
      const isInCurrentMonth = targetMonthKey === monthKey;

      queryClient.setQueryData<Booking[]>(bookingsQueryKey, (prev = []) => {
        if (!isInCurrentMonth) {
          return prev.filter((b) => b.id !== editingBooking.id);
        }

        return prev
          .map((b) => (b.id === editingBooking.id ? data : b))
          .sort((a, b) => a.start_time.localeCompare(b.start_time));
      });

      // If moved to a different month, invalidate that month's cache so it fetches fresh data when opened
      if (!isInCurrentMonth) {
        queryClient.invalidateQueries({
          queryKey: ["admin", "bookings", targetMonthKey],
        });
      }

      setEditingBooking(null);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-heading">Bookings</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
        <Calendar
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          onMonthChange={handleMonthChange}
          onSelectDate={setSelectedDate}
          highlightedDates={datesWithBookings}
        />

        {/* selected day's bookings */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-subheading">
              {formatDisplayDate(selectedDate)}
            </h2>
            {loading ? (
              <Skeleton className="h-4 w-20" />
            ) : (
              <span className="text-muted">
                {selectedDateBookings.length}{" "}
                {selectedDateBookings.length === 1 ? "Booking" : "Bookings"}
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-3" role="status" aria-label="Loading bookings">
              <span className="sr-only">Loading bookings...</span>
              {[1, 2, 3].map((n) => (
                <BookingCardSkeleton key={n} />
              ))}
            </div>
          ) : selectedDateBookings.length === 0 ? (
            <div className="card p-8 text-center text-muted">
              No bookings for this day.
            </div>
          ) : (
            <div className="space-y-3">
              {selectedDateBookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  onUpdateStatus={handleUpdateStatus}
                  onEdit={setEditingBooking}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <Modal
        isOpen={!!editingBooking}
        onClose={() => setEditingBooking(null)}
        title="Edit Booking"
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
