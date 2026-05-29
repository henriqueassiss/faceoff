export type Competition = {
  id: string;
  title: string;
  description: string | null;
  subject_image_url: string;
  created_at: string;
};

export type Competitor = {
  id: string;
  competition_id: string;
  name: string;
  image_url: string;
  created_at: string;
};

export type VoteCount = {
  competitor_id: string;
  votes: number;
};

export type CompetitorWithVotes = Competitor & { votes: number };
