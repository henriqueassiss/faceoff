import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CompetitionView from "./CompetitionView";
import type {
  Competition,
  Competitor,
  CompetitorWithVotes,
  VoteCount,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("competitions")
    .select("title")
    .eq("id", id)
    .maybeSingle();
  return { title: data ? `${data.title} — Faceoff` : "Faceoff" };
}

export default async function CompetitionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: competition } = await supabase
    .from("competitions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!competition) notFound();

  const [{ data: competitors }, { data: counts }] = await Promise.all([
    supabase
      .from("competitors")
      .select("*")
      .eq("competition_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("competitor_vote_counts")
      .select("competitor_id, votes")
      .eq("competition_id", id),
  ]);

  const votesById = new Map(
    ((counts ?? []) as VoteCount[]).map((v) => [v.competitor_id, v.votes]),
  );

  const initial: CompetitorWithVotes[] = ((competitors ?? []) as Competitor[]).map(
    (c) => ({ ...c, votes: votesById.get(c.id) ?? 0 }),
  );

  return (
    <CompetitionView
      competition={competition as Competition}
      initialCompetitors={initial}
    />
  );
}
