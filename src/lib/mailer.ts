import nodemailer from "nodemailer";
import type { Booking } from "./types";
import { formatDate, formatMoney } from "./format";
import { HOTEL } from "./hotel";

type MailConfig = {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
};

function getMailConfig(): MailConfig | null {
  // Generic SMTP (e.g. Brevo, SendGrid, SMTP2GO) takes priority when set.
  const smtpHost = process.env.SMTP_HOST;
  if (smtpHost) {
    const from = process.env.MAIL_FROM || process.env.SMTP_USER;
    if (!from) return null;
    const port = Number(process.env.SMTP_PORT || 587);
    return {
      host: smtpHost,
      port,
      secure: port === 465,
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      from,
    };
  }

  // Gmail via App Password (requires 2-Step Verification on the Google Account).
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  const from = process.env.MAIL_FROM || user;
  if (!user || !pass || !from) return null;
  return { host: "smtp.gmail.com", port: 465, secure: true, user, pass, from };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendBookingConfirmation(
  booking: Booking,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const config = getMailConfig();
  if (!config) {
    return {
      ok: false,
      error: "Email not configured (set SMTP_HOST/SMTP_USER/SMTP_PASS/MAIL_FROM or GMAIL_USER/GMAIL_APP_PASSWORD).",
    };
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    ...(config.user && config.pass
      ? { auth: { user: config.user, pass: config.pass } }
      : {}),
  });

  const ref = booking.id.slice(0, 8).toUpperCase();
  const subject = `Booking confirmed - ${booking.roomName ?? "Your stay"} (${ref})`;

  const text = [
    `Hi ${booking.guestName},`,
    "",
    `Your booking at ${HOTEL.name} is confirmed.`,
    "",
    `Booking reference: ${ref}`,
    `Room: ${booking.roomName ?? ""}`,
    `Check-in: ${formatDate(booking.checkIn)}`,
    `Check-out: ${formatDate(booking.checkOut)}`,
    `Total paid: ${formatMoney(booking.totalCents)}`,
    "",
    `Address: ${HOTEL.address}`,
    `Check-in time: ${HOTEL.checkInTime}`,
    `Check-out time: ${HOTEL.checkOutTime}`,
    "",
    "We look forward to welcoming you.",
    "",
    `- ${HOTEL.name}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#1f2a2e;max-width:600px;margin:0 auto;padding:24px">
      <h2 style="margin:0 0 8px;color:#18575e;font-family:Georgia,serif;">Booking confirmed</h2>
      <p style="margin:0 0 16px;color:#6b7a80;">${escapeHtml(HOTEL.name)}</p>
      <p>Hi ${escapeHtml(booking.guestName)},</p>
      <p>Your booking is confirmed. Here are your details:</p>
      <table style="border-collapse:collapse;width:100%;margin:16px 0;font-size:14px;">
        <tr><td style="padding:8px 0;border-bottom:1px solid #e6e1d8;color:#6b7a80;">Reference</td><td style="padding:8px 0;border-bottom:1px solid #e6e1d8;font-weight:600;">${escapeHtml(ref)}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #e6e1d8;color:#6b7a80;">Room</td><td style="padding:8px 0;border-bottom:1px solid #e6e1d8;">${escapeHtml(booking.roomName ?? "")}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #e6e1d8;color:#6b7a80;">Check-in</td><td style="padding:8px 0;border-bottom:1px solid #e6e1d8;">${escapeHtml(formatDate(booking.checkIn))}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #e6e1d8;color:#6b7a80;">Check-out</td><td style="padding:8px 0;border-bottom:1px solid #e6e1d8;">${escapeHtml(formatDate(booking.checkOut))}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7a80;">Total paid</td><td style="padding:8px 0;font-weight:700;">${escapeHtml(formatMoney(booking.totalCents))}</td></tr>
      </table>
      <p style="font-size:14px;color:#6b7a80;margin:16px 0;">
        <strong style="color:#1f2a2e;">${escapeHtml(HOTEL.name)}</strong><br/>
        ${escapeHtml(HOTEL.address)}<br/>
        Check-in: ${escapeHtml(HOTEL.checkInTime)} &nbsp;|&nbsp; Check-out: ${escapeHtml(HOTEL.checkOutTime)}
      </p>
      <p>We look forward to welcoming you.</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"${HOTEL.name}" <${config.from}>`,
      to: booking.guestEmail,
      subject,
      text,
      html,
    });
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send email.";
    console.error("[mailer] Failed to send booking confirmation:", message);
    return { ok: false, error: message };
  }
}
