import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchActiveServices,
  fetchBusyRangesForDate,
  fetchBusyRangesInRange,
  fetchDateOverrides,
  fetchMaxAdvanceDays,
  fetchWeeklyHours,
  type BusyRangeRow,
} from "../services/bookingService";
import type { DateOverride, WeeklyHour } from "../types/scheduleType";
import type { Service } from "../types/serviceType";
import {
  findFirstAvailableDate,
  getAvailableSlotsForDate,
  getMonthDisabledDates,
  listCandidateOpenDates,
  resolveDayHours,
} from "../utils/availability";
import { addDays, getMonthKey, getMonthRange, toDateString } from "../utils/date";
import type { BusyRange } from "../utils/time";

const AUTO_JUMP_HORIZON_DAYS = 89;
const MAX_RANGE_RPC_SPAN_DAYS = 120;
const FALLBACK_PROBE_LIMIT = 14;
const FALLBACK_BATCH_SIZE = 5;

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

type UseBookingAvailabilityParams = {
  step: 1 | 2 | 3 | 4;
  previousStep: 1 | 2 | 3 | 4;
  step2SyncNonce: number;
  currentMonth: Date;
  selectedDate: string | null;
  selectedTime: string | null;
  selectedServiceIds: string[];
  hasManualDateSelection: boolean;
  jumpToDate: (dateStr: string) => void;
  setSelectedDate: (date: string | null) => void;
  onClearSelectedTime: () => void;
};

