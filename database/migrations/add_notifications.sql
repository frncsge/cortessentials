-- Add persistent admin notifications with Realtime updates and automatic
-- creation whenever a client books via public.create_booking().
-- Note: Run add_booking_window.sql before this migration so booking_settings exists.

-- 1. Notifications table (extensible event schema)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  entity_type text not null,
  entity_id uuid not null,
  metadata jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_created_at
  on public.notifications (created_at desc);

create index if not exists idx_notifications_unread
  on public.notifications (is_read, created_at desc)
  where is_read = false;

-- 2. Row Level Security (barber only; no public/anon access)
alter table public.notifications enable row level security;

drop policy if exists "Barber full access on notifications" on public.notifications;
create policy "Barber full access on notifications"
  on public.notifications for all to authenticated using (true) with check (true);

-- 3. Enable Supabase Realtime on public.notifications (idempotent)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- 4. Update create_booking() to atomically record a booking_created notification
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

grant execute on function public.create_booking(date, time, uuid[], text, text, text, text) to authenticated, service_role;
