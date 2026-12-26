import { useQuery, useQueryClient } from "@tanstack/react-query";
import Calendar from "../../components/Calendar";
import SelectedDateCard from "../../components/SelectedDateCard";
import WeeklyHoursCard from "../../components/WeeklyHoursCard";
import DateOverrideCard, {
  type DateOverridePayload,
} from "../../components/DateOverrideCard";
import BlockedTimesCard, {
  type BlockedTimePayload,
} from "../../components/BlockedTimesCard";
import { useCalendar } from "../../hooks/useCalendar";
import { supabase } from "../../lib/supabase";
import {
  formatDisplayDate,
  getMonthKey,
  getMonthRange,
  toDateString,
} from "../../utils/date";
import { formatTime } from "../../utils/time";
import type {
  WeeklyHour,
  DateOverride,
  BlockedTime,
} from "../../types/scheduleType";

type MonthScheduleData = {
  dateOverrides: DateOverride[];
  blockedTimes: BlockedTime[];
};

const WEEKLY_HOURS_QUERY_KEY = ["admin", "weekly_hours"] as const;

export default function AdminSchedule() {
  const queryClient = useQueryClient();
  const { currentMonth, selectedDate, setSelectedDate, handleMonthChange } =
    useCalendar();
  const monthKey = getMonthKey(currentMonth);
  const monthScheduleKey = ["admin", "schedule", monthKey] as const;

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

  // Fetch & cache date overrides and blocked times per month
  const { data: monthSchedule, isLoading: loading } = useQuery({
    queryKey: monthScheduleKey,
    queryFn: async (): Promise<MonthScheduleData> => {
      const { firstDay, lastDay } = getMonthRange(currentMonth);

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
    },
    staleTime: 1000 * 60 * 5,
  });

  const dateOverrides = monthSchedule?.dateOverrides ?? [];
  const blockedTimes = monthSchedule?.blockedTimes ?? [];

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
      queryClient.setQueryData<MonthScheduleData>(monthScheduleKey, (prev) => ({
        dateOverrides: [
          ...(prev?.dateOverrides ?? []).filter(
            (o) => o.override_date !== selectedDate,
          ),
          data,
        ],
        blockedTimes: prev?.blockedTimes ?? [],
      }));
    }
  };

  const handleResetOverride = async () => {
    const { error } = await supabase
      .from("date_overrides")
      .delete()
      .eq("override_date", selectedDate);

    if (!error) {
      queryClient.setQueryData<MonthScheduleData>(monthScheduleKey, (prev) => ({
        dateOverrides: (prev?.dateOverrides ?? []).filter(
          (o) => o.override_date !== selectedDate,
        ),
        blockedTimes: prev?.blockedTimes ?? [],
      }));
    }
  };

  const handleAddBlockedTime = async (payload: BlockedTimePayload) => {
    const { data, error } = await supabase
      .from("blocked_times")
      .insert({ block_date: selectedDate, ...payload })
      .select()
      .single();

    if (!error && data) {
      queryClient.setQueryData<MonthScheduleData>(monthScheduleKey, (prev) => ({
        dateOverrides: prev?.dateOverrides ?? [],
        blockedTimes: [...(prev?.blockedTimes ?? []), data].sort((a, b) =>
          a.start_time.localeCompare(b.start_time),
        ),
      }));
    }
  };

  const handleDeleteBlockedTime = async (id: string) => {
    const { error } = await supabase
      .from("blocked_times")
      .delete()
      .eq("id", id);

    if (!error) {
      queryClient.setQueryData<MonthScheduleData>(monthScheduleKey, (prev) => ({
        dateOverrides: prev?.dateOverrides ?? [],
        blockedTimes: (prev?.blockedTimes ?? []).filter((b) => b.id !== id),
      }));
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
  const selectedOverride = dateOverrides.find(
    (o) => o.override_date === selectedDate,
  );
  const selectedBlockedTimes = blockedTimes.filter(
    (b) => b.block_date === selectedDate,
  );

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
    ...dateOverrides.map((o) => o.override_date),
    ...blockedTimes.map((b) => b.block_date),
  ]);

  const closedDates = new Set<string>();
  if (weeklyHours.length > 0) {
    const calYear = currentMonth.getFullYear();
    const calMonth = currentMonth.getMonth();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(calYear, calMonth, day);
      const dateStr = toDateString(date);
      const override = dateOverrides.find((o) => o.override_date === dateStr);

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
      <h1 className="admin-heading">Schedule</h1>

      <WeeklyHoursCard
        weeklyHours={weeklyHours}
        loading={loadingWeekly}
        onSave={handleSaveWeeklyHours}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
        <div className="space-y-3 lg:sticky lg:top-10">
          <Calendar
            currentMonth={currentMonth}
            selectedDate={selectedDate}
            onMonthChange={handleMonthChange}
            onSelectDate={setSelectedDate}
            highlightedDates={datesWithCustomSchedule}
            mutedDates={closedDates}
          />
          <SelectedDateCard
            title={formatDisplayDate(selectedDate)}
            subtitle={
              effectiveOpenTime && effectiveCloseTime
                ? `${formatTime(effectiveOpenTime)} – ${formatTime(effectiveCloseTime)}`
                : "Closed"
            }
            loading={loading || loadingWeekly}
          />
        </div>

        <section aria-label="Selected day schedule" className="space-y-4">
          <DateOverrideCard
            key={selectedDate}
            weeklyHour={selectedWeeklyHour}
            override={selectedOverride}
            loading={loading || loadingWeekly}
            onSave={handleSaveOverride}
            onReset={handleResetOverride}
          />

          {(!closedDates.has(selectedDate) ||
            selectedBlockedTimes.length > 0) && (
            <BlockedTimesCard
              key={`blocks-${selectedDate}`}
              blockedTimes={selectedBlockedTimes}
              openTime={effectiveOpenTime}
              closeTime={effectiveCloseTime}
              loading={loading}
              onAdd={handleAddBlockedTime}
              onDelete={handleDeleteBlockedTime}
            />
          )}
        </section>
      </div>
    </div>
  );
}
