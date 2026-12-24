import type { HotelInfo } from "./types";

export const HOTEL: HotelInfo = {
  name: "Azure Hotels and Group",
  tagline: "Where every stay feels like a getaway.",
  description:
    "Azure Hotels and Group is a boutique seaside hotel blending modern comfort with warm, personal service. Whether you're here for a quick escape or a long, lazy holiday, our team (and our AI concierge) will help you feel at home from the moment you arrive.",
  address: "12 Seabreeze Avenue, Clearwater Bay",
  checkInTime: "10:00 AM",
  checkOutTime: "6:00 PM",
  amenities: [
    "Infinity pool with ocean view",
    "Full-service spa & sauna",
    "Seabreeze restaurant & bar",
    "24/7 front desk & concierge",
    "Complimentary high-speed Wi‑Fi",
    "Fitness center",
    "Airport shuttle (on request)",
    "Free on-site parking",
  ],
  tourStops: [
    {
      title: "Welcome Lobby",
      description:
        "Step into our light-filled lobby, scented with coastal botanicals. Our front desk team is available 24/7, and self-serve refreshments are ready while you check in.",
    },
    {
      title: "Infinity Pool & Deck",
      description:
        "Our signature infinity pool overlooks Clearwater Bay. Lounge chairs, cabanas, and poolside service are available from 7:00 AM to 10:00 PM.",
    },
    {
      title: "Seabreeze Restaurant",
      description:
        "Enjoy fresh, locally sourced dishes for breakfast, lunch, and dinner. The bar serves handcrafted cocktails with a sunset view you won't forget.",
    },
    {
      title: "Spa & Wellness",
      description:
        "Unwind at the Azure Spa with massages, facials, and a dry sauna. The fitness center next door is open 24/7 for guests.",
    },
    {
      title: "The Rooms",
      description:
        "Every room is designed for rest: plush bedding, smart climate control, fast Wi‑Fi, and thoughtful touches. Pick a room below and I'll give you a personal tour.",
    },
  ],
  policies: [
    "Bookings are first-come, first-served ",
    "Free cancellation up to 24 hours before check-in.",
    "A valid photo ID is required at check-in.",
    "No smoking inside rooms. Pets are welcome in designated rooms (contact us).",
  ],
};
