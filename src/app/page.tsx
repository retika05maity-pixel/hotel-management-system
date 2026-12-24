import Image from "next/image";
import Link from "next/link";
import { getRooms } from "@/lib/db";
import { HOTEL } from "@/lib/hotel";
import { formatMoney } from "@/lib/format";
import ChatAssistant from "@/components/ChatAssistant";

export const dynamic = "force-dynamic";

export default function Home() {
  const rooms = getRooms();

  return (
    <main className="min-h-full">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-sand">
        <div className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1800&q=80"
            alt="Azure hotel and group pool overlooking the sea"
            fill
            priority
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1a2a2e]/75 via-[#1a2a2e]/45 to-[#1a2a2e]/10" />
        </div>
        <div className="relative mx-auto flex max-w-6xl flex-col px-5 py-24 sm:py-32">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.25em] text-white/80">
            Clearwater Bay · Boutique Seaside Hotel
          </p>
          <h1 className="max-w-2xl font-serif text-4xl leading-tight text-white sm:text-6xl">
            A calmer place to land.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">
            {HOTEL.tagline} Book in moments — rooms are held just for you while
            you pay, first come, first served.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="#rooms"
              className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-sea-dark transition hover:bg-sea-pale"
            >
              Explore rooms
            </Link>
            <Link
              href="#concierge"
              className="rounded-full border border-white/50 px-7 py-3 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Talk to the concierge
            </Link>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/80">
            <span className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-300" />
              First-come, first-served booking
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-300" />
              10-minute secure hold
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-300" />
              AI-guided room &amp; hotel tours
            </span>
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-3">
          <div>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-sea-pale text-sea">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="12" cy="12" r="8" />
                <path d="M12 8v4l2.5 2.5" />
              </svg>
            </div>
            <h3 className="font-semibold text-foreground">
              Locked while you pay
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              When you reserve, the room is held for 10 minutes so no one else
              can grab it mid-checkout.
            </p>
          </div>
          <div>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-sea-pale text-sea">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M13 3 4 14h7l-1 7 9-11h-7z" />
              </svg>
            </div>
            <h3 className="font-semibold text-foreground">
              Fair &amp; first-come, first-served
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              No bidding, no surprises. The first guest to reserve an available
              room gets it.
            </p>
          </div>
          <div>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-sea-pale text-sea">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.4-4 8-9 8a10 10 0 0 1-4-.8L3 20l1.2-3.8A7.4 7.4 0 0 1 3 12c0-4.4 4-8 9-8s9 3.6 9 8Z" />
              </svg>
            </div>
            <h3 className="font-semibold text-foreground">
              A concierge that knows the place
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Our AI guide can tour you around the hotel and rooms, check dates,
              and help you book.
            </p>
          </div>
        </div>
      </section>

      {/* Rooms */}
      <section id="rooms" className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-sea">
              Our rooms
            </p>
            <h2 className="mt-2 font-serif text-3xl text-foreground sm:text-4xl">
              Find your space
            </h2>
            <p className="mt-2 max-w-2xl text-muted">
              Every room is first-come, first-served. Pick your dates on the
              room page — if you’re first, we’ll hold it for you.
            </p>
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {rooms.map((room) => (
            <article
              key={room.id}
              className="group overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:shadow-md"
            >
              <Link href={`/rooms/${room.id}`} className="block">
                <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                  <Image
                    src={room.imageUrl}
                    alt={room.name}
                    fill
                    className="object-cover transition duration-500 group-hover:scale-[1.02]"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                  <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-foreground backdrop-blur">
                    Up to {room.capacity} guest{room.capacity > 1 ? "s" : ""}
                  </div>
                </div>
              </Link>
              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-2xl text-foreground">
                      <Link
                        href={`/rooms/${room.id}`}
                        className="hover:text-sea-dark"
                      >
                        {room.name}
                      </Link>
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {room.description}
                    </p>
                  </div>
                  <p className="shrink-0 text-right">
                    <span className="block text-lg font-semibold text-foreground">
                      {formatMoney(room.priceCents)}
                    </span>
                    <span className="text-xs text-muted">/ night</span>
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {room.amenities.slice(0, 4).map((a) => (
                    <span
                      key={a}
                      className="rounded-full bg-sand px-2.5 py-1 text-xs text-muted"
                    >
                      {a}
                    </span>
                  ))}
                  {room.amenities.length > 4 && (
                    <span className="rounded-full bg-sand px-2.5 py-1 text-xs text-muted">
                      +{room.amenities.length - 4} more
                    </span>
                  )}
                </div>
                <div className="mt-5 flex items-center justify-between">
                  <span className="text-xs text-muted">
                    10-min hold at checkout
                  </span>
                  <Link
                    href={`/rooms/${room.id}`}
                    className="rounded-full bg-sea px-5 py-2.5 text-sm font-medium text-white transition hover:bg-sea-dark"
                  >
                    View &amp; reserve
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Hotel tour + concierge */}
      <section id="tour" className="border-y border-line bg-sand/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2 lg:items-start">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-sea">
              Hotel tour
            </p>
            <h2 className="mt-2 font-serif text-3xl text-foreground sm:text-4xl">
              Take a look around {HOTEL.name}
            </h2>
            <p className="mt-3 leading-relaxed text-muted">
              {HOTEL.description}
            </p>

            <div className="mt-8 space-y-5">
              {HOTEL.tourStops.map((stop, i) => (
                <div key={stop.title} className="flex gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sea-pale font-serif text-sm text-sea-dark">
                    {i + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {stop.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {stop.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-xl border border-line bg-white p-5">
              <h3 className="font-semibold text-foreground">Good to know</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                <li>
                  <span className="text-foreground">Check-in:</span>{" "}
                  {HOTEL.checkInTime} &nbsp;·&nbsp;{" "}
                  <span className="text-foreground">Check-out:</span>{" "}
                  {HOTEL.checkOutTime}
                </li>
                <li>
                  <span className="text-foreground">Address:</span>{" "}
                  {HOTEL.address}
                </li>
                {HOTEL.policies.slice(0, 2).map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sea" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div id="concierge" className="lg:sticky lg:top-24">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-sea">
              AI concierge
            </p>
            <h3 className="mb-4 font-serif text-2xl text-foreground">
              Ask for a personal tour
            </h3>
            <p className="mb-5 text-sm leading-relaxed text-muted">
              Our concierge knows every room and the hotel inside out. Ask for a
              tour, check availability for your dates, or get help booking.
            </p>
            <ChatAssistant />
          </div>
        </div>
      </section>
    </main>
  );
}
