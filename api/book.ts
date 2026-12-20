import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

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

function getClientIp(req: VercelRequest): string | undefined {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0]?.trim();
  }
  const realIp = req.headers["x-real-ip"];
  return typeof realIp === "string" ? realIp.trim() : undefined;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  const host = String(
    req.headers["x-forwarded-host"] ?? req.headers.host ?? "",
  ).toLowerCase();
  const isLocalhost =
    host === "localhost" ||
    host.startsWith("localhost:") ||
    host === "127.0.0.1" ||
    host.startsWith("127.0.0.1:") ||
    host === "[::1]" ||
    host.startsWith("[::1]:");
  const skipTurnstile =
    process.env.SKIP_TURNSTILE === "true" && isLocalhost;

  if (!supabaseUrl || !serviceRoleKey || (!skipTurnstile && !turnstileSecret)) {
    console.error("Missing required server environment variables for /api/book");
    return res.status(500).json({ error: "Booking service is not configured." });
  }

  const body = (req.body ?? {}) as BookRequestBody;

  // 1. Verify Cloudflare Turnstile token (skipped only on localhost when SKIP_TURNSTILE=true)
  if (!skipTurnstile) {
    if (!body.turnstileToken || typeof body.turnstileToken !== "string") {
      return res
        .status(400)
        .json({ error: "Please complete the verification check and try again." });
    }

    try {
      const formData = new URLSearchParams();
      formData.append("secret", turnstileSecret!);
      formData.append("response", body.turnstileToken);
      const clientIp = getClientIp(req);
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
        return res
          .status(400)
          .json({ error: "Verification failed. Please try again." });
      }
    } catch (err) {
      console.error("Turnstile verification error:", err);
      return res
        .status(502)
        .json({ error: "Could not verify request. Please try again." });
    }
  }

  // 2. Validate & normalize client contact details
  const normalizedPhone =
    typeof body.client_phone === "string"
      ? normalizePhilippinePhone(body.client_phone)
      : null;

  if (!normalizedPhone) {
    return res.status(400).json({
      error: "Enter a valid PH mobile number (09XXXXXXXXX or +639XXXXXXXXX).",
    });
  }

  const trimmedEmail =
    typeof body.client_email === "string" ? body.client_email.trim() : "";

  if (!isValidEmail(trimmedEmail)) {
    return res.status(400).json({
      error: "Please enter a valid email address.",
    });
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
    return res.status(400).json({
      error:
        error.message ||
        "Something went wrong while saving your booking. Please try again.",
    });
  }

  return res.status(200).json({ bookingId });
}
