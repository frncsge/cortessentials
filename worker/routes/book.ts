import { createClient } from "@supabase/supabase-js";
import type { Env } from "../env";

type BookRequestBody = {
  turnstileToken?: string;
  booking_date?: string;
  start_time?: string;
  service_ids?: string[];
  client_name?: string;
  client_phone?: string;
  client_email?: string;
  notes?: string | null;
};

type TurnstileVerifyResponse = {
  success: boolean;
  "error-codes"?: string[];
};

const LOCAL_PART_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const TLD_REGEX = /^[A-Za-z]{2,24}$/;
const PH_LOCAL_REGEX = /^09\d{9}$/;
const PH_INTL_REGEX = /^\+639\d{9}$/;

function normalizePhilippinePhone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s-]+/g, "");
  if (PH_LOCAL_REGEX.test(cleaned)) {
    return `+63${cleaned.slice(1)}`;
  }
  if (PH_INTL_REGEX.test(cleaned)) {
    return cleaned;
  }
  return null;
}

function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254 || /\s/.test(trimmed)) {
    return false;
  }

  const parts = trimmed.split("@");
  if (parts.length !== 2) return false;

  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !LOCAL_PART_REGEX.test(local)
  ) {
    return false;
  }

  if (
    !domain ||
    domain.startsWith(".") ||
    domain.endsWith(".") ||
    domain.includes("..")
  ) {
    return false;
  }

  const labels = domain.split(".");
  if (labels.length < 2) return false;

  const tld = labels[labels.length - 1];
  if (!TLD_REGEX.test(tld)) return false;

  return labels.every((label) => DOMAIN_LABEL_REGEX.test(label));
}

function getClientIp(request: Request): string | undefined {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim();

  const realIp = request.headers.get("x-real-ip");
  return realIp ? realIp.trim() : undefined;
}

function isLocalHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "[::1]" ||
    normalized === "::1"
  );
}

function isLocalDevRequest(request: Request): boolean {
  // Real Cloudflare edge requests always carry cf-ray; local wrangler dev does not.
  if (request.headers.get("cf-ray")) return false;

  if (isLocalHostname(new URL(request.url).hostname)) return true;

  // When wrangler.jsonc defines a custom_domain route, wrangler dev rewrites
  // request.url to the production hostname, so fall back to the browser Origin.
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (isLocalHostname(new URL(origin).hostname)) return true;
    } catch {
      return false;
    }
  }

  return false;
}

export async function handleBook(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const turnstileSecret = env.TURNSTILE_SECRET_KEY;

  const skipTurnstile =
    env.SKIP_TURNSTILE === "true" && isLocalDevRequest(request);

  if (!supabaseUrl || !serviceRoleKey || (!skipTurnstile && !turnstileSecret)) {
    console.error("Missing required server environment variables for /api/book");
    return Response.json(
      { error: "Booking service is not configured." },
      { status: 500 },
    );
  }

  let body: BookRequestBody;
  try {
    body = (await request.json()) as BookRequestBody;
  } catch {
    return Response.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  // 1. Verify Cloudflare Turnstile token (skipped only on localhost when SKIP_TURNSTILE=true)
  if (!skipTurnstile) {
    if (!body?.turnstileToken || typeof body.turnstileToken !== "string") {
      return Response.json(
        { error: "Please complete the verification check and try again." },
        { status: 400 },
      );
    }

    try {
      const formData = new URLSearchParams();
      formData.append("secret", turnstileSecret!);
      formData.append("response", body.turnstileToken);
      const clientIp = getClientIp(request);
      if (clientIp) {
        formData.append("remoteip", clientIp);
      }

      const verifyRes = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formData.toString(),
        },
      );

      const verifyData = (await verifyRes.json()) as TurnstileVerifyResponse;

      if (!verifyData.success) {
        console.warn("Turnstile verification failed:", verifyData["error-codes"]);
        return Response.json(
          { error: "Verification failed. Please try again." },
          { status: 400 },
        );
      }
    } catch (err) {
      console.error("Turnstile verification error:", err);
      return Response.json(
        { error: "Could not verify request. Please try again." },
        { status: 502 },
      );
    }
  }

  // 2. Validate & normalize client contact details
  const normalizedPhone =
    typeof body?.client_phone === "string"
      ? normalizePhilippinePhone(body.client_phone)
      : null;

  if (!normalizedPhone) {
    return Response.json(
      {
        error: "Enter a valid PH mobile number (09XXXXXXXXX or +639XXXXXXXXX).",
      },
      { status: 400 },
    );
  }

  const trimmedEmail =
    typeof body?.client_email === "string" ? body.client_email.trim() : "";

  if (!isValidEmail(trimmedEmail)) {
    return Response.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  // 3. Call hardened create_booking RPC using service_role
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: bookingId, error } = await supabaseAdmin.rpc("create_booking", {
    p_booking_date: body.booking_date,
    p_start_time: body.start_time,
    p_service_ids: body.service_ids,
    p_client_name: body.client_name,
    p_client_phone: normalizedPhone,
    p_client_email: trimmedEmail,
    p_notes: body.notes ?? null,
  });

  if (error) {
    return Response.json(
      {
        error:
          error.message ||
          "Something went wrong while saving your booking. Please try again.",
      },
      { status: 400 },
    );
  }

  return Response.json({ bookingId }, { status: 200 });
}
