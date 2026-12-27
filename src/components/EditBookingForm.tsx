import { useCallback, useEffect, useRef, useState } from "react";
import { LuCalendar, LuCheck, LuTriangleAlert } from "react-icons/lu";
import { useDismiss } from "../hooks/useDismiss";
import { supabase } from "../lib/supabase";
import type { BookedService, Booking } from "../types/bookingType";
import type { Service } from "../types/serviceType";
import { formatShortDisplayDate, getMonthStart } from "../utils/date";
import {
  addMinutesToTime,
  formatDuration,
  formatTime,
  timeToMinutes,
} from "../utils/time";
import Calendar from "./Calendar";
import { FormTextarea } from "./FormField";
import { ModalBody, ModalFooter } from "./Modal";
import PopoverPanel from "./PopoverPanel";

type EditBookingField = "date" | "time";
type FieldErrors = Partial<Record<EditBookingField, string>>;

export type UpdateBookingPayload = {
  booking_date: string;
  start_time: string;
  end_time: string;
  services: BookedService[];
  total_duration_minutes: number;
  total_price: number;
  notes: string | null;
};

type EditBookingFormProps = {
  booking: Booking;
  services: Service[];
  onSubmit: (payload: UpdateBookingPayload) => Promise<void>;
  onCancel: () => void;
};

type ConflictItem = {
  label: string;
  start_time: string;
  end_time: string;
};

type DaySchedule = {
  isClosed: boolean;
  openTime: string | null;
  closeTime: string | null;
};

function serializeServices(list: BookedService[]): string {
  return JSON.stringify(
    [...list]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((s) => ({ id: s.id, price: s.price, duration: s.duration })),
  );
}

