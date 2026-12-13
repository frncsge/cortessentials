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

  if (!supabaseUrl || !serviceRoleKey || !turnstileSecret) {
    console.error("Missing required server environment variables for /api/book");
    return res.status(500).json({ error: "Booking service is not configured." });
  }

  const body = (req.body ?? {}) as BookRequestBody;

  if (!body.turnstileToken || typeof body.turnstileToken !== "string") {
    return res
      .status(400)
      .json({ error: "Please complete the verification check and try again." });
  }

  // 1. Verify Cloudflare Turnstile token
  try {
    const formData = new URLSearchParams();
    formData.append("secret", turnstileSecret);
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

  // 2. Call hardened create_booking RPC using service_role
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: bookingId, error } = await supabaseAdmin.rpc("create_booking", {
    p_booking_date: body.booking_date,
    p_start_time: body.start_time,
    p_service_ids: body.service_ids,
    p_client_name: body.client_name,
    p_client_phone: body.client_phone,
    p_client_email: body.client_email,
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
