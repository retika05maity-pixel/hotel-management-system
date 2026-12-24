import { HOTEL } from "./hotel";
import { getAvailableRooms, getRoomById, getRooms } from "./db";
import { formatMoney, isValidDate, todayISO, addDays } from "./format";
import type { Room } from "./types";

export type ChatMessage = { role: "user" | "assistant"; content: string };

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function findRoomByText(text: string): Room | undefined {
  const n = normalize(text);
  const rooms = getRooms();
  // direct name/slug/keyword matches
  for (const r of rooms) {
    const name = normalize(r.name);
    const slug = r.slug.replace(/-/g, " ");
    if (n.includes(name) || n.includes(slug)) return r;
  }
  // keyword heuristics
  if (n.includes("family") || n.includes("suite") && n.includes("family")) return rooms.find((r) => r.id === 3);
  if (n.includes("premium") || n.includes("oceanfront") || n.includes("panoramic")) return rooms.find((r) => r.id === 4);
  if (n.includes("garden") || n.includes("twin")) return rooms.find((r) => r.id === 2);
  if (n.includes("deluxe") || n.includes("king") || n.includes("sea view") || n.includes("balcony")) return rooms.find((r) => r.id === 1);
  return undefined;
}

function parseDates(text: string): { checkIn?: string; checkOut?: string } {
  // ISO dates like 2026-12-01
  const iso = text.match(/\d{4}-\d{2}-\d{2}/g) ?? [];
  const first = iso[0];
  const second = iso[1];
  if (first && second && isValidDate(first) && isValidDate(second)) {
    return { checkIn: first, checkOut: second };
  }
  if (first && isValidDate(first)) {
    return { checkIn: first, checkOut: addDays(first, 1) };
  }
  return {};
}

function roomSummary(r: Room): string {
  return `- **${r.name}** (up to ${r.capacity} guests) — ${formatMoney(r.priceCents)}/night. ${r.description}`;
}

function roomTour(r: Room): string {
  const points = r.tourPoints.map((p, i) => `${i + 1}. ${p}`).join("\n");
  return [
    `Welcome to the **${r.name}** — let me show you around:`,
    "",
    points,
    "",
    `**Amenities:** ${r.amenities.join(", ")}.`,
    `**Rate:** ${formatMoney(r.priceCents)} per night (up to ${r.capacity} guests).`,
    "",
    `Want to book this room? Pick your dates on the room page and I'll make sure it's held for you while you pay. You can also ask me to check availability for specific dates.`,
  ].join("\n");
}

function hotelTour(): string {
  const stops = HOTEL.tourStops
    .map((s, i) => `**${i + 1}. ${s.title}** — ${s.description}`)
    .join("\n\n");
  return [
    `Welcome to **${HOTEL.name}**! Here's a quick tour:`,
    "",
    stops,
    "",
    `**Good to know:** Check-in is at ${HOTEL.checkInTime}, check-out at ${HOTEL.checkOutTime}.`,
    `If you'd like, ask me for a tour of a specific room (e.g., "tour the Deluxe Sea View King") or tell me your dates and I'll show what's available.`,
  ].join("\n");
}

function availabilityAnswer(text: string): string {
  const { checkIn, checkOut } = parseDates(text);
  const room = findRoomByText(text);
  if (!checkIn || !checkOut) {
    const today = todayISO();
    const sampleIn = addDays(today, 7);
    const sampleOut = addDays(today, 9);
    const available = getAvailableRooms(sampleIn, sampleOut);
    return [
      `I can check availability for you. Which dates do you have in mind? (Please use YYYY-MM-DD, e.g. check-in ${sampleIn}, check-out ${sampleOut}.)`,
      "",
      `For example, for **${sampleIn} → ${sampleOut}** we currently have ${available.length} room(s) available:`,
      ...available.map((r) => `- ${r.name} — ${formatMoney(r.priceCents)}/night`),
    ].join("\n");
  }

  if (checkOut <= checkIn) {
    return "It looks like the check-out date is not after the check-in date. Could you double-check your dates?";
  }

  if (room) {
    const available = getAvailableRooms(checkIn, checkOut).some((r) => r.id === room.id);
    if (available) {
      const nights =
        (new Date(checkOut + "T00:00:00").getTime() - new Date(checkIn + "T00:00:00").getTime()) /
        (1000 * 60 * 60 * 24);
      const total = formatMoney(nights * room.priceCents);
      return `Good news — **${room.name}** is available for **${checkIn} → ${checkOut}** (${nights} night(s), ${total} total). To secure it, open the room page and click "Reserve now". Your booking is **first-come, first-served** and we'll hold it for 10 minutes while you complete payment.`;
    }
    const alternatives = getAvailableRooms(checkIn, checkOut);
    const altText =
      alternatives.length > 0
        ? `Here are rooms that *are* available for those dates:\n${alternatives.map(roomSummary).join("\n")}`
        : "Unfortunately no rooms are available for those dates. Try different dates and I'll check again.";
    return `**${room.name}** is not available for **${checkIn} → ${checkOut}** (it may already be booked or on hold). ${altText}`;
  }

  const available = getAvailableRooms(checkIn, checkOut);
  if (available.length === 0) {
    return `I couldn't find any rooms available for **${checkIn} → ${checkOut}**. If your dates are flexible, tell me another range and I'll check.`;
  }
  return [
    `For **${checkIn} → ${checkOut}**, these rooms are available right now (first come, first served):`,
    "",
    ...available.map(roomSummary),
    "",
    `To book, open a room and reserve it — we'll lock it for 10 minutes while you complete payment.`,
  ].join("\n");
}

