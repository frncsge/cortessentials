import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { Service } from "../types/serviceType";
import type { DateOverride, WeeklyHour } from "../types/scheduleType";
import { useCalendar } from "../hooks/useCalendar";
import { addDays, getMonthRange, toDateString } from "../utils/date";
import {
  generateAvailableSlots,
  timeToMinutes,
  type BusyRange,
} from "../utils/time";
import BookingServiceStep from "../components/BookingServiceStep";
import BookingDateTimeStep from "../components/BookingDateTimeStep";
import BookingDetailsStep, {
  type ClientDetailsFormValues,
  type ClientDetailsPayload,
} from "../components/BookingDetailsStep";
import BookingConfirmation from "../components/BookingConfirmation";
import BookingSummary from "../components/BookingSummary";
import BookingStepper, {
  BookingHeaderProgressBar,
} from "../components/BookingStepper";
import MobileBookingBar from "../components/MobileBookingBar";

const AUTO_JUMP_HORIZON_DAYS = 90;

function findFirstOpenDate(
  weeklyHours: WeeklyHour[],
  upcomingOverrides: DateOverride[],
  maxAdvanceDays: number | null,
): string | null {
  const overrideMap = new Map(
    upcomingOverrides.map((o) => [o.override_date, o]),
  );
  const weeklyMap = new Map(weeklyHours.map((w) => [w.day_of_week, w]));

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const searchHorizon =
    maxAdvanceDays !== null
      ? Math.min(AUTO_JUMP_HORIZON_DAYS, maxAdvanceDays)
      : AUTO_JUMP_HORIZON_DAYS;

  for (let offset = 0; offset <= searchHorizon; offset++) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
    );
    const candidateStr = toDateString(candidate);
    const override = overrideMap.get(candidateStr);
    const weekly = weeklyMap.get(candidate.getDay());

    const isDayClosed = override
      ? override.is_closed
      : weekly
        ? !weekly.is_open
        : true;

    if (isDayClosed) continue;

    if (offset === 0) {
      const closeTime = override
        ? override.end_time
        : (weekly?.end_time ?? null);
      if (!closeTime || nowMinutes >= timeToMinutes(closeTime)) {
        continue;
      }
    }

    return candidateStr;
  }

  return null;
}