export default function EditBookingForm({
  booking,
  services,
  onSubmit,
  onCancel,
}: EditBookingFormProps) {
  const [bookingDate, setBookingDate] = useState(booking.booking_date);
  const [datePickerMonth, setDatePickerMonth] = useState(() =>
    getMonthStart(booking.booking_date),
  );
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [startTime, setStartTime] = useState(booking.start_time.slice(0, 5));
  const [selectedServices, setSelectedServices] = useState<BookedService[]>(
    booking.services,
  );
  const [notes, setNotes] = useState(booking.notes ?? "");
  const [dayConflictsSource, setDayConflictsSource] = useState<ConflictItem[]>(
    [],
  );
  const [daySchedule, setDaySchedule] = useState<DaySchedule | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);

  const datePickerRef = useRef<HTMLDivElement>(null);
  const dateButtonRef = useRef<HTMLButtonElement>(null);
  const datePopoverRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);

  const clearFieldError = (field: EditBookingField) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleDismissDatePicker = useCallback(() => {
    setIsDatePickerOpen(false);
  }, []);

  useDismiss({
    isOpen: isDatePickerOpen,
    containerRef: datePickerRef,
    additionalRefs: [datePopoverRef],
    onDismiss: handleDismissDatePicker,
    returnFocusRef: dateButtonRef,
    captureEscape: true,
  });

  // Merge active catalog services with any already-booked service (in case one was hidden/deleted)
  const selectableServices: BookedService[] = [
    ...services.map((s) => ({
      id: s.id,
      name: s.name,
      price: s.price,
      duration: s.duration_minutes,
    })),
    ...booking.services.filter(
      (bs) => !services.some((s) => s.id === bs.id),
    ),
  ];

  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.duration,
    0,
  );
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const endTime =
    startTime && totalDuration > 0
      ? addMinutesToTime(startTime, totalDuration)
      : "";
  const hasValidEndTime =
    Boolean(startTime && endTime) &&
    timeToMinutes(startTime) + totalDuration < 24 * 60;

  const isDirty =
    bookingDate !== booking.booking_date ||
    startTime !== booking.start_time.slice(0, 5) ||
    (notes.trim() || null) !== (booking.notes?.trim() || null) ||
    serializeServices(selectedServices) !== serializeServices(booking.services);

  // Fetch other confirmed bookings, blocked times, and shop hours on the chosen date
  useEffect(() => {
    if (!bookingDate) return;

    const [y, m, d] = bookingDate.split("-").map(Number);
    const dayOfWeek = new Date(y, m - 1, d).getDay();

    const fetchDayInfo = async () => {
      const [bookingsRes, blockedRes, overrideRes, weeklyRes] =
        await Promise.all([
          supabase
            .from("bookings")
            .select("id, client_name, start_time, end_time")
            .eq("booking_date", bookingDate)
            .eq("status", "confirmed")
            .neq("id", booking.id),
          supabase
            .from("blocked_times")
            .select("reason, start_time, end_time")
            .eq("block_date", bookingDate),
          supabase
            .from("date_overrides")
            .select("is_closed, start_time, end_time")
            .eq("override_date", bookingDate)
            .maybeSingle(),
          supabase
            .from("weekly_hours")
            .select("is_open, start_time, end_time")
            .eq("day_of_week", dayOfWeek)
            .maybeSingle(),
        ]);

      const items: ConflictItem[] = [];

      if (!bookingsRes.error && bookingsRes.data) {
        for (const b of bookingsRes.data) {
          items.push({
            label: `${b.client_name}'s booking`,
            start_time: b.start_time,
            end_time: b.end_time,
          });
        }
      }

      if (!blockedRes.error && blockedRes.data) {
        for (const bl of blockedRes.data) {
          items.push({
            label: bl.reason ? `Blocked (${bl.reason})` : "Blocked time",
            start_time: bl.start_time,
            end_time: bl.end_time,
          });
        }
      }

      setDayConflictsSource(items);

      const override = !overrideRes.error ? overrideRes.data : null;
      const weekly = !weeklyRes.error ? weeklyRes.data : null;

      if (override) {
        setDaySchedule({
          isClosed: override.is_closed,
          openTime: override.start_time,
          closeTime: override.end_time,
        });
      } else if (weekly) {
        setDaySchedule({
          isClosed: !weekly.is_open,
          openTime: weekly.start_time,
          closeTime: weekly.end_time,
        });
      } else {
        setDaySchedule(null);
      }
    };

    fetchDayInfo();
  }, [bookingDate, booking.id]);

  // Compute live warnings (schedule + overlapping bookings/blocked times)
  const warnings: string[] = [];

  if (daySchedule) {
    if (daySchedule.isClosed) {
      warnings.push("Shop is scheduled as closed on this day.");
    } else if (
      daySchedule.openTime &&
      daySchedule.closeTime &&
      startTime &&
      endTime
    ) {
      const startMin = timeToMinutes(startTime);
      const endMin = timeToMinutes(endTime);
      const openMin = timeToMinutes(daySchedule.openTime);
      const closeMin = timeToMinutes(daySchedule.closeTime);

      if (startMin < openMin || endMin > closeMin) {
        warnings.push(
          `Outside scheduled hours (${formatTime(daySchedule.openTime)} – ${formatTime(daySchedule.closeTime)}).`,
        );
      }
    }
  }

  if (startTime && endTime) {
    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);

    for (const item of dayConflictsSource) {
      if (
        startMin < timeToMinutes(item.end_time) &&
        endMin > timeToMinutes(item.start_time)
      ) {
        warnings.push(
          `Overlaps with ${item.label} (${formatTime(item.start_time)} – ${formatTime(item.end_time)}).`,
        );
      }
    }
  }

  const handleToggleDatePicker = () => {
    const next = !isDatePickerOpen;
    setIsDatePickerOpen(next);
    if (next && bookingDate) {
      setDatePickerMonth(getMonthStart(bookingDate));
    }
  };

  const handleToggleService = (item: BookedService) => {
    setSelectedServices((prev) =>
      prev.some((s) => s.id === item.id)
        ? prev.filter((s) => s.id !== item.id)
        : [...prev, item],
    );
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: FieldErrors = {};

    if (!bookingDate) {
      nextErrors.date = "Please select a date.";
    }

    if (!startTime) {
      nextErrors.time = "Please select a start time.";
    } else if (
      selectedServices.length > 0 &&
      timeToMinutes(startTime) + totalDuration > 24 * 60
    ) {
      nextErrors.time = "Selected time extends past midnight.";
    }

    const serviceError =
      selectedServices.length === 0 ? "Select at least one service." : null;

    if (Object.keys(nextErrors).length > 0 || serviceError) {
      setFieldErrors(nextErrors);
      setError(serviceError);

      if (nextErrors.date) {
        dateButtonRef.current?.focus();
      } else if (nextErrors.time) {
        timeRef.current?.focus();
      }
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setError(null);

    try {
      await onSubmit({
        booking_date: bookingDate,
        start_time: startTime,
        end_time: endTime,
        services: selectedServices,
        total_duration_minutes: totalDuration,
        total_price: totalPrice,
        notes: notes.trim() || null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col min-h-0 flex-1"
    >
      <ModalBody className="space-y-5">
        {/* Date & Time */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Custom Calendar Date Picker */}
            <div ref={datePickerRef} className="space-y-1 min-w-0">
              <label
                htmlFor="edit-booking-date"
                className="block text-sm font-medium"
              >
                Date
              </label>

              <button
                ref={dateButtonRef}
                id="edit-booking-date"
                type="button"
                onClick={handleToggleDatePicker}
                aria-expanded={isDatePickerOpen}
                aria-haspopup="dialog"
                aria-invalid={Boolean(fieldErrors.date)}
                className={`input-field flex items-center justify-between gap-2 text-left text-base sm:text-sm cursor-pointer ${
                  isDatePickerOpen ? "border-dark ring-2 ring-dark/10" : ""
                } ${fieldErrors.date ? "input-field-error" : ""}`}
              >
                <span className="truncate tabular-nums">
                  {bookingDate
                    ? formatShortDisplayDate(bookingDate)
                    : "Select date"}
                </span>
                <LuCalendar
                  size={15}
                  aria-hidden="true"
                  className="text-muted shrink-0"
                />
              </button>

              {fieldErrors.date && (
                <p className="text-xs text-danger">{fieldErrors.date}</p>
              )}

              <PopoverPanel
                isOpen={isDatePickerOpen}
                anchorRef={dateButtonRef}
                panelRef={datePopoverRef}
                ariaLabel="Choose booking date"
                align="left"
                width={260}
              >
                <Calendar
                  embedded
                  currentMonth={datePickerMonth}
                  selectedDate={bookingDate}
                  onMonthChange={setDatePickerMonth}
                  onSelectDate={(date) => {
                    setBookingDate(date);
                    clearFieldError("date");
                    setIsDatePickerOpen(false);
                  }}
                />
              </PopoverPanel>
            </div>

            {/* Start Time + live computed end time */}
            <div className="space-y-1 min-w-0">
              <label
                htmlFor="edit-booking-time"
                className="block text-sm font-medium"
              >
                Time
              </label>

              <div className="flex items-center gap-2">
                <input
                  ref={timeRef}
                  id="edit-booking-time"
                  type="time"
                  value={startTime}
                  aria-invalid={Boolean(fieldErrors.time)}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    clearFieldError("time");
                  }}
                  className={`input-field px-3! flex-1 min-w-0 text-base sm:text-sm appearance-none ${
                    fieldErrors.time ? "input-field-error" : ""
                  }`}
                />
                {hasValidEndTime && (
                  <span className="text-sm text-muted tabular-nums whitespace-nowrap shrink-0">
                    – {formatTime(endTime)}
                  </span>
                )}
              </div>

              {fieldErrors.time && (
                <p className="text-xs text-danger">{fieldErrors.time}</p>
              )}
            </div>
          </div>

          {/* Soft Schedule & Conflict Warnings */}
          {warnings.length > 0 && (
            <div className="rounded-lg bg-warning-subtle border border-warning-border px-3.5 py-2.5 text-xs text-warning space-y-1">
              <p className="font-medium flex items-center gap-1.5">
                <LuTriangleAlert size={14} className="shrink-0" />
                Heads up
              </p>
              <ul className="list-disc list-inside space-y-0.5">
                {warnings.map((warning, idx) => (
                  <li key={idx}>{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Services Grouped Multi-Select */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-dark">Services</span>
            <span className="text-xs text-muted tabular-nums">
              {selectedServices.length} selected
            </span>
          </div>

          <div className="rounded-xl border border-border-default divide-y divide-border-subtle overflow-hidden bg-light">
            {selectableServices.map((item) => {
              const checked = selectedServices.some((s) => s.id === item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggleService(item)}
                  aria-pressed={checked}
                  className={`w-full text-left px-3.5 py-2.5 text-sm flex items-center justify-between gap-3 cursor-pointer transition ${
                    checked
                      ? "bg-surface-subtle"
                      : "bg-light hover:bg-hover-subtle"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${
                        checked
                          ? "bg-dark text-light border-dark"
                          : "border-border-hover bg-light"
                      }`}
                    >
                      {checked && <LuCheck size={11} />}
                    </span>
                    <span
                      className={`truncate ${
                        checked
                          ? "font-medium text-dark"
                          : "text-secondary"
                      }`}
                    >
                      {item.name}
                    </span>
                  </span>
                  <span className="text-xs text-muted shrink-0 tabular-nums">
                    {formatDuration(item.duration)} · ₱{item.price}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <FormTextarea
          id="edit-booking-notes"
          label="Notes"
          optional
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add a note for this booking..."
        />

        {error && <p className="text-sm text-danger">{error}</p>}
      </ModalBody>

      <ModalFooter>
        <div className="min-w-0">
          <p className="text-base font-semibold tracking-tight text-dark tabular-nums leading-tight">
            ₱{totalPrice}
          </p>
          <p className="text-xs text-muted tabular-nums">
            {totalDuration > 0 ? formatDuration(totalDuration) : "No services"}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="btn-outline text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !isDirty}
            className="btn-primary text-sm"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </ModalFooter>
    </form>
  );
}
