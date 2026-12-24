export type BookingStatus = "PENDING_PAYMENT" | "CONFIRMED" | "CANCELLED" | "EXPIRED";

export type Room = {
  id: number;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  capacity: number;
  imageUrl: string;
  gallery: string[];
  amenities: string[];
  tourPoints: string[];
};

export type Booking = {
  id: string;
  roomId: number;
  roomName?: string;
  guestName: string;
  guestEmail: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  status: BookingStatus;
  totalCents: number;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
};

export type HotelInfo = {
  name: string;
  tagline: string;
  description: string;
  address: string;
  checkInTime: string;
  checkOutTime: string;
  amenities: string[];
  tourStops: { title: string; description: string }[];
  policies: string[];
};
