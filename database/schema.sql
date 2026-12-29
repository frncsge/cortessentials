-- 1. SERVICES
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  duration_minutes int not null check (duration_minutes > 0),
  price numeric(10, 2) not null check (price >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 2. WEEKLY HOURS (Repeating Rules: 0 = Sunday, 6 = Saturday)
create table public.weekly_hours (
  id uuid primary key default gen_random_uuid(),
  day_of_week int not null unique check (day_of_week between 0 and 6),
  is_open boolean not null default false,
  start_time time,
  end_time time,
  constraint valid_weekly_range check (
    (is_open = false) or (start_time is not null and end_time is not null and end_time > start_time)
  )
);

-- Pre-seed all 7 days (closed by default so your friend just toggles days on)
insert into public.weekly_hours (day_of_week, is_open, start_time, end_time) values
  (0, false, '09:00', '17:00'),
  (1, false, '09:00', '17:00'),
  (2, false, '09:00', '17:00'),
  (3, false, '09:00', '17:00'),
  (4, false, '09:00', '17:00'),
  (5, false, '09:00', '17:00'),
  (6, false, '09:00', '17:00');

-- 3. DATE OVERRIDES (Custom hours or closed day for a specific date)
create table public.date_overrides (
  id uuid primary key default gen_random_uuid(),
  override_date date not null unique,
  is_closed boolean not null default false,
  start_time time,
  end_time time,
  created_at timestamptz not null default now(),
  constraint valid_override_range check (
    (is_closed = true) or (start_time is not null and end_time is not null and end_time > start_time)
  )
);

-- 4. BLOCKED TIMES (Unavailable windows inside an open day)
create table public.blocked_times (
  id uuid primary key default gen_random_uuid(),
  block_date date not null,
  start_time time not null,
  end_time time not null,
  reason text,
  created_at timestamptz not null default now(),
  constraint valid_block_range check (end_time > start_time),
  constraint no_overlapping_blocked_times exclude using gist (
    tsrange(block_date + start_time, block_date + end_time, '[)') with &&
  )
);

-- 5. BOOKINGS
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_date date not null,
  start_time time not null,
  end_time time not null,
  services jsonb not null, -- e.g. [{"id": "...", "name": "Haircut", "price": 250, "duration": 60}]
  total_duration_minutes int not null check (total_duration_minutes > 0),
  total_price numeric(10, 2) not null check (total_price >= 0),
  client_name text not null,
  client_phone text not null,
  client_email text not null,
  notes text,
  status text not null default 'confirmed' check (status in ('confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  constraint valid_booking_range check (end_time > start_time)
);

-- 6. BOOKING SETTINGS (Singleton configuration)
create table public.booking_settings (
  id boolean primary key default true check (id),
  max_advance_days int check (max_advance_days is null or max_advance_days between 1 and 365),
  updated_at timestamptz not null default now()
);

-- Pre-seed default 30-day (1 month) booking window
insert into public.booking_settings (id, max_advance_days)
values (true, 30)
on conflict (id) do nothing;

-- 7. NOTIFICATIONS (Admin event feed)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  entity_type text not null,
  entity_id uuid not null,
  metadata jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Helpful indexes for fast daily slot & notification lookups
create index idx_blocked_times_date on public.blocked_times (block_date);
create index idx_bookings_date_status on public.bookings (booking_date, status);
create index idx_notifications_created_at on public.notifications (created_at desc);
create index idx_notifications_unread
  on public.notifications (is_read, created_at desc)
  where is_read = false;

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
alter table public.services enable row level security;
alter table public.weekly_hours enable row level security;
alter table public.date_overrides enable row level security;
alter table public.blocked_times enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_settings enable row level security;
alter table public.notifications enable row level security;

-- Public (anon) read access for menu & schedule rules
create policy "Public can read active services"
  on public.services for select to anon using (is_active = true);

create policy "Public can read weekly hours"
  on public.weekly_hours for select to anon using (true);

create policy "Public can read date overrides"
  on public.date_overrides for select to anon using (true);

create policy "Public can read booking settings"
  on public.booking_settings for select to anon using (true);

-- Note: Public (anon) does NOT read blocked_times directly (uses get_busy_ranges RPC so private reasons stay hidden)

-- Public (anon) creates bookings exclusively via the validated create_booking() RPC below (no direct INSERT)

-- Barber (authenticated) gets full access to everything
create policy "Barber full access on services"
  on public.services for all to authenticated using (true) with check (true);

create policy "Barber full access on weekly_hours"
  on public.weekly_hours for all to authenticated using (true) with check (true);

create policy "Barber full access on date_overrides"
  on public.date_overrides for all to authenticated using (true) with check (true);

create policy "Barber full access on blocked_times"
  on public.blocked_times for all to authenticated using (true) with check (true);

create policy "Barber full access on bookings"
  on public.bookings for all to authenticated using (true) with check (true);

create policy "Barber full access on booking_settings"
  on public.booking_settings for all to authenticated using (true) with check (true);

create policy "Barber full access on notifications"
  on public.notifications for all to authenticated using (true) with check (true);

-- Enable Supabase Realtime on notifications
alter publication supabase_realtime add table public.notifications;

-- ==========================================
-- SAFE PUBLIC BUSY-RANGES RPC (No Client PII)
-- ==========================================
create or replace function public.get_busy_ranges(target_date date)
returns table (start_time time, end_time time)
language sql
security definer
set search_path = public
as $$
  select start_time, end_time
  from public.bookings
  where booking_date = target_date
    and status = 'confirmed'
  union all
  select start_time, end_time
  from public.blocked_times
  where block_date = target_date;
$$;

grant execute on function public.get_busy_ranges(date) to anon, authenticated;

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

-- ==========================================
-- HARDENED PUBLIC CREATE-BOOKING RPC
-- ==========================================
create or replace function public.create_booking(
  p_booking_date date,
  p_start_time time,
  p_service_ids uuid[],
  p_client_name text,
  p_client_phone text,
  p_client_email text,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamp;
  v_max_advance_days int;
  v_name text;
  v_phone text;
  v_email text;
  v_notes text;
  v_unique_ids uuid[];
  v_matched_count int;
  v_services_json jsonb;
  v_total_duration int;
  v_total_price numeric(10, 2);
  v_end_time time;
  v_override record;
  v_weekly record;
  v_open_time time;
  v_close_time time;
  v_booking_id uuid;
begin
  v_name := trim(coalesce(p_client_name, ''));
  v_phone := trim(coalesce(p_client_phone, ''));
  v_email := trim(coalesce(p_client_email, ''));
  v_notes := nullif(trim(coalesce(p_notes, '')), '');

  if v_name = '' or char_length(v_name) > 120 then
    raise exception 'Please enter a valid name.';
  end if;

  if v_phone = '' or char_length(v_phone) > 30 then
    raise exception 'Please enter a valid phone number.';
  end if;

  if v_email = '' or char_length(v_email) > 254 or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address.';
  end if;

  if v_notes is not null and char_length(v_notes) > 500 then
    raise exception 'Notes must be 500 characters or less.';
  end if;

  if p_service_ids is null or array_length(p_service_ids, 1) is null then
    raise exception 'Please select at least one service.';
  end if;

  v_now := now() at time zone 'Asia/Manila';

  if p_booking_date < v_now::date then
    raise exception 'Cannot book a past date.';
  end if;

  select max_advance_days
  into v_max_advance_days
  from public.booking_settings
  where id = true;

  if v_max_advance_days is not null and p_booking_date > (v_now::date + v_max_advance_days) then
    raise exception 'Bookings are only open up to % days in advance.', v_max_advance_days;
  end if;

  if p_booking_date = v_now::date and p_start_time <= v_now::time then
    raise exception 'Cannot book a time that has already passed.';
  end if;

  select array_agg(distinct s_id) into v_unique_ids
  from unnest(p_service_ids) as s_id;

  select
    count(*),
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'name', s.name,
        'price', s.price,
        'duration', s.duration_minutes
      )
      order by s.sort_order asc, s.created_at asc
    ),
    sum(s.duration_minutes),
    sum(s.price)
  into v_matched_count, v_services_json, v_total_duration, v_total_price
  from public.services s
  where s.id = any(v_unique_ids)
    and s.is_active = true;

  if v_matched_count <> array_length(v_unique_ids, 1) or v_total_duration is null or v_total_duration <= 0 then
    raise exception 'One or more selected services are no longer available.';
  end if;

  if extract(epoch from p_start_time) + (v_total_duration * 60) > 86400 then
    raise exception 'Selected time extends past midnight.';
  end if;

  v_end_time := p_start_time + make_interval(mins => v_total_duration);

  select is_closed, start_time, end_time
  into v_override
  from public.date_overrides
  where override_date = p_booking_date;

  if found then
    if v_override.is_closed then
      raise exception 'The shop is closed on this date.';
    end if;
    v_open_time := v_override.start_time;
    v_close_time := v_override.end_time;
  else
    select is_open, start_time, end_time
    into v_weekly
    from public.weekly_hours
    where day_of_week = extract(dow from p_booking_date)::int;

    if not found or not v_weekly.is_open then
      raise exception 'The shop is closed on this date.';
    end if;
    v_open_time := v_weekly.start_time;
    v_close_time := v_weekly.end_time;
  end if;

  if v_open_time is null or v_close_time is null or p_start_time < v_open_time or v_end_time > v_close_time then
    raise exception 'Selected time is outside shop operating hours.';
  end if;

  perform pg_advisory_xact_lock(hashtext('cortessentials:booking:' || p_booking_date::text));

  if exists (
    select 1
    from public.bookings
    where booking_date = p_booking_date
      and status = 'confirmed'
      and p_start_time < end_time
      and v_end_time > start_time
  ) then
    raise exception 'Sorry, that time slot was just booked. Please pick another time.';
  end if;

  if exists (
    select 1
    from public.blocked_times
    where block_date = p_booking_date
      and p_start_time < end_time
      and v_end_time > start_time
  ) then
    raise exception 'That time slot is unavailable. Please pick another time.';
  end if;

  insert into public.bookings (
    booking_date,
    start_time,
    end_time,
    services,
    total_duration_minutes,
    total_price,
    client_name,
    client_phone,
    client_email,
    notes,
    status
  ) values (
    p_booking_date,
    p_start_time,
    v_end_time,
    v_services_json,
    v_total_duration,
    v_total_price,
    v_name,
    v_phone,
    v_email,
    v_notes,
    'confirmed'
  )
  returning id into v_booking_id;

  insert into public.notifications (
    type,
    entity_type,
    entity_id,
    metadata
  ) values (
    'booking_created',
    'booking',
    v_booking_id,
    jsonb_build_object(
      'client_name', v_name,
      'booking_date', p_booking_date::text,
      'start_time', to_char(p_start_time, 'HH24:MI'),
      'end_time', to_char(v_end_time, 'HH24:MI'),
      'total_price', v_total_price,
      'service_names', coalesce(
        (
          select jsonb_agg(item->>'name')
          from jsonb_array_elements(v_services_json) as item
        ),
        '[]'::jsonb
      ),
      'notes', v_notes
    )
  );

  return v_booking_id;
end;
$$;

-- Public bookings go through /api/book (Cloudflare Turnstile + service_role), not direct anon RPC calls
grant execute on function public.create_booking(date, time, uuid[], text, text, text, text) to authenticated, service_role;