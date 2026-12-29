import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { Service } from "../types/serviceType";
import type { DateOverride, WeeklyHour } from "../types/scheduleType";
import { useCalendar } from "../hooks/useCalendar";
import {
  addDays,
  getMonthKey,
  getMonthRange,
  toDateString,
} from "../utils/date";
import { type BusyRange } from "../utils/time";
import {
  findFirstAvailableDate,
  getAvailableSlotsForDate,
  getMonthDisabledDates,
  listCandidateOpenDates,
  resolveDayHours,
} from "../utils/availability";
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

const AUTO_JUMP_HORIZON_DAYS = 89;
const MAX_RANGE_RPC_SPAN_DAYS = 120;
const FALLBACK_PROBE_LIMIT = 14;
const FALLBACK_BATCH_SIZE = 5;

type BusyRangeRow = {
  busy_date: string;
  start_time: string;
  end_time: string;
};

function isMissingRangeRpcError(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) return false;
  if (error.code === "PGRST202" || error.code === "42883") return true;
  const message = (error.message ?? "").toLowerCase();
  return (
    message.includes("get_busy_ranges_in_range") &&
    (message.includes("function") || message.includes("schema cache"))
  );
}

function mergeBusyWindow(
  prev: Map<string, BusyRange[]>,
  startDate: string,
  endDate: string,
  rows: BusyRangeRow[],
): Map<string, BusyRange[]> {
  const next = new Map(prev);
  for (let d = startDate; d <= endDate; d = addDays(d, 1)) {
    next.set(d, []);
  }
  for (const row of rows) {
    const existing = next.get(row.busy_date);
    if (existing) {
      existing.push({ start_time: row.start_time, end_time: row.end_time });
    } else {
      next.set(row.busy_date, [
        { start_time: row.start_time, end_time: row.end_time },
      ]);
    }
  }
  return next;
}

function mergeOverridesWindow(
  prev: Map<string, DateOverride>,
  startDate: string,
  endDate: string,
  rows: DateOverride[],
): Map<string, DateOverride> {
  const next = new Map(prev);
  for (let d = startDate; d <= endDate; d = addDays(d, 1)) {
    next.delete(d);
  }
  for (const row of rows) {
    next.set(row.override_date, row);
  }
  return next;
}

function computeInitialFetchEnd(
  todayStr: string,
  maxAdvanceDays: number | null,
): string {
  const maxBookable =
    maxAdvanceDays !== null ? addDays(todayStr, maxAdvanceDays) : null;
  const horizonBase = addDays(todayStr, AUTO_JUMP_HORIZON_DAYS);
  const [hYear, hMonth] = horizonBase.split("-").map(Number);
  const monthEnd = toDateString(new Date(hYear, hMonth, 0));
  const rpcLimit = addDays(todayStr, MAX_RANGE_RPC_SPAN_DAYS);
  const defaultEnd = monthEnd <= rpcLimit ? monthEnd : rpcLimit;

  if (maxBookable !== null && maxBookable < defaultEnd) {
    return maxBookable;
  }
  return defaultEnd;
}

