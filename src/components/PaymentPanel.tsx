"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatDate, formatMoney } from "@/lib/format";
import type { Booking } from "@/lib/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-razorpay="true"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpay = "true";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PaymentPanel({ initialBooking }: { initialBooking: Booking }) {
  const [booking, setBooking] = useState<Booking>(initialBooking);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configHint, setConfigHint] = useState<string | null>(null);

  useEffect(() => {
    if (booking.status !== "PENDING_PAYMENT") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [booking.status]);

  // When the hold expires on the client, refresh from server to sync status.
  useEffect(() => {
    if (booking.status !== "PENDING_PAYMENT") return;
    const remaining = new Date(booking.expiresAt).getTime() - now;
    if (remaining > 0) return;
    fetch(`/api/bookings/${booking.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.booking) setBooking(d.booking);
      })
      .catch(() => {});
  }, [now, booking.expiresAt, booking.id, booking.status]);

  const remainingMs = useMemo(() => new Date(booking.expiresAt).getTime() - now, [booking.expiresAt, now]);
  const isExpired = booking.status === "PENDING_PAYMENT" && remainingMs <= 0;

  async function refreshBooking() {
    try {
      const r = await fetch(`/api/bookings/${booking.id}`);
      const d = await r.json();
      if (d?.ok && d.booking) setBooking(d.booking);
    } catch {
      // ignore
    }
  }

  async function pay() {
    setError(null);
    setConfigHint(null);
    setLoading(true);
    try {
      const orderRes = await fetch(`/api/bookings/${booking.id}/create-order`, { method: "POST" });
      const orderData = await orderRes.json();

      if (!orderRes.ok || !orderData.ok) {
        if (orderData?.code === "NOT_CONFIGURED") {
          setConfigHint(orderData.error || "Online payment is not configured.");
        } else {
          setError(orderData?.error || "Could not start payment.");
        }
        if (orderData?.booking) setBooking(orderData.booking);
        else await refreshBooking();
        setLoading(false);
        return;
      }

      const scriptOk = await loadRazorpayScript();
      if (!scriptOk || !window.Razorpay) {
        setError("Could not load the Razorpay checkout. Please check your connection and try again.");
        setLoading(false);
        return;
      }

      const options: Record<string, unknown> = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: "Azure Hotels and Group",
        description: `Booking for ${orderData.booking.roomName ?? "room"}`,
        order_id: orderData.order.id,
        prefill: {
          name: orderData.booking.guestName,
          email: orderData.booking.guestEmail,
        },
        notes: {
          bookingId: booking.id,
        },
        theme: {
          color: "#1f6f78",
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch(`/api/bookings/${booking.id}/verify-payment`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.ok) {
              setError(verifyData?.error || "Payment verification failed. If you were charged, contact support with your payment reference.");
              await refreshBooking();
              return;
            }
            setBooking(verifyData.booking);
          } catch {
            setError("Payment was completed but verification failed. Please contact support with your payment reference.");
          } finally {
            setLoading(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
      // loading is cleared by handler or ondismiss
    } catch {
      setError("Something went wrong while starting payment. Please try again.");
      setLoading(false);
    }
  }

  async function cancel() {
    setLoading(true);
    try {
      await fetch(`/api/bookings/${booking.id}/cancel`, { method: "POST" });
      await refreshBooking();
    } finally {
      setLoading(false);
    }
  }

  const statusLabel: Record<string, { text: string; className: string }> = {
    PENDING_PAYMENT: { text: "Locked - awaiting payment", className: "bg-amber-50 text-amber-800 ring-amber-200" },
    CONFIRMED: { text: "Confirmed", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
    CANCELLED: { text: "Cancelled", className: "bg-zinc-100 text-zinc-700 ring-zinc-200" },
    EXPIRED: { text: "Hold expired - released", className: "bg-red-50 text-red-700 ring-red-200" },
  };
  const badge = statusLabel[booking.status] || statusLabel.CANCELLED;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/#rooms" className="text-sm text-muted transition hover:text-sea-dark">
        &larr; Back to rooms
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Booking</p>
          <h1 className="font-serif text-3xl text-foreground sm:text-4xl">
            {booking.status === "CONFIRMED" ? "You're all set" : "Complete your booking"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Booking reference: <span className="font-mono text-foreground">{booking.id.slice(0, 8).toUpperCase()}</span>
          </p>
        </div>
        <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ${badge.className}`}>
          {badge.text}
        </span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">Stay details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-line/70 pb-3">
              <dt className="text-muted">Room</dt>
              <dd className="font-medium text-foreground">{booking.roomName}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line/70 pb-3">
              <dt className="text-muted">Guest</dt>
              <dd className="text-foreground">{booking.guestName} <span className="text-muted">({booking.guestEmail})</span></dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line/70 pb-3">
              <dt className="text-muted">Check-in</dt>
              <dd className="text-foreground">{formatDate(booking.checkIn)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line/70 pb-3">
              <dt className="text-muted">Check-out</dt>
              <dd className="text-foreground">{formatDate(booking.checkOut)}</dd>
            </div>
            <div className="flex justify-between gap-4 pt-1">
              <dt className="font-medium text-foreground">Total</dt>
              <dd className="text-lg font-semibold text-foreground">{formatMoney(booking.totalCents)}</dd>
            </div>
          </dl>

          {booking.status === "CONFIRMED" && (
            <div className="mt-6 rounded-xl bg-emerald-50 px-4 py-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
              <p className="font-semibold">Payment received - your room is confirmed.</p>
              <p className="mt-1 text-emerald-800">
                A confirmation email will be sent to <span className="font-medium">{booking.guestEmail}</span> (if email is configured).
                We look forward to welcoming you.
              </p>
            </div>
          )}

          {(booking.status === "EXPIRED" || booking.status === "CANCELLED") && (
            <div className="mt-6 rounded-xl bg-sand px-4 py-4 text-sm text-muted ring-1 ring-line">
              <p className="font-medium text-foreground">This hold is no longer active.</p>
              <p className="mt-1">
                Because bookings are first-come, first-served, the room has been released for others.
                You can go back and reserve it again if it&apos;s still available.
              </p>
              <Link
                href="/#rooms"
                className="mt-3 inline-flex rounded-full bg-sea px-4 py-2 text-sm font-medium text-white hover:bg-sea-dark"
              >
                Browse rooms
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">Payment</h2>

          {booking.status === "PENDING_PAYMENT" && !isExpired && (
            <>
              <div className="mt-4 rounded-xl bg-amber-50 px-4 py-4 ring-1 ring-amber-200">
                <p className="text-sm font-medium text-amber-900">Your room is locked for you</p>
                <p className="mt-1 text-sm text-amber-800">
                  Complete payment before the timer runs out, or the hold will be released.
                </p>
                <div className="mt-3 flex items-end justify-between">
                  <span className="text-xs uppercase tracking-wide text-amber-700">Hold expires in</span>
                  <span className="font-mono text-2xl font-semibold text-amber-900">{formatRemaining(remainingMs)}</span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-amber-200/70">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-1000"
                    style={{ width: `${Math.max(0, Math.min(100, (remainingMs / (10 * 60 * 1000)) * 100))}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 space-y-3 text-sm text-muted">
                <p>
                  Pay securely via <span className="font-medium text-foreground">Razorpay</span> (UPI, cards, netbanking, wallets).
                  Your booking is confirmed only after successful payment.
                </p>
              </div>

              {configHint && (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  <p className="font-medium">Payment setup needed</p>
                  <p className="mt-1">{configHint}</p>
                  <p className="mt-1 text-xs">Add your Razorpay test keys to <code className="font-mono">.env.local</code> and restart the dev server.</p>
                </div>
              )}

              {error && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                onClick={pay}
                disabled={loading}
                className="mt-5 w-full rounded-full bg-sea px-5 py-3 text-sm font-semibold text-white transition hover:bg-sea-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Opening secure payment..." : `Pay ${formatMoney(booking.totalCents)} securely`}
              </button>
              <button
                onClick={cancel}
                disabled={loading}
                className="mt-2 w-full rounded-full border border-line px-5 py-2.5 text-sm font-medium text-muted transition hover:bg-sand hover:text-foreground disabled:opacity-50"
              >
                Cancel hold
              </button>
              <p className="mt-3 text-center text-xs text-muted">
                First come, first served - your room is only yours once payment is confirmed.
              </p>
            </>
          )}

          {booking.status === "PENDING_PAYMENT" && isExpired && (
            <div className="mt-4 rounded-xl bg-red-50 px-4 py-4 text-sm text-red-800 ring-1 ring-red-200">
              <p className="font-semibold">Hold expired</p>
              <p className="mt-1">The 10-minute hold has ended and the room was released. Please book again.</p>
              <Link href="/#rooms" className="mt-3 inline-flex rounded-full bg-sea px-4 py-2 text-sm font-medium text-white hover:bg-sea-dark">
                Back to rooms
              </Link>
            </div>
          )}

          {booking.status === "CONFIRMED" && (
            <div className="mt-4 space-y-3 text-sm text-muted">
              <p>
                <span className="font-medium text-foreground">Paid on:</span>{" "}
                {booking.paidAt ? new Date(booking.paidAt).toLocaleString() : "-"}
              </p>
              <p>
                Need help with your stay? Use the concierge chat on the home page - it can give you a tour
                and answer questions about the hotel.
              </p>
              <Link href="/" className="inline-flex rounded-full border border-line px-4 py-2 text-sm font-medium text-foreground hover:bg-sand">
                Go to home
              </Link>
            </div>
          )}

          {(booking.status === "EXPIRED" || booking.status === "CANCELLED") && (
            <p className="mt-4 text-sm text-muted">
              No payment was taken. The room is available for other guests.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
