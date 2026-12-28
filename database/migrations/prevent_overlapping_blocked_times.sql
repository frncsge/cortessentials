-- Prevent overlapping blocked_times on the same date while allowing
-- adjacent / back-to-back windows (e.g. 13:00–13:30 and 13:30–14:00)
-- via half-open [start, end) timestamp ranges.
--
-- Optional pre-check (run first if you suspect existing overlapping rows):
--   select a.id, b.id, a.block_date, a.start_time, a.end_time, b.start_time, b.end_time
--   from public.blocked_times a
--   join public.blocked_times b
--     on a.block_date = b.block_date
--    and a.id < b.id
--    and a.start_time < b.end_time
--    and a.end_time > b.start_time;

alter table public.blocked_times
  add constraint no_overlapping_blocked_times
  exclude using gist (
    tsrange(block_date + start_time, block_date + end_time, '[)') with &&
  );
