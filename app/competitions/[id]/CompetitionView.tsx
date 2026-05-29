"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { createClient } from "@/lib/supabase/client";
import { getDeviceId } from "@/lib/device";
import CooldownRing from "@/components/CooldownRing";
import type { Competition, CompetitorWithVotes, VoteCount } from "@/lib/types";

const ACCENTS = [
  "from-violet-500 to-fuchsia-500",
  "from-cyan-400 to-blue-500",
  "from-rose-500 to-orange-400",
  "from-emerald-400 to-teal-500",
  "from-amber-400 to-pink-500",
  "from-indigo-500 to-purple-500",
];

export default function CompetitionView({
  competition,
  initialCompetitors,
}: {
  competition: Competition;
  initialCompetitors: CompetitorWithVotes[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [competitors, setCompetitors] =
    useState<CompetitorWithVotes[]>(initialCompetitors);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [lastVoted, setLastVoted] = useState<string | null>(null);

  const total = competitors.reduce((s, c) => s + c.votes, 0);
  const max = competitors.reduce((m, c) => Math.max(m, c.votes), 0);
  const remaining = cooldownUntil
    ? Math.max(0, Math.ceil((cooldownUntil - now) / 1000))
    : 0;
  const onCooldown = remaining > 0;

  // tick during cooldown
  useEffect(() => {
    if (!cooldownUntil) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [cooldownUntil]);

  const applyCounts = useCallback((counts: VoteCount[]) => {
    const byId = new Map(counts.map((c) => [c.competitor_id, c.votes]));
    setCompetitors((prev) =>
      prev.map((c) => ({ ...c, votes: byId.get(c.id) ?? c.votes })),
    );
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from("competitor_vote_counts")
      .select("competitor_id, votes")
      .eq("competition_id", competition.id);
    if (data) applyCounts(data as VoteCount[]);
  }, [supabase, competition.id, applyCounts]);

  // light polling (no realtime) + refresh on focus
  useEffect(() => {
    const poll = setInterval(refresh, 4000);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  function burst(el: HTMLElement | null) {
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    confetti({
      particleCount: 70,
      spread: 65,
      startVelocity: 38,
      origin: {
        x: (r.left + r.width / 2) / window.innerWidth,
        y: (r.top + r.height / 2) / window.innerHeight,
      },
      colors: ["#a855f7", "#ec4899", "#22d3ee", "#fbbf24"],
      disableForReducedMotion: true,
    });
  }

  async function vote(id: string, btn: HTMLElement | null) {
    if (onCooldown || pending) return;
    setPending(id);
    // optimistic bump
    setCompetitors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, votes: c.votes + 1 } : c)),
    );
    try {
      const deviceId = getDeviceId();
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ competitorId: id, deviceId }),
      });
      const json = await res.json();

      if (res.status === 429) {
        const secs = json.retryAfter ?? 30;
        await refresh();
        setCooldownUntil(Date.now() + secs * 1000);
        setNow(Date.now());
        setToast(`Hold on — you can vote again in ${secs}s.`);
        return;
      }
      if (!res.ok) throw new Error(json.error ?? "VOTE_FAILED");

      if (json.counts) applyCounts(json.counts as VoteCount[]);
      setLastVoted(id);
      burst(btn);
      setCooldownUntil(Date.now() + 30_000);
      setNow(Date.now());
    } catch {
      // rollback optimistic bump
      await refresh();
      setToast("Could not record your vote. Try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
      >
        ← All faceoffs
      </Link>

      {/* Subject hero */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass relative overflow-hidden rounded-[2rem]"
      >
        <div className="relative aspect-[21/9] w-full sm:aspect-[3/1]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={competition.subject_image_url}
            alt={competition.title}
            className="size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
            <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-5xl">
              {competition.title}
            </h1>
            {competition.description && (
              <p className="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">
                {competition.description}
              </p>
            )}
            <p className="mt-3 text-sm font-semibold text-white/70">
              <span aria-live="polite" className="text-ink">
                {total.toLocaleString()}
              </span>{" "}
              total votes
            </p>
          </div>
        </div>
      </motion.section>

      {/* Cooldown banner */}
      <AnimatePresence>
        {onCooldown && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass flex items-center gap-3 rounded-2xl px-4 py-3"
          >
            <CooldownRing remaining={remaining} />
            <div className="text-sm">
              <p className="font-semibold">Vote recorded 🎉</p>
              <p className="text-muted">Next vote unlocks in {remaining}s.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Competitors */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {competitors.map((c, i) => {
          const pct = total > 0 ? Math.round((c.votes / total) * 100) : 0;
          const isLeader = total > 0 && c.votes === max;
          const accent = ACCENTS[i % ACCENTS.length];
          return (
            <motion.article
              layout
              key={c.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.05, 0.4), type: "spring", stiffness: 140, damping: 18 }}
              className={`glass relative overflow-hidden rounded-3xl p-4 transition-shadow ${
                isLeader ? "ring-2 ring-gold/70 shadow-[0_0_40px_-8px_rgba(251,191,36,0.45)]" : ""
              }`}
            >
              <AnimatePresence>
                {isLeader && (
                  <motion.div
                    initial={{ scale: 0, rotate: -20, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 16 }}
                    className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-black shadow-lg"
                  >
                    <motion.span
                      animate={{ rotate: [0, -10, 10, 0] }}
                      transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
                    >
                      👑
                    </motion.span>
                    Leading
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex gap-4">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl sm:size-24">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image_url} alt={c.name} className="size-full object-cover" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="truncate text-lg font-bold">{c.name}</h3>
                    <span className="shrink-0 text-sm font-bold tabular-nums text-muted">
                      {pct}%
                    </span>
                  </div>

                  {/* tally bar */}
                  <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      className={`h-full rounded-full bg-gradient-to-r ${accent}`}
                      initial={false}
                      animate={{ width: `${pct}%` }}
                      transition={{ type: "spring", stiffness: 120, damping: 20 }}
                    />
                  </div>

                  <div className="mt-1.5 flex items-center justify-between">
                    <motion.span
                      key={c.votes}
                      initial={{ scale: 1.3, color: "#fbbf24" }}
                      animate={{ scale: 1, color: "#a39fc4" }}
                      className="text-xs font-semibold tabular-nums"
                    >
                      {c.votes.toLocaleString()} votes
                    </motion.span>
                    {lastVoted === c.id && (
                      <span className="text-xs font-semibold text-accent">your pick</span>
                    )}
                  </div>
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                disabled={onCooldown || pending !== null}
                onClick={(e) => vote(c.id, e.currentTarget)}
                className={`mt-4 w-full rounded-2xl py-3 text-sm font-bold transition-all ${
                  onCooldown
                    ? "cursor-not-allowed bg-white/5 text-muted"
                    : `bg-gradient-to-r ${accent} text-white shadow-lg hover:brightness-110`
                } ${pending === c.id ? "opacity-70" : ""}`}
              >
                {onCooldown ? `Locked · ${remaining}s` : `Vote for ${c.name}`}
              </motion.button>
            </motion.article>
          );
        })}
      </section>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed inset-x-0 bottom-6 z-50 mx-auto w-fit max-w-[90%] rounded-full border border-border bg-bg-soft/95 px-5 py-3 text-sm font-semibold shadow-2xl backdrop-blur"
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
