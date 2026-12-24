import { NextResponse } from "next/server";
import { generateReply, type ChatMessage } from "@/lib/assistant";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const messages = Array.isArray(body?.messages) ? (body.messages as ChatMessage[]) : [];
    // Basic guard: keep only user/assistant string messages, cap length.
    const safe: ChatMessage[] = messages
      .filter(
        (m) =>
          m &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string",
      )
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    const reply = generateReply(safe);
    return NextResponse.json({ ok: true, reply });
  } catch {
    return NextResponse.json({ ok: false, error: "Assistant unavailable." }, { status: 500 });
  }
}
