import { WorkerMailer } from "worker-mailer";
import type { Env } from "../env";

const MESSENGER_URL = "https://www.facebook.com/joshua.valentos.10";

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
  old_record?: BookingRecord | null;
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
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.byteLength !== bBytes.byteLength) return false;
  return crypto.subtle.timingSafeEqual(aBytes, bBytes);
}

function buildServicesTableHtml(
  services: BookedService[],
  totalPrice: number,
): string {
  const rows = services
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

  return `
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
      <tbody>
        ${rows}
        <tr>
          <td style="padding: 12px 0 0; font-size: 14px; font-weight: 600; color: #000000;">
            Total
          </td>
          <td style="padding: 12px 0 0; font-size: 16px; font-weight: 700; color: #000000; text-align: right;">
            ₱${Number(totalPrice)}
          </td>
        </tr>
      </tbody>
    </table>
  `;
}

function buildServicesText(services: BookedService[]): string {
  return services
    .map((s) => `- ${s.name} (${formatDuration(s.duration)}): ₱${Number(s.price)}`)
    .join("\n");
}

function wrapEmailCard(contentHtml: string): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #fafafa; padding: 24px 16px; color: #111111;">
      <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px;">
        ${contentHtml}
      </div>
    </div>
  `;
}

function buildBarberNewBookingEmail(booking: BookingRecord, appUrl: string) {
  const displayDate = formatDate(booking.booking_date);
  const timeRange = `${formatTime(booking.start_time)} – ${formatTime(booking.end_time)}`;
  const durationLabel = formatDuration(booking.total_duration_minutes);
  const services = Array.isArray(booking.services) ? booking.services : [];

  const adminLinkHtml = appUrl
    ? `
      <div style="margin-top: 24px; text-align: center;">
        <a
          href="${escapeHtml(appUrl)}/admin"
          style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; padding: 12px 24px; border-radius: 8px;"
        >
          View Bookings
        </a>
      </div>
    `
    : "";

  const html = wrapEmailCard(`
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

    ${buildServicesTableHtml(services, booking.total_price)}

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
  `);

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
    buildServicesText(services),
    `Total: ₱${Number(booking.total_price)}`,
    booking.notes ? `\nNotes: "${booking.notes}"` : "",
    appUrl ? `\nView in Admin: ${appUrl}/admin` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");

  return {
    subject: `New Booking: ${booking.client_name} — ${displayDate}, ${formatTime(booking.start_time)}`,
    html,
    text,
  };
}

function buildClientRescheduledEmail(
  booking: BookingRecord,
  oldBooking: BookingRecord,
) {
  const displayDate = formatDate(booking.booking_date);
  const timeRange = `${formatTime(booking.start_time)} – ${formatTime(booking.end_time)}`;
  const durationLabel = formatDuration(booking.total_duration_minutes);
  const services = Array.isArray(booking.services) ? booking.services : [];

  const dateTimeChanged =
    oldBooking.booking_date !== booking.booking_date ||
    oldBooking.start_time !== booking.start_time ||
    oldBooking.end_time !== booking.end_time;

  const previousSlotLine = dateTimeChanged
    ? `${formatDate(oldBooking.booking_date)} · ${formatTime(oldBooking.start_time)} – ${formatTime(oldBooking.end_time)}`
    : null;

  const html = wrapEmailCard(`
    <p style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280;">
      CORTEssentials · Booking Updated
    </p>
    <h1 style="margin: 6px 0 8px; font-size: 22px; font-weight: 600; color: #000000;">
      Your appointment was updated
    </h1>
    <p style="margin: 0 0 20px; font-size: 14px; color: #4b5563; line-height: 1.5;">
      Hi ${escapeHtml(booking.client_name)}, here are your updated booking details:
    </p>

    <div style="background-color: #fafafa; border: 1px solid #f0f0f0; border-radius: 8px; padding: 14px 16px; margin-bottom: 20px;">
      <p style="margin: 0 0 4px; font-size: 14px; font-weight: 600; color: #000000;">
        ${escapeHtml(displayDate)}
      </p>
      <p style="margin: 0; font-size: 14px; color: #374151;">
        ${escapeHtml(timeRange)} · ${escapeHtml(durationLabel)}
      </p>
      ${
        previousSlotLine
          ? `<p style="margin: 8px 0 0; font-size: 12px; color: #6b7280; text-decoration: line-through;">Previously: ${escapeHtml(previousSlotLine)}</p>`
          : ""
      }
    </div>

    ${buildServicesTableHtml(services, booking.total_price)}

    <div style="border-top: 1px solid #f0f0f0; padding-top: 16px; font-size: 13px; color: #4b5563; line-height: 1.6;">
      <p style="margin: 0;">
        Questions or need another change? Send a message on
        <a href="${MESSENGER_URL}" style="color: #000000; text-decoration: underline;">Messenger</a>.
      </p>
    </div>
  `);

  const text = [
    `Hi ${booking.client_name}, your CORTEssentials booking was updated.`,
    ``,
    `Updated Date: ${displayDate}`,
    `Updated Time: ${timeRange} (${durationLabel})`,
    previousSlotLine ? `Previously: ${previousSlotLine}` : "",
    ``,
    `Services:`,
    buildServicesText(services),
    `Total: ₱${Number(booking.total_price)}`,
    ``,
    `Questions? Send a message on Messenger: ${MESSENGER_URL}`,
  ]
    .filter((line) => line !== "")
    .join("\n");

  return {
    subject: `Booking Updated: ${displayDate}, ${formatTime(booking.start_time)} — CORTEssentials`,
    html,
    text,
  };
}

function buildClientCancelledEmail(booking: BookingRecord, appUrl: string) {
  const displayDate = formatDate(booking.booking_date);
  const timeRange = `${formatTime(booking.start_time)} – ${formatTime(booking.end_time)}`;

  const rebookHtml = appUrl
    ? `
      <div style="margin-top: 24px; text-align: center;">
        <a
          href="${escapeHtml(appUrl)}/book"
          style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; padding: 12px 24px; border-radius: 8px;"
        >
          Book a New Time
        </a>
      </div>
    `
    : "";

  const html = wrapEmailCard(`
    <p style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280;">
      CORTEssentials · Booking Cancelled
    </p>
    <h1 style="margin: 6px 0 8px; font-size: 22px; font-weight: 600; color: #000000;">
      Your appointment was cancelled
    </h1>
    <p style="margin: 0 0 20px; font-size: 14px; color: #4b5563; line-height: 1.5;">
      Hi ${escapeHtml(booking.client_name)}, your appointment below has been cancelled:
    </p>

    <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 14px 16px; margin-bottom: 20px;">
      <p style="margin: 0 0 4px; font-size: 14px; font-weight: 600; color: #991b1b;">
        ${escapeHtml(displayDate)}
      </p>
      <p style="margin: 0; font-size: 14px; color: #991b1b;">
        ${escapeHtml(timeRange)}
      </p>
    </div>

    <p style="margin: 0; font-size: 13px; color: #4b5563; line-height: 1.6;">
      If this was a mistake or you'd like to re-book, you can reserve a new slot anytime or send a message on
      <a href="${MESSENGER_URL}" style="color: #000000; text-decoration: underline;">Messenger</a>.
    </p>

    ${rebookHtml}
  `);

  const text = [
    `Hi ${booking.client_name}, your CORTEssentials appointment has been cancelled.`,
    ``,
    `Cancelled Slot: ${displayDate}, ${timeRange}`,
    ``,
    appUrl ? `Book a new time: ${appUrl}/book` : "",
    `Or send a message on Messenger: ${MESSENGER_URL}`,
  ]
    .filter((line) => line !== "")
    .join("\n");

  return {
    subject: `Booking Cancelled: ${displayDate}, ${formatTime(booking.start_time)} — CORTEssentials`,
    html,
    text,
  };
}

function hasScheduleOrServicesChanged(
  oldRecord: BookingRecord,
  newRecord: BookingRecord,
): boolean {
  return (
    oldRecord.booking_date !== newRecord.booking_date ||
    oldRecord.start_time !== newRecord.start_time ||
    oldRecord.end_time !== newRecord.end_time ||
    Number(oldRecord.total_price) !== Number(newRecord.total_price) ||
    oldRecord.total_duration_minutes !== newRecord.total_duration_minutes ||
    JSON.stringify(oldRecord.services ?? []) !==
      JSON.stringify(newRecord.services ?? [])
  );
}

async function sendGmail(
  credentials: { user: string; appPassword: string },
  message: {
    fromName: string;
    to: string;
    replyTo: string;
    subject: string;
    html: string;
    text: string;
  },
): Promise<void> {
  await WorkerMailer.send(
    {
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      credentials: {
        username: credentials.user,
        password: credentials.appPassword,
      },
      authType: "plain",
    },
    {
      from: { name: message.fromName, email: credentials.user },
      to: message.to,
      reply: message.replyTo,
      subject: message.subject,
      html: message.html,
      text: message.text,
    },
  );
}

export async function handleBookingWebhook(
  request: Request,
  env: Env,
): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const expectedSecret = env.BOOKING_WEBHOOK_SECRET;
  const providedSecret = request.headers.get("x-webhook-secret");

  if (
    !expectedSecret ||
    !providedSecret ||
    !timingSafeEqualStr(providedSecret, expectedSecret)
  ) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: SupabaseWebhookPayload;
  try {
    payload = (await request.json()) as SupabaseWebhookPayload;
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (payload?.table !== "bookings" || !payload?.record) {
    return Response.json({ ignored: true }, { status: 200 });
  }

  const gmailUser = env.GMAIL_USER;
  const gmailAppPassword = env.GMAIL_APP_PASSWORD;
  const barberEmail = env.BARBER_EMAIL || gmailUser;
  const appUrl = (env.APP_URL || "").replace(/\/+$/, "");

  if (!gmailUser || !gmailAppPassword || !barberEmail) {
    console.error("Missing Gmail environment variables");
    return Response.json(
      { error: "Email service not configured" },
      { status: 500 },
    );
  }

  const credentials = { user: gmailUser, appPassword: gmailAppPassword };
  const booking = payload.record;
  const oldBooking = payload.old_record ?? null;

  try {
    if (payload.type === "INSERT") {
      const barberMail = buildBarberNewBookingEmail(booking, appUrl);

      await sendGmail(credentials, {
        fromName: "CORTEssentials Bookings",
        to: barberEmail,
        replyTo: booking.client_email,
        ...barberMail,
      });

      return Response.json({ sent: true, event: "INSERT" }, { status: 200 });
    }

    if (payload.type === "UPDATE" && oldBooking) {
      // 1. Booking was cancelled
      if (oldBooking.status !== "cancelled" && booking.status === "cancelled") {
        const cancelMail = buildClientCancelledEmail(booking, appUrl);
        await sendGmail(credentials, {
          fromName: "CORTEssentials",
          to: booking.client_email,
          replyTo: barberEmail,
          ...cancelMail,
        });
        return Response.json(
          { sent: true, event: "CANCELLED" },
          { status: 200 },
        );
      }

      // 2. Confirmed booking was rescheduled or services changed (ignores notes-only edits & completed)
      if (
        booking.status === "confirmed" &&
        hasScheduleOrServicesChanged(oldBooking, booking)
      ) {
        const rescheduleMail = buildClientRescheduledEmail(booking, oldBooking);
        await sendGmail(credentials, {
          fromName: "CORTEssentials",
          to: booking.client_email,
          replyTo: barberEmail,
          ...rescheduleMail,
        });
        return Response.json(
          { sent: true, event: "RESCHEDULED" },
          { status: 200 },
        );
      }
    }

    return Response.json({ ignored: true }, { status: 200 });
  } catch (err) {
    console.error("Failed to send booking email:", err);
    return Response.json(
      { error: "Failed to send email" },
      { status: 500 },
    );
  }
}
