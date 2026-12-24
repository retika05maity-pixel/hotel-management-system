import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { ROOMS } from "./rooms";
import type { Booking, BookingStatus, Room } from "./types";
import { nightsBetween } from "./format";

const HOLD_MINUTES = 10;

type BookingRow = {
  id: string;
  room_id: number;
  guest_name: string;
  guest_email: string;
  check_in: string;
  check_out: string;
  status: BookingStatus;
  total_cents: number;
  created_at: string;
  expires_at: string;
  paid_at: string | null;
  room_name?: string;
};

function getDb(): Database.Database {
  const g = globalThis as unknown as { __hotelDb?: Database.Database };
  if (g.__hotelDb) return g.__hotelDb;

  const dataDir = path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, "hotel.db");
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      capacity INTEGER NOT NULL,
      image_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      room_id INTEGER NOT NULL REFERENCES rooms(id),
      guest_name TEXT NOT NULL,
      guest_email TEXT NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      status TEXT NOT NULL,
      total_cents INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      paid_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_room_dates
      ON bookings(room_id, status, check_in, check_out);
  `);

  const insertRoom = db.prepare(`
    INSERT OR IGNORE INTO rooms (id, name, slug, description, price_cents, capacity, image_url)
    VALUES (@id, @name, @slug, @description, @price_cents, @capacity, @image_url)
  `);
  const seed = db.transaction((rooms: Room[]) => {
    for (const r of rooms) {
      insertRoom.run({
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description,
        price_cents: r.priceCents,
        capacity: r.capacity,
        image_url: r.imageUrl,
      });
    }
  });
  seed(ROOMS);

  g.__hotelDb = db;
  return db;
}

function rowToBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    roomId: row.room_id,
    roomName: row.room_name,
    guestName: row.guest_name,
    guestEmail: row.guest_email,
    checkIn: row.check_in,
    checkOut: row.check_out,
    status: row.status,
    totalCents: row.total_cents,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    paidAt: row.paid_at,
  };
}

export function expireStaleBookings(): number {
  const db = getDb();
  const now = new Date().toISOString();
  const info = db
    .prepare(
      `UPDATE bookings SET status = 'EXPIRED'
       WHERE status = 'PENDING_PAYMENT' AND expires_at <= ?`,
    )
    .run(now);
  return info.changes;
}

export function getRooms(): Room[] {
  // Static rich data (gallery/tour) merged with DB record presence.
  return ROOMS;
}

export function getRoomById(id: number): Room | undefined {
  return ROOMS.find((r) => r.id === id);
}

export function isRoomAvailable(
  roomId: number,
  checkIn: string,
  checkOut: string,
  excludeBookingId?: string,
): boolean {
  const db = getDb();
  expireStaleBookings();
  const now = new Date().toISOString();
  // Overlap: existing.check_in < requested.checkOut AND existing.check_out > requested.checkIn
  // A booking blocks if CONFIRMED, or PENDING_PAYMENT and not yet expired.
  const row = db
    .prepare(
      `SELECT 1 as one FROM bookings
       WHERE room_id = ?
         AND id != ?
         AND check_in < ? AND check_out > ?
         AND (status = 'CONFIRMED' OR (status = 'PENDING_PAYMENT' AND expires_at > ?))
       LIMIT 1`,
    )
    .get(roomId, excludeBookingId ?? "", checkOut, checkIn, now) as { one: number } | undefined;
  return !row;
}

export function getAvailableRooms(checkIn: string, checkOut: string): Room[] {
  return ROOMS.filter((r) => isRoomAvailable(r.id, checkIn, checkOut));
}

// A small wrapper to run the transaction in IMMEDIATE mode for atomicity.
function runImmediate<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: string; code: "UNAVAILABLE" | "INVALID" | "NOT_FOUND" };

export function createBookingAtomic(input: {
  roomId: number;
  guestName: string;
  guestEmail: string;
  checkIn: string;
  checkOut: string;
}): CreateBookingResult {
  const room = getRoomById(input.roomId);
  if (!room) return { ok: false, error: "Room not found.", code: "NOT_FOUND" };

  const nights = nightsBetween(input.checkIn, input.checkOut);
  if (!(nights > 0)) {
    return { ok: false, error: "Check-out must be after check-in.", code: "INVALID" };
  }
  if (nights > 30) {
    return { ok: false, error: "Stays longer than 30 nights require contacting the hotel.", code: "INVALID" };
  }
  const guestName = input.guestName.trim();
  const guestEmail = input.guestEmail.trim();
  if (guestName.length < 2) return { ok: false, error: "Please enter your full name.", code: "INVALID" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
    return { ok: false, error: "Please enter a valid email address.", code: "INVALID" };
  }

  const db = getDb();
  return runImmediate(() => {
    expireStaleBookings();
    const now = new Date();
    const nowIso = now.toISOString();

    const conflict = db
      .prepare(
        `SELECT 1 as one FROM bookings
         WHERE room_id = ?
           AND check_in < ? AND check_out > ?
           AND (status = 'CONFIRMED' OR (status = 'PENDING_PAYMENT' AND expires_at > ?))
         LIMIT 1`,
      )
      .get(input.roomId, input.checkOut, input.checkIn, nowIso) as { one: number } | undefined;

    if (conflict) {
      return {
        ok: false as const,
        error:
          "Sorry — this room was just booked for those dates (first come, first served). Please pick another room or different dates.",
        code: "UNAVAILABLE" as const,
      };
    }

    const id = randomUUID();
    const expiresAt = new Date(now.getTime() + HOLD_MINUTES * 60 * 1000).toISOString();
    const totalCents = nights * room.priceCents;

    db.prepare(
      `INSERT INTO bookings (id, room_id, guest_name, guest_email, check_in, check_out, status, total_cents, created_at, expires_at, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING_PAYMENT', ?, ?, ?, NULL)`,
    ).run(id, input.roomId, guestName, guestEmail, input.checkIn, input.checkOut, totalCents, nowIso, expiresAt);

    const booking: Booking = {
      id,
      roomId: input.roomId,
      roomName: room.name,
      guestName,
      guestEmail,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      status: "PENDING_PAYMENT",
      totalCents,
      createdAt: nowIso,
      expiresAt,
      paidAt: null,
    };
    return { ok: true as const, booking };
  });
}

