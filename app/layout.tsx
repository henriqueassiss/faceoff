import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Faceoff — vote the winner",
  description:
    "Create a faceoff, add competitors with photos, and let the crowd vote the winner. One vote per 30 seconds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-40">
          <div className="glass border-x-0 border-t-0">
            <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
              <Link href="/" className="group flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-2 text-lg shadow-lg shadow-brand/30 transition-transform group-hover:scale-105">
                  🥊
                </span>
                <span className="text-lg font-extrabold tracking-tight">
                  Face<span className="text-gradient">off</span>
                </span>
              </Link>
              <Link
                href="/competitions/new"
                className="rounded-full bg-gradient-to-r from-brand to-brand-2 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition-transform hover:scale-[1.03] active:scale-95"
              >
                + New faceoff
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:py-12">
          {children}
        </main>

        <footer className="border-t border-border/60 py-6 text-center text-xs text-muted">
          Built with Next.js + Supabase · one vote per 30s
        </footer>
      </body>
    </html>
  );
}
