import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { HOTEL } from "@/lib/hotel";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${HOTEL.name} | Book your stay`,
  description:
    "A boutique seaside hotel. Browse rooms, book first-come-first-served with a secure payment hold, and chat with our AI concierge for a guided tour.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-[#fbfaf7]/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="font-serif text-2xl tracking-tight text-sea-dark">
                {HOTEL.name}
              </span>
              <span className="hidden text-xs tracking-[0.2em] text-muted uppercase sm:inline">
                Hotel &amp; Seaside
              </span>
            </Link>
            <nav className="flex items-center gap-6 text-sm text-muted">
              <Link href="/#rooms" className="transition hover:text-sea-dark">
                Rooms
              </Link>
              <Link href="/#tour" className="transition hover:text-sea-dark">
                Hotel tour
              </Link>
              <Link
                href="/#rooms"
                className="rounded-full bg-sea px-4 py-2 font-medium text-white transition hover:bg-sea-dark"
              >
                Book a stay
              </Link>
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line bg-sand">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="font-serif text-base text-foreground">
                {HOTEL.name}
              </span>{" "}
              - {HOTEL.address}
            </p>
            <p>Bookings are first-come, first-served with a 10-minute secure hold.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}