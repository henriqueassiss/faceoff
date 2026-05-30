# 🥊 Faceoff

Crowd-judged vote-counting app. Anyone can create a **faceoff** — a subject plus
two or more competitors with photos — and visitors vote for a favorite. Most
votes wins. Voting is anonymous and rate-limited to **one vote per 30 seconds
per faceoff** (enforced server-side, so it can't be bypassed from the client).

Built with **Next.js (App Router) + TypeScript + Tailwind v4 + Framer Motion**
on **Supabase** (Postgres + Storage). Deploys to **Vercel**.

## Features

- Open creation — no login. Subject photo + 2–12 competitors, each with a photo.
- One vote / 30s per faceoff, enforced in a `SECURITY DEFINER` Postgres RPC.
- Live tallies (light polling, refresh-on-focus), animated bars, leader crown,
  confetti on vote, animated cooldown ring.
- Fully responsive, dark "arena" UI, reduced-motion aware.

## 1. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
   It creates the tables, the `competitor_vote_counts` view, the `cast_vote` and
   `create_competition` RPCs, RLS policies, and the public **`photos`** storage
   bucket (with public-read + anonymous-upload policies).
3. The migration creates the `photos` bucket automatically. If your project
   blocks bucket creation via SQL, create it manually: **Storage → New bucket →
   `photos` → Public**.

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill in values from
**Project Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

Only the anon key is needed — all writes go through `SECURITY DEFINER` RPCs, so
no service-role secret is ever shipped to the client.

## 3. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## 4. Deploy to Vercel

1. Push this repo to GitHub and import it at [vercel.com/new](https://vercel.com/new).
2. Add the two `NEXT_PUBLIC_SUPABASE_*` env vars in **Project → Settings →
   Environment Variables**.
3. Deploy. No build config changes needed.

## How the rate limit works

Votes go through the server route [`/api/vote`](app/api/vote/route.ts), which
reads the client IP from `x-forwarded-for` (Vercel-set) and calls
`cast_vote(p_competitor_id, p_device_id, p_ip)`. The RPC enforces **one vote per
IP per faceoff** (permanent, no time window): it rejects with `ALREADY_VOTED`
(HTTP 409) if that `ip` already voted in the faceoff, otherwise inserts and
returns the full tally. When the IP is unknown it falls back to the
`device_id`. The IP is resolved server-side so it can't be spoofed from the
browser. The `device_id` (UUID in `localStorage`, [lib/device.ts](lib/device.ts))
is still sent as the fallback key.
