import { NextResponse } from "next/server";
import { confirmPayment } from "@/lib/db";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  // Mock payment: in a real system this would be triggered by a payment provider
  // webhook after a successful charge. Here we confirm directly to simulate payment.
  const result = confirmPayment(id);
  if (!result.ok) {
    const status = result.code === "NOT_FOUND" ? 404 : 409;
    return NextResponse.json(result, { status });
  }
  return NextResponse.json(result);
}
