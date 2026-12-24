import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRoomById } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import BookingForm from "@/components/BookingForm";
import ChatAssistant from "@/components/ChatAssistant";

export const dynamic = "force-dynamic";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const roomId = Number(id);
  const room = Number.isInteger(roomId) ? getRoomById(roomId) : undefined;
  if (!room) notFound();

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <Link href="/#rooms" className="text-sm text-muted transition hover:text-sea-dark">
        &larr; All rooms
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand">
            <Image
              src={room.imageUrl}
              alt={room.name}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 60vw"
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {room.gallery.slice(1, 3).map((img, i) => (
              <div key={i} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sand">
                <Image
                  src={img}
                  alt={`${room.name} view ${i + 2}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 50vw, 30vw"
                />
              </div>
            ))}
          </div>

          <div className="mt-8">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-sea">Room details</p>
            <h1 className="mt-2 font-serif text-4xl text-foreground">{room.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
              <span className="font-semibold text-foreground">{formatMoney(room.priceCents)} <span className="font-normal text-muted">/ night</span></span>
              <span className="h-1 w-1 rounded-full bg-line" />
              <span>Up to {room.capacity} guest{room.capacity > 1 ? "s" : ""}</span>
              <span className="h-1 w-1 rounded-full bg-line" />
              <span className="text-sea">First come, first served</span>
            </div>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">{room.description}</p>
          </div>

          <div className="mt-8">
            <h2 className="font-serif text-2xl text-foreground">Amenities</h2>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {room.amenities.map((a) => (
                <li key={a} className="flex items-center gap-2 text-sm text-muted">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sea-pale text-sea">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="m5 12 4 4 10-9"/></svg>
                  </span>
                  {a}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-10 rounded-2xl border border-line bg-sand/50 p-6">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-sea">Room tour</p>
            <h2 className="mt-2 font-serif text-2xl text-foreground">A quick look inside</h2>
            <div className="mt-5 space-y-5">
              {room.tourPoints.map((point, i) => (
                <div key={i} className="flex gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white font-serif text-sm text-sea-dark ring-1 ring-line">
                    {i + 1}
                  </div>
                  <p className="pt-1 text-sm leading-relaxed text-muted">{point}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-sea">Ask the concierge</p>
            <h2 className="mt-2 font-serif text-2xl text-foreground">Want a guided tour of this room?</h2>
            <p className="mt-2 mb-4 text-sm text-muted">
              Our AI concierge can walk you through the {room.name}, check availability, and help you book.
            </p>
            <ChatAssistant
              initialMessage={`Hi! I can give you a personal tour of the ${room.name}, check availability for your dates, or answer any questions about this room. What would you like to know?`}
            />
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <BookingForm
            roomId={room.id}
            roomName={room.name}
            priceCents={room.priceCents}
            maxGuests={room.capacity}
          />
          <div className="mt-4 rounded-xl border border-line bg-sand/50 p-4 text-sm text-muted">
            <p className="font-medium text-foreground">How the hold works</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>You reserve — we lock the room atomically (first come, first served).</li>
              <li>You get 10 minutes to complete payment.</li>
              <li>Pay in time = confirmed. Time runs out = hold released.</li>
            </ol>
          </div>
        </div>
      </div>
    </main>
  );
}
