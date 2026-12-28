export type WeeklyHour = {
  id: string;
  day_of_week: number;
  is_open: boolean;
  start_time: string | null;
  end_time: string | null;
};

export type DateOverride = {
  id: string;
  override_date: string;
  is_closed: boolean;
  start_time: string | null;
  end_time: string | null;
};

export type BlockedTime = {
  id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  reason: string | null;
};

export type BookingSettings = {
  id: boolean;
  max_advance_days: number | null;
  updated_at: string;
};
