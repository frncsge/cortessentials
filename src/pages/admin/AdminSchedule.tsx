import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Calendar from "../../components/Calendar";
import DayScheduleCard, {
  type DateOverridePayload,
} from "../../components/DayScheduleCard";
import ScheduleDateToolbar from "../../components/ScheduleDateToolbar";
import SegmentedTabs from "../../components/SegmentedTabs";
import WeeklyHoursCard from "../../components/WeeklyHoursCard";
import BlockedTimesCard, {
  type BlockedTimePayload,
} from "../../components/BlockedTimesCard";
import { useCalendar } from "../../hooks/useCalendar";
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
} from "../../types/scheduleType";

type MonthScheduleData = {
  dateOverrides: DateOverride[];
  blockedTimes: BlockedTime[];
};

type ScheduleTab = "calendar" | "weekly";

const SCHEDULE_TABS = [
  { value: "calendar", label: "Calendar" },
  { value: "weekly", label: "Weekly schedule" },
] as const;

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
  const {
    currentMonth,
    selectedDate,
    setCurrentMonth,
    setSelectedDate,
    jumpToDate,
  } = useCalendar();
  const calendarMonthKey = getMonthKey(currentMonth);
  const selectedMonthKey = selectedDate.slice(0, 7);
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

  const handleTabChange = (nextTab: ScheduleTab) => {
    setActiveTab(nextTab);
    if (nextTab !== "calendar") {
      setIsMobileCalendarOpen(false);
    }
  };

  const handleStepDay = (delta: number) => {
    const [year, month, day] = selectedDate.split("-").map(Number);
    jumpToDate(toDateString(new Date(year, month - 1, day + delta)));
  };

  const handleJumpToday = () => {
    if (
      selectedDate === todayStr &&
      calendarMonthKey === todayStr.slice(0, 7)
    ) {
      setTimelineShakeKey((prev) => prev + 1);
    } else {
      jumpToDate(todayStr);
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

    if (!error && data) {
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="admin-heading">Schedule</h1>
        <SegmentedTabs
          ariaLabel="Schedule view"
          options={SCHEDULE_TABS}
          value={activeTab}
          onChange={handleTabChange}
        />
      </div>

      {activeTab === "calendar" ? (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Desktop sticky inline calendar */}
          <div className="hidden lg:block lg:sticky lg:top-10">
            <Calendar
              currentMonth={currentMonth}
              selectedDate={selectedDate}
              onMonthChange={setCurrentMonth}
              onSelectDate={setSelectedDate}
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
              onSelectDate={setSelectedDate}
              onMonthChange={setCurrentMonth}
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
        <div className="max-w-2xl">
          <WeeklyHoursCard
            weeklyHours={weeklyHours}
            loading={loadingWeekly}
            onSave={handleSaveWeeklyHours}
          />
        </div>
      )}
    </div>
  );
}
