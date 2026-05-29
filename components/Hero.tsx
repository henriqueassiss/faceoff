"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export default function Hero() {
  return (
    <section className="relative overflow-hidden rounded-[2rem] glass px-6 py-14 sm:px-12 sm:py-20">
      <div className="pointer-events-none absolute -inset-40 -z-10 aurora" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-2xl"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-white/5 px-3 py-1 text-xs font-medium text-muted">
          <span className="size-1.5 animate-pulse rounded-full bg-accent" />
          Crowd-judged · one vote / 30s
        </span>

        <h1 className="mt-5 text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
          Settle it with a <span className="text-gradient">Faceoff</span>.
        </h1>
        <p className="mt-4 max-w-lg text-base text-muted sm:text-lg">
          Pick a subject, add the contenders with their photos, and let the crowd
          crown a winner — live vote counts, no sign-up needed.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/competitions/new"
            className="rounded-full bg-gradient-to-r from-brand to-brand-2 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-brand/30 transition-transform hover:scale-[1.03] active:scale-95"
          >
            Create a faceoff
          </Link>
          <a
            href="#live"
            className="rounded-full border border-border bg-white/5 px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-white/10"
          >
            Browse live
          </a>
        </div>
      </motion.div>
    </section>
  );
}
