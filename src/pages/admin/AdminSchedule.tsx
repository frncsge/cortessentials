import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LuCalendar, LuClock } from "react-icons/lu";
import AdminPageHeader from "../../components/AdminPageHeader";
import BookingWindowCard from "../../components/BookingWindowCard";
import Calendar from "../../components/Calendar";
import DayScheduleCard, {
  type DateOverridePayload,
} from "../../components/DayScheduleCard";
import ScheduleDateToolbar from "../../components/ScheduleDateToolbar";
import ViewSwitcher, {
  type ViewSwitcherOption,
} from "../../components/ViewSwitcher";
import WeeklyHoursCard from "../../components/WeeklyHoursCard";
import BlockedTimesCard, {
  type BlockedTimePayload,
} from "../../components/BlockedTimesCard";
import { DEFAULT_MAX_ADVANCE_DAYS } from "../../constants/bookingWindow";
import {
  ADMIN_SESSION_KEYS,
  useSessionState,
} from "../../hooks/useSessionState";
import { supabase } from "../../lib/supabase";
import {
  getMonthKey,
  getMonthRange,
  getMonthStart,
  toDateString,
} from "../../utils/date";
import type {
  WeeklyHour,
  DateOverride,
  BlockedTime,
  BookingSettings,
} from "../../types/scheduleType";

type MonthScheduleData = {
  dateOverrides: DateOverride[];
  blockedTimes: BlockedTime[];
};

type ScheduleTab = "calendar" | "weekly";

type PersistedScheduleCalendar = {
  selectedDate: string | null;
  visibleMonth: string | null;
};

const DEFAULT_SCHEDULE_CALENDAR: PersistedScheduleCalendar = {
  selectedDate: null,
  visibleMonth: null,
};

function isValidDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function isValidMonthKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) {
    return false;
  }
  const [, month] = value.split("-").map(Number);
  return month >= 1 && month <= 12;
}

function isValidScheduleCalendar(
  value: unknown,
): value is PersistedScheduleCalendar {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;

  const hasValidDate =
    candidate.selectedDate === null ||
    isValidDateString(candidate.selectedDate);
  const hasValidMonth =
    candidate.visibleMonth === null || isValidMonthKey(candidate.visibleMonth);

  return hasValidDate && hasValidMonth;
}

const SCHEDULE_VIEWS: readonly ViewSwitcherOption<ScheduleTab>[] = [
  { value: "calendar", label: "Calendar", icon: <LuCalendar size={15} /> },
  { value: "weekly", label: "Weekly schedule", icon: <LuClock size={15} /> },
];

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const WEEKLY_HOURS_QUERY_KEY = ["admin", "weekly_hours"] as const;
const BOOKING_SETTINGS_QUERY_KEY = ["admin", "booking_settings"] as const;

async function fetchMonthSchedule(monthDate: Date): Promise<MonthScheduleData> {
  const { firstDay, lastDay } = getMonthRange(monthDate);

  const [overridesRes, blockRes] = await Promise.all([
    supabase
      .from("date_overrides")
      .select("*")
      .gte("override_date", firstDay)
      .lte("override_date", lastDay),
    supabase
      .from("blocked_times")
      .select("*")
      .gte("block_date", firstDay)
      .lte("block_date", lastDay)
      .order("start_time", { ascending: true }),
  ]);

  if (overridesRes.error) throw overridesRes.error;
  if (blockRes.error) throw blockRes.error;

  return {
    dateOverrides: overridesRes.data ?? [],
    blockedTimes: blockRes.data ?? [],
  };
}

