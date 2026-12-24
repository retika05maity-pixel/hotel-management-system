import { NextResponse } from "next/server";
import { confirmPayment, getBooking } from "@/lib/db";
import { getRazorpayKeys, verifyRazorpaySignature } from "@/lib/razorpay";
import { sendBookingConfirmation } from "@/lib/mailer";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const paymentId = body?.razorpay_payment_id;
  const orderId = body?.razorpay_order_id;
  const signature = body?.razorpay_signature;

  if (
    typeof paymentId !== "string" ||
    typeof orderId !== "string" ||
    typeof signature !== "string"
  ) {
    return NextResponse.json({ ok: false, error: "Missing payment details." }, { status: 400 });
  }

  const keys = getRazorpayKeys();
  if (!keys) {
    return NextResponse.json(
      { ok: false, error: "Payment is not configured on the server.", code: "NOT_CONFIGURED" },
      { status: 503 },
    );
  }

  const valid = verifyRazorpaySignature({
    orderId,
    paymentId,
    signature,
    keySecret: keys.keySecret,
  });
  if (!valid) {
    return NextResponse.json(
      { ok: false, error: "Payment signature verification failed." },
      { status: 400 },
    );
  }

  // Signature is valid => payment succeeded at Razorpay. Confirm the booking
  // (also enforces hold/expiry atomically).
  const result = confirmPayment(id);
  if (!result.ok) {
    const status = result.code === "NOT_FOUND" ? 404 : 409;
    return NextResponse.json(result, { status });
  }

  // Send confirmation email on first confirmation (best-effort; don't fail the booking).
  let emailSent = false;
  if (result.newlyConfirmed) {
    const mail = await sendBookingConfirmation(result.booking);
    emailSent = mail.ok;
    if (!mail.ok) console.warn("[verify-payment] confirmation email not sent:", mail.error);
  }

  return NextResponse.json({ ok: true, booking: result.booking, paymentId, emailSent });
}