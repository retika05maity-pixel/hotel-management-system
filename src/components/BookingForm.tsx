"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addDays, formatMoney, nightsBetween, todayISO } from "@/lib/format";

export default function BookingForm({
  roomId,
  roomName,
  priceCents,
  maxGuests,
}: {
  roomId: number;
  roomName: string;
  priceCents: number;
  maxGuests: number;
}) {
  const router = useRouter();
  const today = todayISO();
  const [checkIn, setCheckIn] = useState(addDays(today, 1));
  const [checkOut, setCheckOut] = useState(addDays(today, 3));
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const nights = nightsBetween(checkIn, checkOut);
  const validDates = nights > 0;
  const total = validDates ? nights * priceCents : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validDates) {
      setError("Check-out must be after check-in.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, guestName, guestEmail, checkIn, checkOut }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not create your booking. Please try again.");
        return;
      }
      router.push(`/bookings/${data.booking.id}`);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm text-muted">Reserve</p>
        <h3 className="font-serif text-2xl text-foreground">{roomName}</h3>
        <p className="mt-1 text-sm text-muted">
          <span className="text-lg font-semibold text-foreground">{formatMoney(priceCents)}</span>{" "}
          <span>/ night · up to {maxGuests} guests</span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">Check-in</span>
          <input
            type="date"
            required
            min={today}
            value={checkIn}
            onChange={(e) => {
              setCheckIn(e.target.value);
              if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1));
            }}
            className="w-full rounded-lg border border-line bg-sand/40 px-3 py-2.5 text-sm outline-none focus:border-sea/50 focus:ring-2 focus:ring-sea/10"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">Check-out</span>
          <input
            type="date"
            required
            min={addDays(checkIn, 1)}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full rounded-lg border border-line bg-sand/40 px-3 py-2.5 text-sm outline-none focus:border-sea/50 focus:ring-2 focus:ring-sea/10"
          />
        </label>
      </div>

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">Full name</span>
          <input
            type="text"
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Jane Smith"
            className="w-full rounded-lg border border-line bg-sand/40 px-3 py-2.5 text-sm outline-none placeholder:text-muted/60 focus:border-sea/50 focus:ring-2 focus:ring-sea/10"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">Email address</span>
          <input
            type="email"
            required
            value={guestEmail}
            onChange={(e) => setGuestEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-line bg-sand/40 px-3 py-2.5 text-sm outline-none placeholder:text-muted/60 focus:border-sea/50 focus:ring-2 focus:ring-sea/10"
          />
        </label>
      </div>

      <div className="mt-5 rounded-xl bg-sand/70 px-4 py-3 text-sm">
        <div className="flex items-center justify-between text-muted">
          <span>
            {formatMoney(priceCents)} × {validDates ? nights : 0} night{nights === 1 ? "" : "s"}
          </span>
          <span className="font-medium text-foreground">{formatMoney(total)}</span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
          <span className="font-medium text-foreground">Total</span>
          <span className="text-base font-semibold text-foreground">{formatMoney(total)}</span>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !validDates}
        className="mt-5 w-full rounded-full bg-sea px-5 py-3 text-sm font-semibold text-white transition hover:bg-sea-dark disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Checking availability..." : "Reserve now — hold for 10 min"}
      </button>

      <p className="mt-3 text-center text-xs leading-relaxed text-muted">
        <span className="font-medium text-foreground">First come, first served.</span> We’ll lock
        this room for 10 minutes while you complete payment. If payment isn’t completed, the hold is
        released automatically.
      </p>
    </form>
  );
}
