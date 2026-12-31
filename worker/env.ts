export interface Env {
  ASSETS: Fetcher;
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  SKIP_TURNSTILE?: string;
  BOOKING_WEBHOOK_SECRET?: string;
  GMAIL_USER?: string;
  GMAIL_APP_PASSWORD?: string;
  BARBER_EMAIL?: string;
  APP_URL?: string;
  GEOAPIFY_API_KEY?: string;
  HOME_SERVICE_GEO_LIMITER?: RateLimit;
  HOME_SERVICE_AUTOCOMPLETE_LIMITER?: RateLimit;
}
