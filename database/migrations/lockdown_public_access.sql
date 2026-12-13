-- Migration: Hide private blocked_times reasons from anon & require Turnstile via /api/book for create_booking
-- Run this in Supabase SQL Editor.

-- 1. Drop direct anon read access to blocked_times (clients already use get_busy_ranges RPC, which hides `reason`)
drop policy if exists "Public can read blocked times" on public.blocked_times;

-- 2. Revoke direct anon execution of create_booking so public bookings must pass through /api/book (Cloudflare Turnstile)
revoke execute on function public.create_booking(date, time, uuid[], text, text, text, text) from anon;
grant execute on function public.create_booking(date, time, uuid[], text, text, text, text) to authenticated, service_role;
