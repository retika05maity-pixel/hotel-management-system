import { notFound } from "next/navigation";
import { getBooking } from "@/lib/db";
import PaymentPanel from "@/components/PaymentPanel";

export const dynamic = "force-dynamic";

export default async function BookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const booking = getBooking(id);
  if (!booking) notFound();

  return (
    <main className="min-h-full">
      <PaymentPanel initialBooking={booking} />
    </main>
  );
}