function bookingHow(): string {
  return [
    `**How booking works at ${HOTEL.name} (first come, first served):**`,
    "",
    "1. **Pick a room and dates** - browse the rooms and choose your check-in/check-out.",
    "2. **Reserve (lock)** - when you click Reserve, we check availability atomically. If you got there first, the room is **locked for you for 10 minutes** (status: pending payment) so no one else can take it.",
    "3. **Complete payment** - pay securely online (UPI, card, netbanking, wallets) within the 10-minute hold to confirm your booking.",
    "4. **Confirmed!** - once payment is verified, your booking is confirmed. If the hold expires before payment, the room is released automatically for others.",
    "",
    "This means the fastest guest wins - so once you reserve, complete payment promptly to keep your room.",
  ].join("\n");
}
export function generateReply(messages: ChatMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const text = lastUser?.content ?? "";
  const n = normalize(text);

  const wantsTour = /(tour|show me around|walk me|look around|guide)/.test(n);
  const wantsHotelTour = wantsTour && /(hotel|property|around|lobby|pool|spa|restaurant|place)/.test(n) && !findRoomByText(text);
  const wantsRoomTour = wantsTour && !!findRoomByText(text);
  const wantsAvailability = /(availab|free|open|vacan|check in|checkin|dates|stay)/.test(n) && (/\d{4}-\d{2}-\d{2}/.test(text) || /(availab|free|vacan)/.test(n));
  const wantsBooking = /(book|reserve|reservation|hold|lock|payment|pay|first come|confirm)/.test(n);
  const wantsRooms = /(room|rooms|suite|options|which room|what do you have|types)/.test(n);
  const wantsPrice = /(price|cost|rate|how much|cheap|expensive|night)/.test(n);
  const wantsPolicy = /(policy|policies|cancel|cancellation|check in time|check out time|pet|smok|parking|wifi)/.test(n);
  const wantsAmenity = /(amenit|pool|spa|gym|fitness|restaurant|breakfast|bar|wifi|parking|shuttle)/.test(n);
  const greeting = /^(hi|hello|hey|good morning|good afternoon|good evening|yo)\b/.test(n);

  if (wantsHotelTour) return hotelTour();
  if (wantsRoomTour) {
    const room = findRoomByText(text)!;
    return roomTour(room);
  }
  if (wantsAvailability) return availabilityAnswer(text);
  if (wantsBooking) return bookingHow();
  if (wantsPolicy) {
    return [
      `Here are **${HOTEL.name}**'s key policies:`,
      "",
      ...HOTEL.policies.map((p) => `- ${p}`),
      "",
      `Check-in: ${HOTEL.checkInTime} | Check-out: ${HOTEL.checkOutTime}.`,
      "Anything else you'd like to know?",
    ].join("\n");
  }
  if (wantsAmenity && !wantsRooms) {
    return [
      `**${HOTEL.name}** amenities include:`,
      "",
      ...HOTEL.amenities.map((a) => `- ${a}`),
      "",
      `Want a tour of the hotel, or would you like to see our rooms?`,
    ].join("\n");
  }
  if (wantsRooms || wantsPrice) {
    const room = findRoomByText(text);
    if (room && !/(all|options|what do you have|list|rooms)/.test(n)) {
      return roomSummary(room) + "\n\nAsk me for a \"tour of " + room.name + "\" if you'd like a closer look, or give me dates to check availability.";
    }
    return [
      `Here are our rooms at **${HOTEL.name}**:`,
      "",
      ...getRooms().map(roomSummary),
      "",
      `All bookings are **first-come, first-served** with a 10-minute payment hold. Tell me your dates (YYYY-MM-DD) and I can check availability, or ask for a tour of any room.`,
    ].join("\n");
  }
  if (greeting || n.length < 4) {
    return [
      `Hi! I'm the **${HOTEL.name}** concierge. I can help you with:`,
      "",
      "- A **hotel tour** or a **room tour** (try: \"give me a hotel tour\" or \"tour the Oceanfront Premium Suite\")",
      "- **Checking availability** (tell me your dates, e.g. 2026-12-01 to 2026-12-03)",
      "- **Room options & pricing**",
      "- **How booking works** (first-come, first-served with a 10-minute payment hold)",
      "",
      "What would you like to explore?",
    ].join("\n");
  }

  // Fallback: be helpful and nudge toward core actions.
  const room = findRoomByText(text);
  if (room) {
    return roomSummary(room) + "\n\nI can give you a tour of this room, check availability for your dates, or explain how to book it.";
  }
  return [
    `I can help with room tours, availability, pricing, and booking at **${HOTEL.name}**.`,
    "",
    "Try asking things like:",
    "- \"Give me a hotel tour\"",
    "- \"Tour the Family Suite\"",
    "- \"Is the Deluxe Sea View King available 2026-12-01 to 2026-12-03?\"",
    "- \"How does booking work?\"",
  ].join("\n");
}
