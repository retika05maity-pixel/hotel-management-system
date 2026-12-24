import { NextResponse } from "next/server";
import crypto from "crypto";
import { confirmPayment } from "@/lib/db";
import { sendBookingConfirmation } from "@/lib/mailer";

/**
 * Razorpay webhook (recommended for production).
 * Set RAZORPAY_WEBHOOK_SECRET to the secret you configure in the Razorpay dashboard,
 * and point the webhook to: /api/webhooks/razorpay (event: payment.captured / order.paid).
 *
 * This makes confirmation reliable even if the user closes the browser after paying.
 */
export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "Webhook not configured (missing RAZORPAY_WEBHOOK_SECRET)." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("x-razorpay-signature");
  const rawBody = await request.text();

  if (!signature) {
    return NextResponse.json({ ok: false, error: "Missing signature." }, { status: 400 });
  }

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  let valid = false;
  try {
    valid = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    valid = false;
  }
  if (!valid) {
    return NextResponse.json({ ok: false, error: "Invalid signature." }, { status: 400 });
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const eventType = event?.event;
  if (eventType !== "payment.captured" && eventType !== "order.paid") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const paymentEntity = event?.payload?.payment?.entity;
  const orderEntity = event?.payload?.order?.entity;

  const bookingId: string | undefined =
    paymentEntity?.notes?.bookingId ||
    orderEntity?.notes?.bookingId ||
    orderEntity?.receipt ||
    paymentEntity?.notes?.booking_id;

  if (!bookingId) {
    return NextResponse.json({ ok: false, error: "No bookingId in payload." }, { status: 400 });
  }

  const result = confirmPayment(String(bookingId));

  // Send confirmation email on first confirmation (best-effort).
  if (result.ok && result.newlyConfirmed) {
    const mail = await sendBookingConfirmation(result.booking);
    if (!mail.ok) console.warn("[webhook] confirmation email not sent:", mail.error);
  }

  // If it's already confirmed/expired, return 200 so Razorpay doesn't keep retrying unnecessarily.
  return NextResponse.json({ ok: true, result });
}