export default function Book() {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  const {
    currentMonth,
    selectedDate,
    handleMonthChange,
    setSelectedDate,
    jumpToDate,
  } = useCalendar();
  const [weeklyHours, setWeeklyHours] = useState<WeeklyHour[]>([]);
  const [maxAdvanceDays, setMaxAdvanceDays] = useState<number | null>(null);
  const [dateOverrides, setDateOverrides] = useState<DateOverride[]>([]);
  const [busyRanges, setBusyRanges] = useState<BusyRange[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(true);
  const [loadingOverrides, setLoadingOverrides] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [clientDetails, setClientDetails] = useState<ClientDetailsFormValues>({
    name: "",
    phone: "",
    email: "",
    notes: "",
  });
  const [confirmedClientName, setConfirmedClientName] = useState("");

  const goToStep = (nextStep: 1 | 2 | 3 | 4) => {
    setSubmitError(null);
    setStep(nextStep);
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: nextStep === 4 ? "instant" : "smooth",
    });
  };

  // Fetch active services, weekly hours & upcoming overrides on mount, then auto-jump to first open date
  useEffect(() => {
    const fetchInitialData = async () => {
      setLoadingServices(true);
      setLoadingSchedule(true);

      const now = new Date();
      const todayStr = toDateString(now);
      const horizonStr = toDateString(
        new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + AUTO_JUMP_HORIZON_DAYS,
        ),
      );

      const [servicesRes, weeklyRes, upcomingOverridesRes, settingsRes] =
        await Promise.all([
          supabase
            .from("services")
            .select("*")
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: true }),
          supabase
            .from("weekly_hours")
            .select("*")
            .order("day_of_week", { ascending: true }),
          supabase
            .from("date_overrides")
            .select("*")
            .gte("override_date", todayStr)
            .lte("override_date", horizonStr),
          supabase
            .from("booking_settings")
            .select("max_advance_days")
            .eq("id", true)
            .maybeSingle(),
        ]);

      if (!servicesRes.error && servicesRes.data) {
        setServices(servicesRes.data);
      }

      const loadedWeekly =
        !weeklyRes.error && weeklyRes.data ? weeklyRes.data : [];
      if (loadedWeekly.length > 0) {
        setWeeklyHours(loadedWeekly);
      }

      const loadedMaxAdvanceDays =
        !settingsRes.error && settingsRes.data
          ? settingsRes.data.max_advance_days
          : null;
      setMaxAdvanceDays(loadedMaxAdvanceDays);

      const upcomingOverrides =
        !upcomingOverridesRes.error && upcomingOverridesRes.data
          ? upcomingOverridesRes.data
          : [];

      const firstOpenDate = findFirstOpenDate(
        loadedWeekly,
        upcomingOverrides,
        loadedMaxAdvanceDays,
      );
      if (firstOpenDate) {
        jumpToDate(firstOpenDate);
      }

      setLoadingServices(false);
      setLoadingSchedule(false);
    };

    fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch date overrides for the visible month
  useEffect(() => {
    const fetchOverrides = async () => {
      setLoadingOverrides(true);
      const { firstDay, lastDay } = getMonthRange(currentMonth);

      const { data, error } = await supabase
        .from("date_overrides")
        .select("*")
        .gte("override_date", firstDay)
        .lte("override_date", lastDay);

      if (!error && data) {
        setDateOverrides(data);
      }
      setLoadingOverrides(false);
    };

    fetchOverrides();
  }, [currentMonth]);

  // Compute closed dates in the visible month (for Calendar disabledDates)
  const closedDates = new Set<string>();
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month, day);
    const dateStr = toDateString(dateObj);
    const override = dateOverrides.find((o) => o.override_date === dateStr);
    const weekly = weeklyHours.find((w) => w.day_of_week === dateObj.getDay());

    const isDayClosed = override
      ? override.is_closed
      : weekly
        ? !weekly.is_open
        : false;

    if (isDayClosed) {
      closedDates.add(dateStr);
    }
  }

  const today = new Date();
  const todayStr = toDateString(today);
  const maxBookableDate =
    maxAdvanceDays !== null ? addDays(todayStr, maxAdvanceDays) : null;
  const isCurrentRealMonth =
    year === today.getFullYear() && month === today.getMonth();
  const startDayForMonth = isCurrentRealMonth ? today.getDate() : 1;

  const canGoPrevMonth =
    year > today.getFullYear() ||
    (year === today.getFullYear() && month > today.getMonth());
  const maxYear = maxBookableDate ? Number(maxBookableDate.slice(0, 4)) : null;
  const maxMonth = maxBookableDate
    ? Number(maxBookableDate.slice(5, 7)) - 1
    : null;
  const canGoNextMonth =
    maxYear === null ||
    maxMonth === null ||
    year < maxYear ||
    (year === maxYear && month < maxMonth);
  const canBrowseOtherMonths = canGoPrevMonth || canGoNextMonth;

  let hasOpenDateInMonth = false;
  for (let day = startDayForMonth; day <= daysInMonth; day++) {
    const candidate = toDateString(new Date(year, month, day));
    if (maxBookableDate !== null && candidate > maxBookableDate) {
      break;
    }
    if (!closedDates.has(candidate)) {
      hasOpenDateInMonth = true;
      break;
    }
  }

  // Auto-select the first open date in the visible month if the current selection is closed, past, or beyond the window
  useEffect(() => {
    if (loadingSchedule || loadingOverrides) return;

    const now = new Date();
    const currentTodayStr = toDateString(now);
    const isInvalidSelection =
      selectedDate < currentTodayStr ||
      (maxBookableDate !== null && selectedDate > maxBookableDate) ||
      closedDates.has(selectedDate);

    if (!isInvalidSelection) return;

    const isCurrentMonth =
      year === now.getFullYear() && month === now.getMonth();
    const startDay = isCurrentMonth ? now.getDate() : 1;

    for (let day = startDay; day <= daysInMonth; day++) {
      const candidate = toDateString(new Date(year, month, day));
      if (maxBookableDate !== null && candidate > maxBookableDate) {
        break;
      }
      if (!closedDates.has(candidate)) {
        setSelectedDate(candidate);
        setSelectedTime(null);
        break;
      }
    }
  }, [
    loadingSchedule,
    loadingOverrides,
    currentMonth,
    selectedDate,
    maxBookableDate,
    weeklyHours,
    dateOverrides,
  ]);

  // Determine open/close hours for the selected date
  const [selYear, selMonth, selDay] = selectedDate.split("-").map(Number);
  const selectedDayOfWeek = new Date(selYear, selMonth - 1, selDay).getDay();
  const selectedOverride = dateOverrides.find(
    (o) => o.override_date === selectedDate,
  );
  const selectedWeekly = weeklyHours.find(
    (w) => w.day_of_week === selectedDayOfWeek,
  );

  const isSelectedDateClosed = selectedOverride
    ? selectedOverride.is_closed
    : selectedWeekly
      ? !selectedWeekly.is_open
      : true;
  const isSelectedDateOutOfWindow =
    maxBookableDate !== null && selectedDate > maxBookableDate;

  const openTime = selectedOverride
    ? selectedOverride.start_time
    : (selectedWeekly?.start_time ?? null);
  const closeTime = selectedOverride
    ? selectedOverride.end_time
    : (selectedWeekly?.end_time ?? null);

  // Fetch busy ranges whenever the selected date changes (on Step 2+)
  useEffect(() => {
    if (step < 2) return;

    const fetchBusyRanges = async () => {
      if (isSelectedDateClosed || isSelectedDateOutOfWindow) {
        setBusyRanges([]);
        return;
      }

      setLoadingSlots(true);
      const { data, error } = await supabase.rpc("get_busy_ranges", {
        target_date: selectedDate,
      });

      if (!error && data) {
        setBusyRanges(data);
      } else {
        setBusyRanges([]);
      }
      setLoadingSlots(false);
    };

    fetchBusyRanges();
  }, [step, selectedDate, isSelectedDateClosed, isSelectedDateOutOfWindow]);

  const handleToggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setSelectedTime(null);
  };

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const handleCalendarMonthChange = (nextMonth: Date) => {
    handleMonthChange(nextMonth);
    setSelectedTime(null);
  };

  const selectedServices = services.filter((s) =>
    selectedServiceIds.includes(s.id),
  );
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.duration_minutes,
    0,
  );

  const isToday = selectedDate === todayStr;
  const availableSlots =
    !isSelectedDateClosed && !isSelectedDateOutOfWindow && openTime && closeTime
      ? generateAvailableSlots({
          openTime,
          closeTime,
          durationMinutes: totalDuration,
          busyRanges,
          isToday,
        })
      : [];

  const handleConfirmBooking = async (
    details: ClientDetailsPayload,
    turnstileToken: string,
  ) => {
    if (!selectedTime || selectedServices.length === 0) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnstileToken,
          booking_date: selectedDate,
          start_time: selectedTime,
          service_ids: selectedServices.map((s) => s.id),
          client_name: details.client_name,
          client_phone: details.client_phone,
          client_email: details.client_email,
          notes: details.notes,
        }),
      });

      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        const message =
          result.error ||
          "Something went wrong while saving your booking. Please try again.";

        // Refresh busy ranges if the slot became unavailable
        if (
          message.includes("just booked") ||
          message.includes("unavailable")
        ) {
          const { data: latestBusy } = await supabase.rpc("get_busy_ranges", {
            target_date: selectedDate,
          });
          if (latestBusy) setBusyRanges(latestBusy);
          setSelectedTime(null);
        }

        setTurnstileResetKey((prev) => prev + 1);
        setSubmitError(message);
        return;
      }

      queryClient.invalidateQueries({ queryKey: ["admin", "bookings"] });
      setConfirmedClientName(details.client_name);
      goToStep(4);
    } catch {
      setTurnstileResetKey((prev) => prev + 1);
      setSubmitError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setSelectedServiceIds([]);
    setSelectedTime(null);
    setClientDetails({ name: "", phone: "", email: "", notes: "" });
    setConfirmedClientName("");
    goToStep(1);
  };

  return (
    <div
      className={`min-h-svh bg-canvas ${
        step === 1 || step === 2 ? "pb-28 lg:pb-12" : "pb-12"
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b surface">
        <div className="max-w-7xl mx-auto px-page h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-display text-subheading tracking-tight text-dark shrink-0"
          >
            CORTEssentials
          </Link>

          {step !== 4 && (
            <BookingStepper currentStep={step} onStepSelect={goToStep} />
          )}
        </div>

        {step !== 4 && <BookingHeaderProgressBar currentStep={step} />}
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-page py-6 sm:py-8">
        {step === 4 && selectedTime ? (
          <BookingConfirmation
            clientName={confirmedClientName}
            selectedServices={selectedServices}
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            onBookAnother={handleBookAnother}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
              <div>
                {step === 1 && (
                  <BookingServiceStep
                    services={services}
                    selectedIds={selectedServiceIds}
                    loading={loadingServices}
                    onToggle={handleToggleService}
                  />
                )}

                {step === 2 && (
                  <BookingDateTimeStep
                    currentMonth={currentMonth}
                    selectedDate={selectedDate}
                    todayStr={todayStr}
                    maxDate={maxBookableDate}
                    onMonthChange={handleCalendarMonthChange}
                    onSelectDate={handleSelectDate}
                    disabledDates={closedDates}
                    availableSlots={availableSlots}
                    selectedTime={selectedTime}
                    onSelectTime={setSelectedTime}
                    loadingSchedule={loadingSchedule || loadingOverrides}
                    loadingSlots={loadingSlots}
                    isClosed={isSelectedDateClosed}
                    isOutOfWindow={isSelectedDateOutOfWindow}
                    hasOpenDateInMonth={hasOpenDateInMonth}
                    canBrowseOtherMonths={canBrowseOtherMonths}
                    totalDuration={totalDuration}
                    onBack={() => goToStep(1)}
                  />
                )}

                {step === 3 && selectedTime && (
                  <BookingDetailsStep
                    values={clientDetails}
                    onChange={setClientDetails}
                    selectedServices={selectedServices}
                    selectedDate={selectedDate}
                    selectedTime={selectedTime}
                    totalPrice={totalPrice}
                    submitting={submitting}
                    submitError={submitError}
                    turnstileResetKey={turnstileResetKey}
                    onSubmit={handleConfirmBooking}
                    onBack={() => goToStep(2)}
                  />
                )}
              </div>

              {/* Desktop Sticky Summary */}
              <aside className="hidden lg:block lg:sticky lg:top-24">
                <BookingSummary
                  selectedServices={selectedServices}
                  selectedDate={step >= 2 ? selectedDate : null}
                  selectedTime={step >= 2 ? selectedTime : null}
                  ctaLabel={
                    step === 1
                      ? "Continue to Date & Time →"
                      : step === 2
                        ? "Continue to Details →"
                        : undefined
                  }
                  onCtaClick={() => goToStep(step === 1 ? 2 : 3)}
                  ctaDisabled={
                    step === 1
                      ? selectedServices.length === 0
                      : !selectedDate || !selectedTime
                  }
                />
              </aside>
            </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Bar */}
      {(step === 1 || step === 2) && (
        <MobileBookingBar
          step={step}
          totalPrice={totalPrice}
          totalDuration={totalDuration}
          serviceCount={selectedServices.length}
          selectedDate={selectedDate}
          selectedTime={selectedTime}
          disabled={
            step === 1
              ? selectedServices.length === 0
              : !selectedDate || !selectedTime
          }
          onContinue={() => goToStep(step === 1 ? 2 : 3)}
        />
      )}
    </div>
  );
}
