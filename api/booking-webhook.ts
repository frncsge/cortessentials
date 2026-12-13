import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import nodemailer from "nodemailer";

type BookedService = {
  id: string;
  name: string;
  price: number;
  duration: number;
};

type BookingRecord = {
  id: string;
  booking_date: string; // "YYYY-MM-DD"
  start_time: string; // "HH:MM:SS"
  end_time: string; // "HH:MM:SS"
  services: BookedService[];
  total_duration_minutes: number;
  total_price: number;
  client_name: string;
  client_phone: string;
  client_email: string;
  notes: string | null;
  status: string;
};

type SupabaseWebhookPayload = {
  type?: string;
  table?: string;
  schema?: string;
  record?: BookingRecord;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTime(time: string): string {
  const [hourStr, minute] = time.split(":");
  const hour = Number(hourStr);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minute} ${period}`;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  const hourLabel = hours === 1 ? "hr" : "hrs";
  return rem === 0 ? `${hours} ${hourLabel}` : `${hours} ${hourLabel} ${rem} min`;
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const expectedSecret = process.env.BOOKING_WEBHOOK_SECRET;
  const providedSecret = req.headers["x-webhook-secret"];
  const secretValue = Array.isArray(providedSecret)
    ? providedSecret[0]
    : providedSecret;

  if (
    !expectedSecret ||
    !secretValue ||
    !timingSafeEqualStr(secretValue, expectedSecret)
  ) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const payload = req.body as SupabaseWebhookPayload;

  if (
    payload?.type !== "INSERT" ||
    payload?.table !== "bookings" ||
    !payload?.record
  ) {
    return res.status(200).json({ ignored: true });
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
  const barberEmail = process.env.BARBER_EMAIL || gmailUser;
  const appUrl = (process.env.APP_URL || "").replace(/\/+$/, "");

  if (!gmailUser || !gmailAppPassword || !barberEmail) {
    console.error("Missing Gmail environment variables");
    return res.status(500).json({ error: "Email service not configured" });
  }

  const booking = payload.record;
  const displayDate = formatDate(booking.booking_date);
  const timeRange = `${formatTime(booking.start_time)} – ${formatTime(booking.end_time)}`;
  const durationLabel = formatDuration(booking.total_duration_minutes);
  const services = Array.isArray(booking.services) ? booking.services : [];

  const servicesHtml = services
    .map(
      (s) => `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0f0f0; font-size: 14px; color: #111111;">
            ${escapeHtml(s.name)}
            <span style="color: #6b7280; font-size: 12px;"> · ${escapeHtml(formatDuration(s.duration))}</span>
          </td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0f0f0; font-size: 14px; color: #111111; text-align: right; font-weight: 500;">
            ₱${Number(s.price)}
          </td>
        </tr>
      `,
    )
    .join("");

  const servicesText = services
    .map((s) => `- ${s.name} (${formatDuration(s.duration)}): ₱${Number(s.price)}`)
    .join("\n");

  const adminLinkHtml = appUrl
    ? `
      <div style="margin-top: 24px; text-align: center;">
        <a
          href="${escapeHtml(appUrl)}/admin"
          style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; padding: 12px 24px; border-radius: 8px;"
        >
          View in Admin Dashboard
        </a>
      </div>
    `
    : "";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #fafafa; padding: 24px 16px; color: #111111;">
      <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px;">
        <p style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280;">
          CORTEssentials · New Booking
        </p>
        <h1 style="margin: 6px 0 20px; font-size: 22px; font-weight: 600; color: #000000;">
          ${escapeHtml(booking.client_name)}
        </h1>

        <div style="background-color: #fafafa; border: 1px solid #f0f0f0; border-radius: 8px; padding: 14px 16px; margin-bottom: 20px;">
          <p style="margin: 0 0 4px; font-size: 14px; font-weight: 600; color: #000000;">
            ${escapeHtml(displayDate)}
          </p>
          <p style="margin: 0; font-size: 14px; color: #374151;">
            ${escapeHtml(timeRange)} · ${escapeHtml(durationLabel)}
          </p>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
          <tbody>
            ${servicesHtml}
            <tr>
              <td style="padding: 12px 0 0; font-size: 14px; font-weight: 600; color: #000000;">
                Total
              </td>
              <td style="padding: 12px 0 0; font-size: 16px; font-weight: 700; color: #000000; text-align: right;">
                ₱${Number(booking.total_price)}
              </td>
            </tr>
          </tbody>
        </table>

        <div style="border-top: 1px solid #f0f0f0; padding-top: 16px; font-size: 13px; color: #374151; line-height: 1.6;">
          <p style="margin: 0;"><strong>Phone:</strong> ${escapeHtml(booking.client_phone)}</p>
          <p style="margin: 0;"><strong>Email:</strong> ${escapeHtml(booking.client_email)}</p>
          ${
            booking.notes
              ? `<p style="margin: 8px 0 0; font-style: italic; color: #4b5563;">"${escapeHtml(booking.notes)}"</p>`
              : ""
          }
        </div>

        ${adminLinkHtml}
      </div>
    </div>
  `;

  const text = [
    `New CORTEssentials Booking`,
    ``,
    `Client: ${booking.client_name}`,
    `Phone: ${booking.client_phone}`,
    `Email: ${booking.client_email}`,
    `Date: ${displayDate}`,
    `Time: ${timeRange} (${durationLabel})`,
    ``,
    `Services:`,
    servicesText,
    `Total: ₱${Number(booking.total_price)}`,
    booking.notes ? `\nNotes: "${booking.notes}"` : "",
    appUrl ? `\nView Bookings: ${appUrl}/admin` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  try {
    await transporter.sendMail({
      from: `"CORTEssentials Bookings" <${gmailUser}>`,
      to: barberEmail,
      replyTo: booking.client_email,
      subject: `New Booking: ${booking.client_name} — ${displayDate}, ${formatTime(booking.start_time)}`,
      text,
      html,
    });

    return res.status(200).json({ sent: true });
  } catch (err) {
    console.error("Failed to send booking email:", err);
    return res.status(500).json({ error: "Failed to send email" });
  }
}
