import { NextResponse } from "next/server";
import { createBookingAtomic } from "@/lib/db";
import { isValidDate, todayISO } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { roomId, guestName, guestEmail, checkIn, checkOut } = body ?? {};

    if (typeof roomId !== "number" || !Number.isInteger(roomId)) {
      return NextResponse.json({ ok: false, error: "Invalid room." }, { status: 400 });
    }
    if (typeof guestName !== "string" || typeof guestEmail !== "string") {
      return NextResponse.json({ ok: false, error: "Name and email are required." }, { status: 400 });
    }
    if (typeof checkIn !== "string" || typeof checkOut !== "string" || !isValidDate(checkIn) || !isValidDate(checkOut)) {
      return NextResponse.json({ ok: false, error: "Invalid dates." }, { status: 400 });
    }
    if (checkIn < todayISO()) {
      return NextResponse.json({ ok: false, error: "Check-in cannot be in the past." }, { status: 400 });
    }

    const result = createBookingAtomic({ roomId, guestName, guestEmail, checkIn, checkOut });
    if (!result.ok) {
      const status = result.code === "UNAVAILABLE" ? 409 : result.code === "NOT_FOUND" ? 404 : 400;
      return NextResponse.json(result, { status });
    }
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not create booking." }, { status: 500 });
  }
}
