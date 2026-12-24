"use client";

import { useEffect, useRef, useState } from "react";
import { HOTEL } from "@/lib/hotel";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Give me a hotel tour",
  "Tour the Oceanfront Premium Suite",
  "What rooms are available?",
  "How does booking work?",
];

function renderInline(text: string) {
  // very small markdown-ish renderer: **bold** and line breaks
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function MessageContent({ content }: { content: string }) {
  const blocks = content.split(/\n\n+/);
  return (
    <div className="space-y-2">
      {blocks.map((block, bi) => {
        const lines = block.split("\n");
        const isList = lines.every((l) => /^[-*]\s/.test(l) || l.trim() === "");
        if (isList) {
          return (
            <ul key={bi} className="ml-4 list-disc space-y-1">
              {lines
                .filter((l) => l.trim())
                .map((l, li) => (
                  <li key={li}>{renderInline(l.replace(/^[-*]\s/, ""))}</li>
                ))}
            </ul>
          );
        }
        // numbered list
        const isNum = lines.every((l) => /^\d+\.\s/.test(l) || l.trim() === "");
        if (isNum) {
          return (
            <ol key={bi} className="ml-4 list-decimal space-y-1">
              {lines
                .filter((l) => l.trim())
                .map((l, li) => (
                  <li key={li}>{renderInline(l.replace(/^\d+\.\s/, ""))}</li>
                ))}
            </ol>
          );
        }
        return (
          <p key={bi} className="whitespace-pre-wrap leading-relaxed">
            {lines.map((line, li) => (
              <span key={li}>
                {li > 0 && <br />}
                {renderInline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export default function ChatAssistant({
  initialMessage,
  compact = false,
}: {
  initialMessage?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(!compact);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        initialMessage ||
        `Hi! I'm the ${HOTEL.name} concierge. I can give you a hotel or room tour, check availability, and walk you through booking. What would you like to explore?`,
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json();
      const reply = data?.reply || "Sorry, I couldn't answer that just now. Please try again.";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Sorry - I'm having trouble connecting. Please try again in a moment." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const panel = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line bg-sea-pale/60 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sea text-sm font-semibold text-white">
            A
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{HOTEL.name} Concierge</p>
            <p className="text-xs text-muted">Your guide to rooms &amp; tours</p>
          </div>
        </div>
        {compact && (
          <button
            onClick={() => setOpen(false)}
            className="rounded-md px-2 py-1 text-muted hover:bg-sand hover:text-foreground"
            aria-label="Close chat"
          >
            x
          </button>
        )}
      </div>

      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" style={{ minHeight: 0 }}>
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-sea text-white"
                  : "bg-white text-foreground ring-1 ring-line"
              }`}
            >
              {m.role === "assistant" ? <MessageContent content={m.content} /> : <p className="whitespace-pre-wrap">{m.content}</p>}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-white px-4 py-3 text-sm text-muted ring-1 ring-line">
              <span className="inline-flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted/60 [animation-delay:0ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted/60 [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted/60 [animation-delay:300ms]" />
              </span>
            </div>
          </div>
        )}
      </div>

      {messages.length <= 2 && (
        <div className="flex flex-wrap gap-2 border-t border-line/70 px-4 py-3">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-full border border-line bg-sand px-3 py-1.5 text-xs text-foreground transition hover:border-sea/40 hover:bg-sea-pale"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        className="border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <div className="flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for a tour, check dates..."
            className="min-w-0 flex-1 rounded-full border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none placeholder:text-muted/70 focus:border-sea/50 focus:ring-2 focus:ring-sea/10"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-full bg-sea px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sea-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );

  if (compact) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        {open ? (
          <div className="flex h-[520px] w-[360px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-line bg-[#fbfaf7] shadow-2xl shadow-sea/10">
            {panel}
          </div>
        ) : (
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-3 rounded-full bg-sea px-5 py-3 text-sm font-medium text-white shadow-lg shadow-sea/25 transition hover:bg-sea-dark"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs">A</span>
            Ask the concierge
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-[560px] flex-col overflow-hidden rounded-2xl border border-line bg-[#fbfaf7] shadow-sm">
      {panel}
    </div>
  );
}