export default function AdminSchedule() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ScheduleTab>("calendar");
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [isMobileCalendarOpen, setIsMobileCalendarOpen] = useState(false);
  const [timelineShakeKey, setTimelineShakeKey] = useState(0);
  const [todayStr] = useState(() => toDateString(new Date()));
  const [calendarState, setCalendarState] =
    useSessionState<PersistedScheduleCalendar>(
      ADMIN_SESSION_KEYS.scheduleCalendar,
      DEFAULT_SCHEDULE_CALENDAR,
      isValidScheduleCalendar,
    );
  const selectedDate = calendarState.selectedDate ?? todayStr;
  const selectedMonthKey = selectedDate.slice(0, 7);
  const calendarMonthKey = calendarState.visibleMonth ?? selectedMonthKey;
  const currentMonth = useMemo(
    () => getMonthStart(`${calendarMonthKey}-01`),
    [calendarMonthKey],
  );
  const calendarMonthScheduleKey = [
    "admin",
    "schedule",
    calendarMonthKey,
  ] as const;
  const selectedMonthScheduleKey = [
    "admin",
    "schedule",
    selectedMonthKey,
  ] as const;

  const handleSelectDate = (dateStr: string) => {
    setCalendarState({
      selectedDate: dateStr === todayStr ? null : dateStr,
      visibleMonth: null,
    });
  };

  const handleMonthChange = (nextMonth: Date) => {
    const nextMonthKey = getMonthKey(nextMonth);
    setCalendarState((prev) => {
      const activeMonthKey = (prev.selectedDate ?? todayStr).slice(0, 7);
      return {
        ...prev,
        visibleMonth: nextMonthKey === activeMonthKey ? null : nextMonthKey,
      };
    });
  };

  const handleTabChange = (nextTab: ScheduleTab) => {
    setActiveTab(nextTab);
    if (nextTab !== "calendar") {
      setIsMobileCalendarOpen(false);
    }
  };

  const handleStepDay = (delta: number) => {
    const [year, month, day] = selectedDate.split("-").map(Number);
    handleSelectDate(toDateString(new Date(year, month - 1, day + delta)));
  };

  const handleJumpToday = () => {
    if (
      selectedDate === todayStr &&
      calendarMonthKey === todayStr.slice(0, 7)
    ) {
      setTimelineShakeKey((prev) => prev + 1);
    } else {
      setCalendarState(DEFAULT_SCHEDULE_CALENDAR);
    }
  };

  // Fetch & cache weekly hours
  const { data: weeklyHours = [], isLoading: loadingWeekly } = useQuery({
    queryKey: WEEKLY_HOURS_QUERY_KEY,
    queryFn: async (): Promise<WeeklyHour[]> => {
      const { data, error } = await supabase
        .from("weekly_hours")
        .select("*")
        .order("day_of_week", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
    staleTime: 1000 * 60 * 10,
  });

  // Fetch & cache booking window setting
  const { data: bookingSettings, isLoading: loadingBookingSettings } = useQuery(
    {
      queryKey: BOOKING_SETTINGS_QUERY_KEY,
      queryFn: async (): Promise<BookingSettings | null> => {
        const { data, error } = await supabase
          .from("booking_settings")
          .select("*")
          .eq("id", true)
          .maybeSingle();

        if (error) throw error;
        return data;
      },
      staleTime: 1000 * 60 * 10,
    },
  );

  const maxAdvanceDays = bookingSettings
    ? bookingSettings.max_advance_days
    : DEFAULT_MAX_ADVANCE_DAYS;

  // Fetch & cache visible calendar month (for dots & closed-day styling)
  const { data: calendarMonthSchedule } = useQuery({
    queryKey: calendarMonthScheduleKey,
    queryFn: () => fetchMonthSchedule(currentMonth),
    staleTime: 1000 * 60 * 5,
  });

  // Fetch & cache selected date's month (deduplicated by React Query when same month)
  const { data: selectedMonthSchedule, isLoading: loadingSelectedMonth } =
    useQuery({
      queryKey: selectedMonthScheduleKey,
      queryFn: () => fetchMonthSchedule(getMonthStart(selectedDate)),
      staleTime: 1000 * 60 * 5,
    });

  const calendarOverrides = calendarMonthSchedule?.dateOverrides ?? [];
  const calendarBlockedTimes = calendarMonthSchedule?.blockedTimes ?? [];
  const selectedMonthOverrides = selectedMonthSchedule?.dateOverrides ?? [];
  const selectedMonthBlockedTimes = selectedMonthSchedule?.blockedTimes ?? [];

  const handleSaveWeeklyHours = async (updated: WeeklyHour[]) => {
    const { error } = await supabase
      .from("weekly_hours")
      .upsert(updated, { onConflict: "day_of_week" });

    if (!error) {
      queryClient.setQueryData<WeeklyHour[]>(WEEKLY_HOURS_QUERY_KEY, updated);
    }
  };

  const handleSaveBookingWindow = async (nextDays: number | null) => {
    const { data, error } = await supabase
      .from("booking_settings")
      .upsert(
        {
          id: true,
          max_advance_days: nextDays,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      )
      .select()
      .single();

    if (error) {
      throw new Error(error.message || "Failed to save booking window.");
    }

    if (data) {
      queryClient.setQueryData<BookingSettings>(
        BOOKING_SETTINGS_QUERY_KEY,
        data,
      );
    }
  };

  const handleSaveOverride = async (payload: DateOverridePayload) => {
    const { data, error } = await supabase
      .from("date_overrides")
      .upsert(
        { override_date: selectedDate, ...payload },
        { onConflict: "override_date" },
      )
      .select()
      .single();

    if (!error && data) {
      queryClient.setQueryData<MonthScheduleData>(
        selectedMonthScheduleKey,
        (prev) => ({
          dateOverrides: [
            ...(prev?.dateOverrides ?? []).filter(
              (o) => o.override_date !== selectedDate,
            ),
            data,
          ],
          blockedTimes: prev?.blockedTimes ?? [],
        }),
      );
    }
  };

  const handleResetOverride = async () => {
    const { error } = await supabase
      .from("date_overrides")
      .delete()
      .eq("override_date", selectedDate);

    if (!error) {
      queryClient.setQueryData<MonthScheduleData>(
        selectedMonthScheduleKey,
        (prev) => ({
          dateOverrides: (prev?.dateOverrides ?? []).filter(
            (o) => o.override_date !== selectedDate,
          ),
          blockedTimes: prev?.blockedTimes ?? [],
        }),
      );
    }
  };

  const handleAddBlockedTime = async (payload: BlockedTimePayload) => {
    const { data, error } = await supabase
      .from("blocked_times")
      .insert({ block_date: selectedDate, ...payload })
      .select()
      .single();

    if (error) {
      if (error.code === "23P01") {
        queryClient.invalidateQueries({
          queryKey: selectedMonthScheduleKey,
        });
        throw new Error(
          "This time range overlaps with an existing break.",
        );
      }
      throw new Error(error.message || "Failed to add break.");
    }

    if (data) {
      queryClient.setQueryData<MonthScheduleData>(
        selectedMonthScheduleKey,
        (prev) => ({
          dateOverrides: prev?.dateOverrides ?? [],
          blockedTimes: [...(prev?.blockedTimes ?? []), data].sort((a, b) =>
            a.start_time.localeCompare(b.start_time),
          ),
        }),
      );
    }
  };

  const handleDeleteBlockedTime = async (id: string) => {
    const { error } = await supabase
      .from("blocked_times")
      .delete()
      .eq("id", id);

    if (!error) {
      queryClient.setQueryData<MonthScheduleData>(
        selectedMonthScheduleKey,
        (prev) => ({
          dateOverrides: prev?.dateOverrides ?? [],
          blockedTimes: (prev?.blockedTimes ?? []).filter((b) => b.id !== id),
        }),
      );
    }
  };

  const [selectedYear, selectedMonth, selectedDay] = selectedDate
    .split("-")
    .map(Number);
  const selectedDayOfWeek = new Date(
    selectedYear,
    selectedMonth - 1,
    selectedDay,
  ).getDay();
  const selectedWeeklyHour = weeklyHours.find(
    (w) => w.day_of_week === selectedDayOfWeek,
  );
  const selectedOverride = selectedMonthOverrides.find(
    (o) => o.override_date === selectedDate,
  );
  const selectedBlockedTimes = selectedMonthBlockedTimes.filter(
    (b) => b.block_date === selectedDate,
  );
  const resolvedActiveBlockId = selectedBlockedTimes.some(
    (b) => b.id === activeBlockId,
  )
    ? activeBlockId
    : null;

  const effectiveOpenTime = selectedOverride
    ? selectedOverride.is_closed
      ? null
      : (selectedOverride.start_time?.slice(0, 5) ?? null)
    : selectedWeeklyHour?.is_open
      ? (selectedWeeklyHour.start_time?.slice(0, 5) ?? null)
      : null;

  const effectiveCloseTime = selectedOverride
    ? selectedOverride.is_closed
      ? null
      : (selectedOverride.end_time?.slice(0, 5) ?? null)
    : selectedWeeklyHour?.is_open
      ? (selectedWeeklyHour.end_time?.slice(0, 5) ?? null)
      : null;

  const datesWithCustomSchedule = new Set([
    ...calendarOverrides.map((o) => o.override_date),
    ...calendarBlockedTimes.map((b) => b.block_date),
  ]);

  const closedDates = new Set<string>();
  if (weeklyHours.length > 0) {
    const calYear = currentMonth.getFullYear();
    const calMonth = currentMonth.getMonth();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(calYear, calMonth, day);
      const dateStr = toDateString(date);
      const override = calendarOverrides.find(
        (o) => o.override_date === dateStr,
      );

      const isClosed = override
        ? override.is_closed
        : !weeklyHours.find((w) => w.day_of_week === date.getDay())?.is_open;

      if (isClosed) {
        closedDates.add(dateStr);
      }
    }
  }

  return (
    <div className="max-w-6xl space-y-6">
      <AdminPageHeader>
        <h1 className="admin-heading">Schedule</h1>
        <span
          aria-hidden="true"
          className="text-xl md:text-2xl text-separator select-none"
        >
          ·
        </span>
        <ViewSwitcher
          ariaLabel="Schedule view"
          options={SCHEDULE_VIEWS}
          value={activeTab}
          onChange={handleTabChange}
        />
      </AdminPageHeader>

      {activeTab === "calendar" ? (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Desktop sticky inline calendar */}
          <div className="hidden lg:block lg:sticky lg:top-10">
            <Calendar
              currentMonth={currentMonth}
              selectedDate={selectedDate}
              onMonthChange={handleMonthChange}
              onSelectDate={handleSelectDate}
              highlightedDates={datesWithCustomSchedule}
              mutedDates={closedDates}
            />
          </div>

          <section aria-label="Selected day schedule" className="space-y-4">
            <ScheduleDateToolbar
              selectedDate={selectedDate}
              todayStr={todayStr}
              currentMonth={currentMonth}
              highlightedDates={datesWithCustomSchedule}
              mutedDates={closedDates}
              isCalendarOpen={isMobileCalendarOpen}
              onCalendarOpenChange={setIsMobileCalendarOpen}
              onSelectDate={handleSelectDate}
              onMonthChange={handleMonthChange}
              onStepDay={handleStepDay}
              onJumpToday={handleJumpToday}
            />

            <DayScheduleCard
              key={selectedDate}
              selectedDate={selectedDate}
              isToday={selectedDate === todayStr}
              weekdayName={WEEKDAY_NAMES[selectedDayOfWeek]}
              weeklyHour={selectedWeeklyHour}
              override={selectedOverride}
              blockedTimes={selectedBlockedTimes}
              activeBlockId={resolvedActiveBlockId}
              onActiveBlockChange={setActiveBlockId}
              shakeKey={timelineShakeKey}
              loading={loadingSelectedMonth || loadingWeekly}
              onSave={handleSaveOverride}
              onReset={handleResetOverride}
            />

            {((effectiveOpenTime && effectiveCloseTime) ||
              selectedBlockedTimes.length > 0) && (
              <BlockedTimesCard
                key={`blocks-${selectedDate}`}
                selectedDate={selectedDate}
                blockedTimes={selectedBlockedTimes}
                openTime={effectiveOpenTime}
                closeTime={effectiveCloseTime}
                activeBlockId={resolvedActiveBlockId}
                onActiveBlockChange={setActiveBlockId}
                loading={loadingSelectedMonth}
                onAdd={handleAddBlockedTime}
                onDelete={handleDeleteBlockedTime}
              />
            )}
          </section>
        </div>
      ) : (
        <div className="max-w-2xl space-y-6">
          <WeeklyHoursCard
            weeklyHours={weeklyHours}
            loading={loadingWeekly}
            onSave={handleSaveWeeklyHours}
          />

          <BookingWindowCard
            maxAdvanceDays={maxAdvanceDays}
            todayStr={todayStr}
            loading={loadingBookingSettings}
            onSave={handleSaveBookingWindow}
          />
        </div>
      )}
    </div>
  );
}
