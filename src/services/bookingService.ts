import { supabase } from "../lib/supabase";
import type { DateOverride, WeeklyHour } from "../types/scheduleType";
import type { Service } from "../types/serviceType";
import type { BusyRange } from "../utils/time";

export type BusyRangeRow = {
  busy_date: string;
  start_time: string;
  end_time: string;
};

export type BusyRangesInRangeResult =
  | { status: "ok"; data: BusyRangeRow[] }
  | { status: "unsupported" }
  | { status: "error" };

export type CreateBookingRequest = {
  turnstileToken: string;
  booking_date: string;
  start_time: string;
  service_ids: string[];
  client_name: string;
  client_phone: string;
  client_email: string;
  notes: string | null;
};

export type CreateBookingResult =
  | { ok: true }
  | { ok: false; error: string; isSlotConflict: boolean };

const DEFAULT_BOOKING_ERROR =
  "Something went wrong while saving your booking. Please try again.";

export function getTurnstileSiteKey(): string {
  if (import.meta.env.DEV && import.meta.env.VITE_SKIP_TURNSTILE === "true") {
    return "";
  }
  return import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "";
}

export function isMissingRangeRpcError(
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

export async function fetchActiveServices(): Promise<Service[] | null> {
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  return !error && data ? data : null;
}

export async function fetchWeeklyHours(): Promise<WeeklyHour[] | null> {
  const { data, error } = await supabase
    .from("weekly_hours")
    .select("*")
    .order("day_of_week", { ascending: true });

  return !error && data ? data : null;
}

export async function fetchMaxAdvanceDays(): Promise<number | null> {
  const { data, error } = await supabase
    .from("booking_settings")
    .select("max_advance_days")
    .eq("id", true)
    .maybeSingle();

  return !error && data ? data.max_advance_days : null;
}

export async function fetchDateOverrides(
  startDate: string,
  endDate: string,
): Promise<DateOverride[] | null> {
  const { data, error } = await supabase
    .from("date_overrides")
    .select("*")
    .gte("override_date", startDate)
    .lte("override_date", endDate);

  return !error && data ? data : null;
}

export async function fetchBusyRangesInRange(
  startDate: string,
  endDate: string,
): Promise<BusyRangesInRangeResult> {
  const { data, error } = await supabase.rpc("get_busy_ranges_in_range", {
    start_date: startDate,
    end_date: endDate,
  });

  if (!error && data) {
    return { status: "ok", data: data as BusyRangeRow[] };
  }

  if (isMissingRangeRpcError(error)) {
    return { status: "unsupported" };
  }

  return { status: "error" };
}

export async function fetchBusyRangesForDate(
  targetDate: string,
): Promise<BusyRange[] | null> {
  const { data, error } = await supabase.rpc("get_busy_ranges", {
    target_date: targetDate,
  });

  return !error && data ? (data as BusyRange[]) : null;
}

export async function createBooking(
  payload: CreateBookingRequest,
): Promise<CreateBookingResult> {
  const response = await fetch("/api/book", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const result = (await response.json().catch(() => ({}))) as {
    error?: string;
  };

  if (!response.ok) {
    const error = result.error || DEFAULT_BOOKING_ERROR;
    const isSlotConflict =
      error.includes("just booked") || error.includes("unavailable");
    return { ok: false, error, isSlotConflict };
  }

  return { ok: true };
}
