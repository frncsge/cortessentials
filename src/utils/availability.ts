import type { DateOverride, WeeklyHour } from "../types/scheduleType";
import { addDays, toDateString } from "./date";
import { generateAvailableSlots, type BusyRange } from "./time";

export type DayHours = {
  isClosed: boolean;
  openTime: string | null;
  closeTime: string | null;
};

function getDayOfWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).getDay();
}

export function resolveDayHours(
  dateStr: string,
  weeklyMap: ReadonlyMap<number, WeeklyHour>,
  overrideMap: ReadonlyMap<string, DateOverride>,
): DayHours {
  const override = overrideMap.get(dateStr);
  if (override) {
    return {
      isClosed: override.is_closed,
      openTime: override.is_closed ? null : override.start_time,
      closeTime: override.is_closed ? null : override.end_time,
    };
  }

  const weekly = weeklyMap.get(getDayOfWeek(dateStr));
  if (!weekly || !weekly.is_open) {
    return { isClosed: true, openTime: null, closeTime: null };
  }

  return {
    isClosed: false,
    openTime: weekly.start_time,
    closeTime: weekly.end_time,
  };
}

type DayAvailabilityParams = {
  dateStr: string;
  durationMinutes: number;
  weeklyMap: ReadonlyMap<number, WeeklyHour>;
  overrideMap: ReadonlyMap<string, DateOverride>;
  busyByDate: ReadonlyMap<string, BusyRange[]>;
  todayStr: string;
  maxBookableDate: string | null;
};

export function getAvailableSlotsForDate({
  dateStr,
  durationMinutes,
  weeklyMap,
  overrideMap,
  busyByDate,
  todayStr,
  maxBookableDate,
}: DayAvailabilityParams): string[] {
  if (durationMinutes <= 0) return [];
  if (dateStr < todayStr) return [];
  if (maxBookableDate !== null && dateStr > maxBookableDate) return [];

  const { isClosed, openTime, closeTime } = resolveDayHours(
    dateStr,
    weeklyMap,
    overrideMap,
  );
  if (isClosed || !openTime || !closeTime) return [];

  return generateAvailableSlots({
    openTime,
    closeTime,
    durationMinutes,
    busyRanges: busyByDate.get(dateStr) ?? [],
    isToday: dateStr === todayStr,
  });
}

type RangeSearchParams = {
  startDate: string;
  endDate: string;
  durationMinutes: number;
  weeklyMap: ReadonlyMap<number, WeeklyHour>;
  overrideMap: ReadonlyMap<string, DateOverride>;
  busyByDate: ReadonlyMap<string, BusyRange[]>;
  todayStr: string;
  maxBookableDate: string | null;
};

export function findFirstAvailableDate({
  startDate,
  endDate,
  durationMinutes,
  weeklyMap,
  overrideMap,
  busyByDate,
  todayStr,
  maxBookableDate,
}: RangeSearchParams): string | null {
  if (durationMinutes <= 0) return null;

  const effectiveStart = startDate < todayStr ? todayStr : startDate;
  const effectiveEnd =
    maxBookableDate !== null && endDate > maxBookableDate
      ? maxBookableDate
      : endDate;

  if (effectiveEnd < effectiveStart) return null;

  for (
    let cursor = effectiveStart;
    cursor <= effectiveEnd;
    cursor = addDays(cursor, 1)
  ) {
    const slots = getAvailableSlotsForDate({
      dateStr: cursor,
      durationMinutes,
      weeklyMap,
      overrideMap,
      busyByDate,
      todayStr,
      maxBookableDate,
    });

    if (slots.length > 0) {
      return cursor;
    }
  }

  return null;
}

type OpenDatesSearchParams = {
  startDate: string;
  endDate: string;
  durationMinutes: number;
  weeklyMap: ReadonlyMap<number, WeeklyHour>;
  overrideMap: ReadonlyMap<string, DateOverride>;
  todayStr: string;
  maxBookableDate: string | null;
  limit: number;
};

export function listCandidateOpenDates({
  startDate,
  endDate,
  durationMinutes,
  weeklyMap,
  overrideMap,
  todayStr,
  maxBookableDate,
  limit,
}: OpenDatesSearchParams): string[] {
  const effectiveStart = startDate < todayStr ? todayStr : startDate;
  const effectiveEnd =
    maxBookableDate !== null && endDate > maxBookableDate
      ? maxBookableDate
      : endDate;

  if (effectiveEnd < effectiveStart || limit <= 0) return [];

  const dates: string[] = [];

  for (
    let cursor = effectiveStart;
    cursor <= effectiveEnd && dates.length < limit;
    cursor = addDays(cursor, 1)
  ) {
    const { isClosed, openTime, closeTime } = resolveDayHours(
      cursor,
      weeklyMap,
      overrideMap,
    );
    if (isClosed || !openTime || !closeTime) continue;

    if (durationMinutes > 0) {
      const theoreticalSlots = generateAvailableSlots({
        openTime,
        closeTime,
        durationMinutes,
        busyRanges: [],
        isToday: cursor === todayStr,
      });
      if (theoreticalSlots.length === 0) continue;
    }

    dates.push(cursor);
  }

  return dates;
}

type MonthDisabledDatesParams = {
  year: number;
  month: number;
  weeklyMap: ReadonlyMap<number, WeeklyHour>;
  overrideMap: ReadonlyMap<string, DateOverride>;
  todayStr: string;
  maxBookableDate: string | null;
};

/**
 * Returns dates in the given month that cannot be clicked on the calendar:
 * past dates, dates outside the booking window, and closed days.
 * Open days with zero remaining slots remain clickable so clients can inspect them.
 */
export function getMonthDisabledDates({
  year,
  month,
  weeklyMap,
  overrideMap,
  todayStr,
  maxBookableDate,
}: MonthDisabledDatesParams): Set<string> {
  const disabledDates = new Set<string>();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = toDateString(new Date(year, month, day));
    const isPast = dateStr < todayStr;
    const isAfterMax = maxBookableDate !== null && dateStr > maxBookableDate;
    const { isClosed, openTime, closeTime } = resolveDayHours(
      dateStr,
      weeklyMap,
      overrideMap,
    );

    if (isPast || isAfterMax || isClosed || !openTime || !closeTime) {
      disabledDates.add(dateStr);
    }
  }

  return disabledDates;
}
