import { NextResponse } from "next/server";
import { getBooking } from "@/lib/db";
import { createRazorpayOrder, getRazorpayKeys } from "@/lib/razorpay";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const booking = getBooking(id);
  if (!booking) {
    return NextResponse.json({ ok: false, error: "Booking not found." }, { status: 404 });
  }
  if (booking.status !== "PENDING_PAYMENT") {
    return NextResponse.json(
      { ok: false, error: `Booking is not payable (status: ${booking.status.toLowerCase()}).` },
      { status: 409 },
    );
  }
  if (new Date(booking.expiresAt) <= new Date()) {
    // getBooking() already expires stale holds; refetch to return current status
    const refreshed = getBooking(id);
    return NextResponse.json(
      { ok: false, error: "Hold expired. Please reserve again.", booking: refreshed },
      { status: 409 },
    );
  }

  const keys = getRazorpayKeys();
  if (!keys) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Online payment is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env.local.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 },
    );
  }

  // NOTE: amount is in the smallest currency unit (paise for INR). This assumes
  // room prices are stored as whole rupees (e.g. 18000 => ₹18,000).
  const amountPaise = Math.round(booking.totalCents * 100);
  const order = await createRazorpayOrder({
    amountPaise,
    currency: "INR",
    receipt: booking.id,
    notes: {
      bookingId: booking.id,
      room: booking.roomName ?? String(booking.roomId),
      guestEmail: booking.guestEmail,
    },
  });

  if (!order.ok) {
    return NextResponse.json({ ok: false, error: order.error }, { status: 502 });
  }

  return NextResponse.json({
    ok: true,
    keyId: keys.keyId,
    order: order.order,
    booking: {
      id: booking.id,
      amount: amountPaise,
      currency: "INR",
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      roomName: booking.roomName,
    },
  });
}
