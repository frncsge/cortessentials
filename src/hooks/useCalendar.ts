import { useCallback, useState } from "react";

export function useCalendar() {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const handleMonthChange = useCallback((newMonth: Date) => {
    setCurrentMonth(newMonth);
  }, []);

  const jumpToDate = useCallback((dateStr: string) => {
    const [y, m] = dateStr.split("-").map(Number);
    setCurrentMonth(new Date(y, m - 1, 1));
    setSelectedDate(dateStr);
  }, []);

  return {
    currentMonth,
    selectedDate,
    setCurrentMonth,
    handleMonthChange,
    setSelectedDate,
    jumpToDate,
  };
}
