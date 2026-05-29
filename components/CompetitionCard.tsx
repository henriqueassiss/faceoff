"use client";

import Link from "next/link";
import { motion } from "framer-motion";

type Props = {
  id: string;
  title: string;
  subjectImage: string;
  competitorImages: string[];
  competitorCount: number;
  totalVotes: number;
  index: number;
};

export default function CompetitionCard({
  id,
  title,
  subjectImage,
  competitorImages,
  competitorCount,
  totalVotes,
  index,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.06, 0.5), type: "spring", stiffness: 120, damping: 18 }}
    >
      <Link href={`/competitions/${id}`} className="group block">
        <motion.div
          whileHover={{ y: -6 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          className="glass relative overflow-hidden rounded-3xl"
        >
          <div className="relative aspect-video overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={subjectImage}
              alt={title}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
            <span className="absolute left-3 top-3 rounded-full bg-black/50 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
              {competitorCount} competitors
            </span>
          </div>

          <div className="p-5">
            <h3 className="line-clamp-2 text-lg font-bold leading-snug">{title}</h3>

            <div className="mt-4 flex items-center justify-between">
              <div className="flex -space-x-2">
                {competitorImages.slice(0, 4).map((img, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={img}
                    alt=""
                    className="size-8 rounded-full border-2 border-bg-soft object-cover"
                  />
                ))}
                {competitorCount > 4 && (
                  <span className="grid size-8 place-items-center rounded-full border-2 border-bg-soft bg-white/10 text-[10px] font-bold">
                    +{competitorCount - 4}
                  </span>
                )}
              </div>

              <span className="text-sm font-semibold text-muted">
                <span className="text-ink">{totalVotes.toLocaleString()}</span> votes
              </span>
            </div>
          </div>
        </motion.div>
      </Link>
    </motion.div>
  );
}