export function getBooking(id: string): Booking | null {
  const db = getDb();
  expireStaleBookings();
  const row = db
    .prepare(
      `SELECT b.*, r.name as room_name FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       WHERE b.id = ?`,
    )
    .get(id) as BookingRow | undefined;
  return row ? rowToBooking(row) : null;
}

export type PayResult =
  | { ok: true; booking: Booking; newlyConfirmed: boolean }
  | { ok: false; error: string; code: "NOT_FOUND" | "EXPIRED" | "NOT_PAYABLE" };

export function confirmPayment(bookingId: string): PayResult {
  const db = getDb();
  return runImmediate(() => {
    expireStaleBookings();
    const row = db
      .prepare(`SELECT b.*, r.name as room_name FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE b.id = ?`)
      .get(bookingId) as BookingRow | undefined;
    if (!row) return { ok: false as const, error: "Booking not found.", code: "NOT_FOUND" as const };

    if (row.status === "CONFIRMED") {
      return { ok: true as const, booking: rowToBooking(row), newlyConfirmed: false };
    }
    if (row.status !== "PENDING_PAYMENT") {
      return {
        ok: false as const,
        error: `This booking cannot be paid (status: ${row.status.toLowerCase()}).`,
        code: "NOT_PAYABLE" as const,
      };
    }
    const now = new Date();
    if (new Date(row.expires_at) <= now) {
      db.prepare(`UPDATE bookings SET status = 'EXPIRED' WHERE id = ?`).run(bookingId);
      return {
        ok: false as const,
        error: "Your payment hold expired. The room was released (first come, first served). Please book again.",
        code: "EXPIRED" as const,
      };
    }

    const paidAt = now.toISOString();
    db.prepare(`UPDATE bookings SET status = 'CONFIRMED', paid_at = ? WHERE id = ?`).run(paidAt, bookingId);
    const updated = db
      .prepare(`SELECT b.*, r.name as room_name FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE b.id = ?`)
      .get(bookingId) as BookingRow;
    return { ok: true as const, booking: rowToBooking(updated), newlyConfirmed: true };
  });
}

export function cancelBooking(bookingId: string): { ok: true } | { ok: false; error: string } {
  const db = getDb();
  return runImmediate(() => {
    expireStaleBookings();
    const row = db.prepare(`SELECT status FROM bookings WHERE id = ?`).get(bookingId) as { status: BookingStatus } | undefined;
    if (!row) return { ok: false as const, error: "Booking not found." };
    if (row.status === "CONFIRMED" || row.status === "PENDING_PAYMENT") {
      db.prepare(`UPDATE bookings SET status = 'CANCELLED' WHERE id = ?`).run(bookingId);
    }
    return { ok: true as const };
  });
}

export function getHoldMinutes(): number {
  return HOLD_MINUTES;
}
