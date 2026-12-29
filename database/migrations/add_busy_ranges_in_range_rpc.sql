-- Batched public busy-ranges RPC for duration-aware calendar availability & auto-jump.
-- Returns only (busy_date, start_time, end_time) with zero client PII and clamps queries
-- to [Manila today - 1, start + 120 days] to prevent historical scraping or unbounded scans.

create or replace function public.get_busy_ranges_in_range(
  start_date date,
  end_date date
)
returns table (busy_date date, start_time time, end_time time)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_min_date date := (now() at time zone 'Asia/Manila')::date - 1;
  v_start date;
  v_end date;
begin
  v_start := greatest(start_date, v_min_date);
  v_end := least(end_date, v_start + 120);

  if v_end < v_start then
    return;
  end if;

  return query
    select b.booking_date as busy_date, b.start_time, b.end_time
    from public.bookings b
    where b.booking_date between v_start and v_end
      and b.status = 'confirmed'
    union all
    select bt.block_date as busy_date, bt.start_time, bt.end_time
    from public.blocked_times bt
    where bt.block_date between v_start and v_end;
end;
$$;

grant execute on function public.get_busy_ranges_in_range(date, date) to anon, authenticated;