export function useBookingAvailability({
  step,
  previousStep,
  step2SyncNonce,
  currentMonth,
  selectedDate,
  selectedTime,
  selectedServiceIds,
  hasManualDateSelection,
  jumpToDate,
  setSelectedDate,
  onClearSelectedTime,
}: UseBookingAvailabilityParams) {
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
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

  const rangeRpcSupportedRef = useRef<boolean | null>(null);
  const lastHandledStep2SyncRef = useRef(0);
  const previousStepRef = useRef(previousStep);
  const hasManualDateSelectionRef = useRef(hasManualDateSelection);
  const selectedDateRef = useRef<string | null>(selectedDate);
  const selectedTimeRef = useRef<string | null>(selectedTime);
  const busyByDateRef = useRef(busyByDate);
  const overridesByDateRef = useRef(overridesByDate);
  const onClearSelectedTimeRef = useRef(onClearSelectedTime);

  useEffect(() => {
    previousStepRef.current = previousStep;
    hasManualDateSelectionRef.current = hasManualDateSelection;
    selectedDateRef.current = selectedDate;
    selectedTimeRef.current = selectedTime;
    busyByDateRef.current = busyByDate;
    overridesByDateRef.current = overridesByDate;
    onClearSelectedTimeRef.current = onClearSelectedTime;
  }, [
    previousStep,
    hasManualDateSelection,
    selectedDate,
    selectedTime,
    busyByDate,
    overridesByDate,
    onClearSelectedTime,
  ]);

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

  const maxBookableDate =
    maxAdvanceDays !== null ? addDays(todayStr, maxAdvanceDays) : null;

  const weeklyMap = useMemo(
    () => new Map(weeklyHours.map((w) => [w.day_of_week, w])),
    [weeklyHours],
  );

  // Prefetch services, weekly hours, booking window, overrides, and range busy windows on mount
  useEffect(() => {
    let cancelled = false;

    const loadInitialData = async () => {
      setLoadingServices(true);
      setLoadingInitialSchedule(true);

      const currentToday = toDateString(new Date());
      const defaultFetchEnd = computeInitialFetchEnd(currentToday, null);

      const [
        loadedServices,
        loadedWeekly,
        upcomingOverrides,
        loadedMaxAdvanceDays,
        rangeBusyResult,
      ] = await Promise.all([
        fetchActiveServices(),
        fetchWeeklyHours(),
        fetchDateOverrides(currentToday, defaultFetchEnd),
        fetchMaxAdvanceDays(),
        fetchBusyRangesInRange(currentToday, defaultFetchEnd),
      ]);

      if (cancelled) return;

      if (loadedServices) {
        setServices(loadedServices);
      }

      if (loadedWeekly && loadedWeekly.length > 0) {
        setWeeklyHours(loadedWeekly);
      }

      setMaxAdvanceDays(loadedMaxAdvanceDays);

      const effectiveHorizonEnd = computeInitialFetchEnd(
        currentToday,
        loadedMaxAdvanceDays,
      );
      setHorizonEndStr(effectiveHorizonEnd);

      const initialOverridesMap = mergeOverridesWindow(
        new Map(),
        currentToday,
        effectiveHorizonEnd,
        upcomingOverrides ?? [],
      );
      setOverridesByDate(initialOverridesMap);
      overridesByDateRef.current = initialOverridesMap;

      const coveredMonths = collectMonthKeys(currentToday, effectiveHorizonEnd);
      setLoadedOverrideMonths(coveredMonths);

      if (rangeBusyResult.status === "ok") {
        rangeRpcSupportedRef.current = true;
        setRangeRpcSupported(true);
        const initialBusyMap = mergeBusyWindow(
          new Map(),
          currentToday,
          effectiveHorizonEnd,
          rangeBusyResult.data,
        );
        setBusyByDate(initialBusyMap);
        busyByDateRef.current = initialBusyMap;
        setLoadedBusyMonths(new Set(coveredMonths));
      } else if (rangeBusyResult.status === "unsupported") {
        rangeRpcSupportedRef.current = false;
        setRangeRpcSupported(false);
      }

      setLoadingServices(false);
      setLoadingInitialSchedule(false);
    };

    void loadInitialData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch busy ranges for [startDate, endDate] via range RPC, or probe fallback via get_busy_ranges
  const fetchOrProbeAvailability = useCallback(
    async (
      startDate: string,
      endDate: string,
      durationMinutes: number,
      overrideMap: ReadonlyMap<string, DateOverride>,
      currentMaxBookable: string | null,
    ): Promise<Map<string, BusyRange[]> | null> => {
      if (rangeRpcSupportedRef.current !== false) {
        const result = await fetchBusyRangesInRange(startDate, endDate);

        if (result.status === "ok") {
          rangeRpcSupportedRef.current = true;
          setRangeRpcSupported(true);
          const merged = mergeBusyWindow(
            busyByDateRef.current,
            startDate,
            endDate,
            result.data,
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

        if (result.status === "error") {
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
          batch.map((dateStr) => fetchBusyRangesForDate(dateStr)),
        );

        let foundAvailableInBatch = false;
        batch.forEach((dateStr, idx) => {
          const ranges = results[idx] ?? [];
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

  // Sync Step 2 availability & auto-jump to earliest fitting date/month on Step 2 entry
  useEffect(() => {
    if (step !== 2 || loadingInitialSchedule || totalDuration <= 0) return;
    if (step2SyncNonce === lastHandledStep2SyncRef.current) return;

    lastHandledStep2SyncRef.current = step2SyncNonce;
    const cameFromStep = previousStepRef.current;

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
            onClearSelectedTimeRef.current();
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
        onClearSelectedTimeRef.current();
      } else {
        setSelectedDate(null);
        onClearSelectedTimeRef.current();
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

    void syncAvailability();

    return () => {
      cancelled = true;
    };
  }, [
    step,
    step2SyncNonce,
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

  // Lazily load overrides & busy ranges if the user navigates outside the initial horizon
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
            const data = await fetchDateOverrides(firstDay, lastDay);
            if (!cancelled && data) {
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
            const result = await fetchBusyRangesInRange(
              effectiveStart,
              effectiveEnd,
            );
            if (!cancelled && result.status === "ok") {
              const merged = mergeBusyWindow(
                busyByDateRef.current,
                effectiveStart,
                effectiveEnd,
                result.data,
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

    void loadMonth();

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

  // Pre-migration fallback: fetch busy ranges on demand when clicking an uncached date
  useEffect(() => {
    if (step !== 2 || !selectedDate) return;
    if (busyByDate.has(selectedDate)) return;
    if (rangeRpcSupported === true) return;

    let cancelled = false;
    const fetchSingleDay = async () => {
      setLoadingSingleDaySlots(true);
      const ranges = (await fetchBusyRangesForDate(selectedDate)) ?? [];

      if (cancelled) return;

      const merged = new Map(busyByDateRef.current);
      merged.set(selectedDate, ranges);
      busyByDateRef.current = merged;
      setBusyByDate(merged);
      setLoadingSingleDaySlots(false);
    };

    void fetchSingleDay();

    return () => {
      cancelled = true;
    };
  }, [step, selectedDate, busyByDate, rangeRpcSupported]);

  const refreshDateBusyRanges = useCallback(async (dateStr: string) => {
    const latestBusy = await fetchBusyRangesForDate(dateStr);
    if (!latestBusy) return;

    const merged = new Map(busyByDateRef.current);
    merged.set(dateStr, latestBusy);
    busyByDateRef.current = merged;
    setBusyByDate(merged);
  }, []);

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

  return {
    services,
    selectedServices,
    totalPrice,
    totalDuration,
    loadingServices,
    maxBookableDate,
    disabledDates,
    selectedDayHours,
    isSelectedDateOutOfWindow,
    availableSlots,
    loadingCalendar,
    loadingSingleDaySlots,
    noOpeningsAnywhere,
    refreshDateBusyRanges,
  };
}
