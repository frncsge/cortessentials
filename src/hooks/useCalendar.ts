import { useState } from "react";
import { toDateString } from "../utils/date";

export function useCalendar() {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(() => toDateString(today));

  const handleMonthChange = (newMonth: Date) => {
    setCurrentMonth(newMonth);

    const isCurrentRealMonth =
      newMonth.getFullYear() === today.getFullYear() &&
      newMonth.getMonth() === today.getMonth();

    setSelectedDate(
      isCurrentRealMonth ? toDateString(today) : toDateString(newMonth),
    );
  };

  const jumpToDate = (dateStr: string) => {
    const [y, m] = dateStr.split("-").map(Number);
    setCurrentMonth(new Date(y, m - 1, 1));
    setSelectedDate(dateStr);
  };

  return {
    currentMonth,
    selectedDate,
    setCurrentMonth,
    handleMonthChange,
    setSelectedDate,
    jumpToDate,
  };
}
