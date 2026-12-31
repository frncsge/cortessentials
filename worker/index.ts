import { createClient } from "@supabase/supabase-js";
import { HOME_SERVICE_API } from "../shared/homeService";
import type { Env } from "./env";
import { handleBook } from "./routes/book";
import { handleBookingWebhook } from "./routes/booking-webhook";
import {
  handleHomeServiceAutocomplete,
  handleHomeServiceReverseGeocode,
} from "./routes/home-service-geocode";
import { handleHomeServiceRoute } from "./routes/home-service-route";

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/book") {
      return handleBook(request, env);
    }

    if (pathname === "/api/booking-webhook") {
      return handleBookingWebhook(request, env);
    }

    if (pathname === HOME_SERVICE_API.route) {
      return handleHomeServiceRoute(request, env, ctx);
    }

    if (pathname === HOME_SERVICE_API.autocomplete) {
      return handleHomeServiceAutocomplete(request, env, ctx);
    }

    if (pathname === HOME_SERVICE_API.reverse) {
      return handleHomeServiceReverseGeocode(request, env, ctx);
    }

    if (pathname.startsWith("/api/")) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
    const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      console.warn(
        "Skipping Supabase keep-alive: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
      );
      return;
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error } = await supabaseAdmin.from("services").select("id").limit(1);
    if (error) {
      console.error("Supabase keep-alive query failed:", error.message);
    }
  },
} satisfies ExportedHandler<Env>;
