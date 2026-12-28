export type BookingWindowOption = {
  value: number | null;
  label: string;
};

export const DEFAULT_MAX_ADVANCE_DAYS = 30;

export const BOOKING_WINDOW_OPTIONS: readonly BookingWindowOption[] = [
  { value: 7, label: "1 week" },
  { value: 14, label: "2 weeks" },
  { value: 30, label: "1 month" },
  { value: 60, label: "2 months" },
  { value: 90, label: "3 months" },
  { value: null, label: "No limit" },
];
