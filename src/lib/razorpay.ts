import crypto from "crypto";

export function getRazorpayKeys() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

export function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", params.keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(params.signature));
  } catch {
    return false;
  }
}

export type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status: string;
};

export async function createRazorpayOrder(params: {
  amountPaise: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ ok: true; order: RazorpayOrder } | { ok: false; error: string }> {
  const keys = getRazorpayKeys();
  if (!keys) return { ok: false, error: "Payment is not configured. Missing Razorpay keys." };

  const auth = Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: params.currency,
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.id) {
    const msg =
      (data && (data.error?.description || data.error?.reason)) ||
      "Could not create payment order.";
    return { ok: false, error: msg };
  }

  return {
    ok: true,
    order: {
      id: data.id as string,
      amount: data.amount as number,
      currency: data.currency as string,
      receipt: data.receipt as string | undefined,
      status: data.status as string,
    },
  };
}