function collectMonthKeys(startDate: string, endDate: string): Set<string> {
  const keys = new Set<string>();
  const [startYear, startMonth] = startDate.split("-").map(Number);
  const [endYear, endMonth] = endDate.split("-").map(Number);

  let y = startYear;
  let m = startMonth;
  while (y < endYear || (y === endYear && m <= endMonth)) {
    keys.add(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return keys;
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
  const [overridesByDate, setOverridesByDate] = useState<
    Map<string, DateOverride>
  >(() => new Map());
  const [busyByDate, setBusyByDate] = useState<Map<string, BusyRange[]>>(
    () => new Map(),
  );
  const [loadedOverrideMonths, setLoadedOverrideMonths] = useState<Set<string>>(
    () => new Set(),
  );
  const [loadedBusyMonths, setLoadedBusyMonths] = useState<Set<string>>(
    () => new Set(),
  );
  const [todayStr] = useState(() => toDateString(new Date()));
  const [horizonEndStr, setHorizonEndStr] = useState<string>(() =>
    computeInitialFetchEnd(todayStr, null),
  );
  const [rangeRpcSupported, setRangeRpcSupported] = useState<boolean | null>(
    null,
  );

  const [loadingInitialSchedule, setLoadingInitialSchedule] = useState(true);
  const [loadingStep2Availability, setLoadingStep2Availability] =
    useState(false);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [loadingSingleDaySlots, setLoadingSingleDaySlots] = useState(false);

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
  const [confirmedDate, setConfirmedDate] = useState<string | null>(null);

  // Mutable refs for race-free async Step 2 synchronization & fallback tracking
  const rangeRpcSupportedRef = useRef<boolean | null>(null);
  const hasManualDateSelectionRef = useRef(false);
  const prevStepRef = useRef<1 | 2 | 3 | 4>(1);
  const pendingStep2SyncRef = useRef(false);
  const selectedDateRef = useRef<string | null>(selectedDate);
  const selectedTimeRef = useRef(selectedTime);
  const busyByDateRef = useRef(busyByDate);
  const overridesByDateRef = useRef(overridesByDate);

  useEffect(() => {
    selectedDateRef.current = selectedDate;
    selectedTimeRef.current = selectedTime;
    busyByDateRef.current = busyByDate;
    overridesByDateRef.current = overridesByDate;
  }, [selectedDate, selectedTime, busyByDate, overridesByDate]);

  const maxBookableDate =
    maxAdvanceDays !== null ? addDays(todayStr, maxAdvanceDays) : null;

  const weeklyMap = useMemo(
    () => new Map(weeklyHours.map((w) => [w.day_of_week, w])),
    [weeklyHours],
  );

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds],
  );
  const totalPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.price, 0),
    [selectedServices],
  );
  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.duration_minutes, 0),
    [selectedServices],
  );

  const goToStep = (nextStep: 1 | 2 | 3 | 4) => {
    setSubmitError(null);
    prevStepRef.current = step;
    if (nextStep === 2) {
      pendingStep2SyncRef.current = true;
    }
    setStep(nextStep);
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: nextStep === 4 ? "instant" : "smooth",
    });
  };

  // Prefetch services, weekly hours, booking window, overrides, and range busy windows on mount
  useEffect(() => {
    let cancelled = false;

    const fetchInitialData = async () => {
      setLoadingServices(true);
      setLoadingInitialSchedule(true);

      const currentToday = toDateString(new Date());
      const defaultFetchEnd = computeInitialFetchEnd(currentToday, null);

      const [
        servicesRes,
        weeklyRes,
        upcomingOverridesRes,
        settingsRes,
        rangeBusyRes,
      ] = await Promise.all([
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
          .gte("override_date", currentToday)
          .lte("override_date", defaultFetchEnd),
        supabase
          .from("booking_settings")
          .select("max_advance_days")
          .eq("id", true)
          .maybeSingle(),
        supabase.rpc("get_busy_ranges_in_range", {
          start_date: currentToday,
          end_date: defaultFetchEnd,
        }),
      ]);

      if (cancelled) return;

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

      const effectiveHorizonEnd = computeInitialFetchEnd(
        currentToday,
        loadedMaxAdvanceDays,
      );
      setHorizonEndStr(effectiveHorizonEnd);

      const upcomingOverrides =
        !upcomingOverridesRes.error && upcomingOverridesRes.data
          ? upcomingOverridesRes.data
          : [];
      const initialOverridesMap = mergeOverridesWindow(
        new Map(),
        currentToday,
        effectiveHorizonEnd,
        upcomingOverrides,
      );
      setOverridesByDate(initialOverridesMap);
      overridesByDateRef.current = initialOverridesMap;

      const coveredMonths = collectMonthKeys(currentToday, effectiveHorizonEnd);
      setLoadedOverrideMonths(coveredMonths);

      if (!rangeBusyRes.error && rangeBusyRes.data) {
        rangeRpcSupportedRef.current = true;
        setRangeRpcSupported(true);
        const initialBusyMap = mergeBusyWindow(
          new Map(),
          currentToday,
          effectiveHorizonEnd,
          rangeBusyRes.data as BusyRangeRow[],
        );
        setBusyByDate(initialBusyMap);
        busyByDateRef.current = initialBusyMap;
        setLoadedBusyMonths(new Set(coveredMonths));
      } else if (isMissingRangeRpcError(rangeBusyRes.error)) {
        rangeRpcSupportedRef.current = false;
        setRangeRpcSupported(false);
      }

      setLoadingServices(false);
      setLoadingInitialSchedule(false);
    };

    fetchInitialData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch busy ranges for [startDate, endDate] via range RPC, or gracefully probe fallback via get_busy_ranges
  const fetchOrProbeAvailability = useCallback(
    async (
      startDate: string,
      endDate: string,
      durationMinutes: number,
      overrideMap: ReadonlyMap<string, DateOverride>,
      currentMaxBookable: string | null,
    ): Promise<Map<string, BusyRange[]> | null> => {
      if (rangeRpcSupportedRef.current !== false) {
        const { data, error } = await supabase.rpc("get_busy_ranges_in_range", {
          start_date: startDate,
          end_date: endDate,
        });

        if (!error && data) {
          rangeRpcSupportedRef.current = true;
          setRangeRpcSupported(true);
          const merged = mergeBusyWindow(
            busyByDateRef.current,
            startDate,
            endDate,
            data as BusyRangeRow[],
          );
          busyByDateRef.current = merged;
          setBusyByDate(merged);
          setLoadedBusyMonths((prev) => {
            const next = new Set(prev);
            for (const key of collectMonthKeys(startDate, endDate)) {
              next.add(key);
            }
            return next;
          });
          return merged;
        }

        if (!isMissingRangeRpcError(error)) {
          return null;
        }
        rangeRpcSupportedRef.current = false;
        setRangeRpcSupported(false);
      }

      // Pre-migration fallback: probe upcoming open dates in small batches using get_busy_ranges(target_date)
      const candidates = listCandidateOpenDates({
        startDate,
        endDate,
        durationMinutes,
        weeklyMap,
        overrideMap,
        todayStr,
        maxBookableDate: currentMaxBookable,
        limit: FALLBACK_PROBE_LIMIT,
      });

      const merged = new Map(busyByDateRef.current);

      for (let i = 0; i < candidates.length; i += FALLBACK_BATCH_SIZE) {
        const batch = candidates.slice(i, i + FALLBACK_BATCH_SIZE);
        const results = await Promise.all(
          batch.map((dateStr) =>
            supabase.rpc("get_busy_ranges", { target_date: dateStr }),
          ),
        );

        let foundAvailableInBatch = false;
        batch.forEach((dateStr, idx) => {
          const res = results[idx];
          const ranges =
            !res.error && res.data ? (res.data as BusyRange[]) : [];
          merged.set(dateStr, ranges);

          if (!foundAvailableInBatch && durationMinutes > 0) {
            const slots = getAvailableSlotsForDate({
              dateStr,
              durationMinutes,
              weeklyMap,
              overrideMap,
              busyByDate: merged,
              todayStr,
              maxBookableDate: currentMaxBookable,
            });
            if (slots.length > 0) {
              foundAvailableInBatch = true;
            }
          }
        });

        if (foundAvailableInBatch) break;
      }

      busyByDateRef.current = merged;
      setBusyByDate(merged);
      return merged;
    },
    [weeklyMap, todayStr],
  );

  // Sync Step 2 availability & auto-jump to earliest fitting date/month on Step 2 entry (never on < / > month browse)
  useEffect(() => {
    if (step !== 2 || loadingInitialSchedule || totalDuration <= 0) return;
    if (!pendingStep2SyncRef.current) return;

    const cameFromStep = prevStepRef.current;
    pendingStep2SyncRef.current = false;

    const pickOrJump = (
      currentBusyMap: Map<string, BusyRange[]>,
      currentOverrideMap: Map<string, DateOverride>,
      isBackgroundRefresh: boolean,
    ) => {
      const activeDate = selectedDateRef.current;
      const activeTime = selectedTimeRef.current;
      const keepPreferred =
        isBackgroundRefresh ||
        cameFromStep === 3 ||
        hasManualDateSelectionRef.current;

      if (keepPreferred && activeDate) {
        const currentSlots = getAvailableSlotsForDate({
          dateStr: activeDate,
          durationMinutes: totalDuration,
          weeklyMap,
          overrideMap: currentOverrideMap,
          busyByDate: currentBusyMap,
          todayStr,
          maxBookableDate,
        });

        if (currentSlots.length > 0) {
          if (!isBackgroundRefresh) {
            jumpToDate(activeDate);
          }
          if (activeTime && !currentSlots.includes(activeTime)) {
            setSelectedTime(null);
          }
          return;
        }
      }

      const firstAvailable = findFirstAvailableDate({
        startDate: todayStr,
        endDate: horizonEndStr,
        durationMinutes: totalDuration,
        weeklyMap,
        overrideMap: currentOverrideMap,
        busyByDate: currentBusyMap,
        todayStr,
        maxBookableDate,
      });

      if (firstAvailable) {
        jumpToDate(firstAvailable);
        setSelectedTime(null);
      } else {
        setSelectedDate(null);
        setSelectedTime(null);
      }
    };

    const hadPrefetchedRange = rangeRpcSupportedRef.current === true;
    if (hadPrefetchedRange) {
      pickOrJump(busyByDateRef.current, overridesByDateRef.current, false);
    }

    let cancelled = false;
    const syncAvailability = async () => {
      if (!hadPrefetchedRange) {
        setLoadingStep2Availability(true);
      }

      const freshBusy = await fetchOrProbeAvailability(
        todayStr,
        horizonEndStr,
        totalDuration,
        overridesByDateRef.current,
        maxBookableDate,
      );

      if (cancelled) return;

      if (freshBusy) {
        pickOrJump(freshBusy, overridesByDateRef.current, hadPrefetchedRange);
      }

      if (!hadPrefetchedRange) {
        setLoadingStep2Availability(false);
      }
    };

    syncAvailability();

    return () => {
      cancelled = true;
    };
  }, [
    step,
    loadingInitialSchedule,
    totalDuration,
    weeklyMap,
    todayStr,
    maxBookableDate,
    horizonEndStr,
    jumpToDate,
    setSelectedDate,
    fetchOrProbeAvailability,
  ]);

  // Lazily load overrides & busy ranges if the user navigates to a month outside the initial horizon
  const visibleMonthKey = getMonthKey(currentMonth);
  const needsOverridesForMonth = !loadedOverrideMonths.has(visibleMonthKey);
  const needsRangeBusyForMonth =
    rangeRpcSupported === true && !loadedBusyMonths.has(visibleMonthKey);

  useEffect(() => {
    if (step !== 2 || loadingInitialSchedule) return;
    if (!needsOverridesForMonth && !needsRangeBusyForMonth) return;

    let cancelled = false;
    const { firstDay, lastDay } = getMonthRange(currentMonth);
    const effectiveStart = firstDay < todayStr ? todayStr : firstDay;
    const effectiveEnd =
      maxBookableDate !== null && lastDay > maxBookableDate
        ? maxBookableDate
        : lastDay;

    const loadMonth = async () => {
      setLoadingMonth(true);

      const tasks: Promise<void>[] = [];

      if (needsOverridesForMonth) {
        tasks.push(
          (async () => {
            const { data, error } = await supabase
              .from("date_overrides")
              .select("*")
              .gte("override_date", firstDay)
              .lte("override_date", lastDay);

            if (!cancelled && !error && data) {
              const merged = mergeOverridesWindow(
                overridesByDateRef.current,
                firstDay,
                lastDay,
                data,
              );
              overridesByDateRef.current = merged;
              setOverridesByDate(merged);
              setLoadedOverrideMonths((prev) => {
                const next = new Set(prev);
                next.add(visibleMonthKey);
                return next;
              });
            }
          })(),
        );
      }

      if (needsRangeBusyForMonth && effectiveStart <= effectiveEnd) {
        tasks.push(
          (async () => {
            const { data, error } = await supabase.rpc(
              "get_busy_ranges_in_range",
              {
                start_date: effectiveStart,
                end_date: effectiveEnd,
              },
            );

            if (!cancelled && !error && data) {
              const merged = mergeBusyWindow(
                busyByDateRef.current,
                effectiveStart,
                effectiveEnd,
                data as BusyRangeRow[],
              );
              busyByDateRef.current = merged;
              setBusyByDate(merged);
              setLoadedBusyMonths((prev) => {
                const next = new Set(prev);
                next.add(visibleMonthKey);
                return next;
              });
            }
          })(),
        );
      }

      await Promise.all(tasks);
      if (!cancelled) {
        setLoadingMonth(false);
      }
    };

    loadMonth();

    return () => {
      cancelled = true;
    };
  }, [
    step,
    loadingInitialSchedule,
    currentMonth,
    visibleMonthKey,
    needsOverridesForMonth,
    needsRangeBusyForMonth,
    todayStr,
    maxBookableDate,
  ]);

  // Only past, out-of-window, and closed dates are disabled; open-but-full dates stay clickable
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const disabledDates = useMemo(
    () =>
      getMonthDisabledDates({
        year,
        month,
        weeklyMap,
        overrideMap: overridesByDate,
        todayStr,
        maxBookableDate,
      }),
    [year, month, weeklyMap, overridesByDate, todayStr, maxBookableDate],
  );

  // In pre-migration fallback mode, fetch busy ranges on demand when clicking an uncached date
  useEffect(() => {
    if (step !== 2 || !selectedDate) return;
    if (busyByDate.has(selectedDate)) return;
    if (rangeRpcSupported === true) return;

    let cancelled = false;
    const fetchSingleDay = async () => {
      setLoadingSingleDaySlots(true);
      const { data, error } = await supabase.rpc("get_busy_ranges", {
        target_date: selectedDate,
      });

      if (cancelled) return;

      const ranges = !error && data ? (data as BusyRange[]) : [];
      const merged = new Map(busyByDateRef.current);
      merged.set(selectedDate, ranges);
      busyByDateRef.current = merged;
      setBusyByDate(merged);
      setLoadingSingleDaySlots(false);
    };

    fetchSingleDay();

    return () => {
      cancelled = true;
    };
  }, [step, selectedDate, busyByDate, rangeRpcSupported]);

  // Compute slots and status for the active date
  const selectedDayHours = useMemo(() => {
    if (!selectedDate) {
      return { isClosed: false, openTime: null, closeTime: null };
    }
    return resolveDayHours(selectedDate, weeklyMap, overridesByDate);
  }, [selectedDate, weeklyMap, overridesByDate]);

  const isSelectedDateOutOfWindow =
    selectedDate !== null &&
    maxBookableDate !== null &&
    selectedDate > maxBookableDate;

  const availableSlots = useMemo(() => {
    if (!selectedDate) return [];
    return getAvailableSlotsForDate({
      dateStr: selectedDate,
      durationMinutes: totalDuration,
      weeklyMap,
      overrideMap: overridesByDate,
      busyByDate,
      todayStr,
      maxBookableDate,
    });
  }, [
    selectedDate,
    totalDuration,
    weeklyMap,
    overridesByDate,
    busyByDate,
    todayStr,
    maxBookableDate,
  ]);

  const earliestAvailableInHorizon = useMemo(() => {
    if (loadingInitialSchedule || totalDuration <= 0) return null;
    return findFirstAvailableDate({
      startDate: todayStr,
      endDate: horizonEndStr,
      durationMinutes: totalDuration,
      weeklyMap,
      overrideMap: overridesByDate,
      busyByDate,
      todayStr,
      maxBookableDate,
    });
  }, [
    loadingInitialSchedule,
    totalDuration,
    todayStr,
    horizonEndStr,
    weeklyMap,
    overridesByDate,
    busyByDate,
    maxBookableDate,
  ]);

  const loadingCalendar =
    loadingInitialSchedule || loadingStep2Availability || loadingMonth;
  const noOpeningsAnywhere =
    !loadingCalendar &&
    !loadingSingleDaySlots &&
    totalDuration > 0 &&
    earliestAvailableInHorizon === null;

  const handleToggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setSelectedTime(null);
  };

  const handleSelectDate = (date: string) => {
    hasManualDateSelectionRef.current = true;
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const handleConfirmBooking = async (
    details: ClientDetailsPayload,
    turnstileToken: string,
  ) => {
    if (!selectedTime || !selectedDate || selectedServices.length === 0) return;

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

        // Refresh busy ranges for the conflicted date if the slot became unavailable
        if (
          message.includes("just booked") ||
          message.includes("unavailable")
        ) {
          const { data: latestBusy } = await supabase.rpc("get_busy_ranges", {
            target_date: selectedDate,
          });
          if (latestBusy) {
            const merged = new Map(busyByDateRef.current);
            merged.set(selectedDate, latestBusy as BusyRange[]);
            busyByDateRef.current = merged;
            setBusyByDate(merged);
          }
          setSelectedTime(null);
        }

        setTurnstileResetKey((prev) => prev + 1);
        setSubmitError(message);
        return;
      }

      queryClient.invalidateQueries({ queryKey: ["admin", "bookings"] });
      setConfirmedClientName(details.client_name);
      setConfirmedDate(selectedDate);
      goToStep(4);
    } catch {
      setTurnstileResetKey((prev) => prev + 1);
      setSubmitError(
        "Network error. Please check your connection and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setSelectedServiceIds([]);
    setSelectedDate(null);
    setSelectedTime(null);
    hasManualDateSelectionRef.current = false;
    setClientDetails({ name: "", phone: "", email: "", notes: "" });
    setConfirmedClientName("");
    setConfirmedDate(null);
    goToStep(1);
  };

  const finalConfirmedDate = confirmedDate ?? selectedDate;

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
      <main className="max-w-5xl mx-auto px-page py-6 sm:py-8">
        {step === 4 && selectedTime && finalConfirmedDate ? (
          <BookingConfirmation
            clientName={confirmedClientName}
            selectedServices={selectedServices}
            selectedDate={finalConfirmedDate}
            selectedTime={selectedTime}
            onBookAnother={handleBookAnother}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_var(--width-booking-sidebar)] gap-6 lg:gap-8 items-start">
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
                  maxDate={maxBookableDate}
                  onMonthChange={handleMonthChange}
                  onSelectDate={handleSelectDate}
                  disabledDates={disabledDates}
                  availableSlots={availableSlots}
                  selectedTime={selectedTime}
                  onSelectTime={setSelectedTime}
                  loadingCalendar={loadingCalendar}
                  loadingSlots={loadingSingleDaySlots}
                  isClosed={selectedDayHours.isClosed}
                  isOutOfWindow={isSelectedDateOutOfWindow}
                  noOpeningsAnywhere={noOpeningsAnywhere}
                  totalDuration={totalDuration}
                  onBack={() => goToStep(1)}
                />
              )}

              {step === 3 && selectedTime && selectedDate && (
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
                size="sm"
                selectedServices={selectedServices}
                selectedDate={step >= 2 ? selectedDate : null}
                selectedTime={step >= 2 ? selectedTime : null}
                ctaLabel={
                  step === 1
                    ? "Continue to Date & Time →"
                    : step === 2
                      ? selectedTime
                        ? "Continue to Details →"
                        : "Select a time to continue"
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
          selectedDate={step === 2 ? selectedDate : null}
          selectedTime={step === 2 ? selectedTime : null}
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
