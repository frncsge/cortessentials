import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

export const ADMIN_SESSION_KEYS = {
  bookingsFilters: "cortessentials:admin:bookings-filters",
  scheduleCalendar: "cortessentials:admin:schedule-calendar",
} as const;

export function clearAdminSessionState(): void {
  if (typeof window === "undefined") return;

  try {
    for (const key of Object.values(ADMIN_SESSION_KEYS)) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors (e.g. restricted browsing modes)
  }
}

export function useSessionState<T>(
  key: string,
  initialValue: T | (() => T),
  validate?: (value: unknown) => value is T,
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    const resolveFallback = () =>
      typeof initialValue === "function"
        ? (initialValue as () => T)()
        : initialValue;

    if (typeof window === "undefined") {
      return resolveFallback();
    }

    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw === null) return resolveFallback();

      const parsed: unknown = JSON.parse(raw);
      if (validate && !validate(parsed)) {
        return resolveFallback();
      }
      return parsed as T;
    } catch {
      return resolveFallback();
    }
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      window.sessionStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore quota / storage access errors
    }
  }, [key, state]);

  return [state, setState];
}
