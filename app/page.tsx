import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CompetitionCard from "@/components/CompetitionCard";
import Hero from "@/components/Hero";
import type { Competition, Competitor, VoteCount } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();

  const [{ data: competitions }, { data: competitors }, { data: counts }] =
    await Promise.all([
      supabase
        .from("competitions")
        .select("id, title, subject_image_url")
        .order("created_at", { ascending: false })
        .limit(60),
      supabase.from("competitors").select("id, competition_id, image_url"),
      supabase.from("competitor_vote_counts").select("competitor_id, votes"),
    ]);

  const comps = (competitions ?? []) as Pick<
    Competition,
    "id" | "title" | "subject_image_url"
  >[];
  const allCompetitors = (competitors ?? []) as Pick<
    Competitor,
    "id" | "competition_id" | "image_url"
  >[];
  const voteCounts = (counts ?? []) as VoteCount[];

  const votesById = new Map(voteCounts.map((v) => [v.competitor_id, v.votes]));

  const cards = comps.map((c) => {
    const members = allCompetitors.filter((m) => m.competition_id === c.id);
    const total = members.reduce((s, m) => s + (votesById.get(m.id) ?? 0), 0);
    return {
      id: c.id,
      title: c.title,
      subjectImage: c.subject_image_url,
      competitorImages: members.map((m) => m.image_url),
      competitorCount: members.length,
      totalVotes: total,
    };
  });

  return (
    <div className="space-y-12">
      <Hero />

      <section id="live" className="scroll-mt-24">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-extrabold tracking-tight">Live faceoffs</h2>
          <Link
            href="/competitions/new"
            className="text-sm font-semibold text-brand hover:text-brand-2"
          >
            Start one →
          </Link>
        </div>

        {cards.length === 0 ? (
          <div className="glass grid place-items-center rounded-3xl px-6 py-20 text-center">
            <div className="text-5xl">🏁</div>
            <h3 className="mt-4 text-xl font-bold">No faceoffs yet</h3>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Be the first to start a battle. Add a subject and at least two
              competitors with photos.
            </p>
            <Link
              href="/competitions/new"
              className="mt-6 rounded-full bg-gradient-to-r from-brand to-brand-2 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition-transform hover:scale-[1.03] active:scale-95"
            >
              Create the first faceoff
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <CompetitionCard key={c.id} index={i} {...c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
