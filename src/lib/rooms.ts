import type { Room } from "./types";

export const ROOMS: Room[] = [
  {
    id: 1,
    name: "Deluxe Sea View King",
    slug: "deluxe-sea-view-king",
    description:
      "A spacious king room with a private balcony facing the ocean. Perfect for couples who want sunrise views and a little extra room to breathe.",
    priceCents: 18000,
    capacity: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80",
    ],
    amenities: [
      "King bed",
      "Ocean-view balcony",
      "Rain shower",
      "55\" smart TV",
      "Mini bar",
      "Wi‑Fi",
      "Air conditioning",
    ],
    tourPoints: [
      "Start at the private balcony — slide open the doors and you're greeted by an uninterrupted ocean view, best enjoyed at sunrise.",
      "Inside, a plush king bed with premium linens anchors the room, facing a 55\" smart TV for lazy evenings.",
      "The bathroom features a walk-in rain shower and a lit vanity with complimentary spa amenities.",
      "A cozy seating nook and a well-stocked mini bar make it easy to unwind without leaving your room.",
    ],
  },
  {
    id: 2,
    name: "Garden Twin Retreat",
    slug: "garden-twin-retreat",
    description:
      "Bright and calming, this twin room opens onto our lush garden courtyard. A great pick for friends or colleagues traveling together.",
    priceCents: 14000,
    capacity: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80",
    ],
    amenities: [
      "Two twin beds",
      "Garden view",
      "Work desk",
      "43\" smart TV",
      "Coffee maker",
      "Wi‑Fi",
      "Air conditioning",
    ],
    tourPoints: [
      "This room looks out over the garden courtyard — open the curtains for soft morning light and greenery.",
      "Two comfortable twin beds with crisp linens give everyone their own space.",
      "A dedicated work desk and fast Wi‑Fi make it easy to catch up on emails between adventures.",
      "The ensuite bathroom includes a refreshing shower, fluffy towels, and eco-friendly toiletries.",
    ],
  },
  {
    id: 3,
    name: "Family Suite",
    slug: "family-suite",
    description:
      "A roomy two-bed suite with a living area and space for the whole crew. Bring everyone — there's room to spread out.",
    priceCents: 26000,
    capacity: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    ],
    amenities: [
      "1 king + 2 twin beds",
      "Separate living area",
      "Kitchenette",
      "Two bathrooms",
      "65\" smart TV",
      "Wi‑Fi",
      "Air conditioning",
    ],
    tourPoints: [
      "The suite opens into a bright living area with a sofa and a 65\" smart TV — the perfect family hangout spot.",
      "The master bedroom features a king bed and its own bathroom for a bit of privacy.",
      "A second bedroom with two twin beds gives kids or extra guests their own comfortable space.",
      "A handy kitchenette with a fridge, microwave, and kettle makes snacks and quick breakfasts easy.",
    ],
  },
  {
    id: 4,
    name: "Oceanfront Premium Suite",
    slug: "oceanfront-premium-suite",
    description:
      "Our top-tier suite with panoramic sea views, a soaking tub, and a generous lounge. For when you want the stay to be the destination.",
    priceCents: 42000,
    capacity: 3,
    imageUrl:
      "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1602002418082-a4443e081dd1?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
    ],
    amenities: [
      "King bed + sofa bed",
      "Panoramic ocean view",
      "Soaking tub",
      "Private lounge",
      "Nespresso machine",
      "65\" smart TV",
      "Wi‑Fi",
    ],
    tourPoints: [
      "Floor-to-ceiling windows frame a panoramic view of the bay — the kind you just stare at for a while.",
      "The lounge area has a plush sofa (which converts to a bed), perfect for a third guest or a lazy afternoon.",
      "The spa-style bathroom is the star: a deep soaking tub positioned so you can soak with a view.",
      "Little luxuries round it out — a Nespresso machine, premium bathrobes, and a curated mini bar.",
    ],
  },
];
