import type { Metadata } from "next";
import EpisodeIndex from "@/components/pod/EpisodeIndex";
import { Progress } from "@/components/pod/PodShell";
import { ERAS, getGuides, getShow, publishedEpisodes } from "@/lib/podcast";
import { getSlots } from "@/lib/podcastSlots";

export const metadata: Metadata = {
  title: "100 conversations with the greats",
  description: "Every Summoned conversation, published and planned, on the way to 100.",
  alternates: { canonical: "/episodes" },
  openGraph: { url: "/episodes", title: "100 conversations with the greats | Summoned", images: [{ url: "/og/show", width: 1200, height: 630 }] },
};

export default function EpisodesPage() {
  const show = getShow();
  const disciplines = [...new Set(getGuides().flatMap((guide) => guide.disciplines))].sort();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
      <p className="font-display text-xs tracking-[0.32em] text-dim">SUMMONED</p>
      <h1 className="mt-3 font-serif text-4xl font-medium leading-[1.05] sm:text-5xl">100 conversations with the greats</h1>
      <Progress published={publishedEpisodes().length} target={show.targetEpisodes} />
      <div className="mt-10" />
      <EpisodeIndex slots={getSlots()} eras={[...ERAS]} disciplines={disciplines} />
    </main>
  );
}
