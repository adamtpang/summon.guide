import "server-only";
import type { Slot } from "@/components/pod/EpisodeIndex";
import { formatRuntime, getGuides, getShow, summonLink } from "@/lib/podcast";

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** All 100 slots for the index: seeded guides first, then empty places to fill. */
export function getSlots(): Slot[] {
  const guides = getGuides();
  const bySlot = new Map(guides.map((guide) => [guide.slot, guide]));
  return Array.from({ length: getShow().targetEpisodes }, (_, i) => {
    const guide = bySlot.get(i + 1);
    if (!guide) {
      return { slot: i + 1, name: null, shortName: null, era: null, disciplines: [], portrait: null, status: "empty", episodeTitle: null, episodeHref: null, runtime: null, date: null, summonHref: null };
    }
    const live = guide.slotStatus === "published" ? guide.episode : null;
    return {
      slot: guide.slot,
      name: guide.name,
      shortName: guide.shortName,
      era: guide.era,
      disciplines: guide.disciplines,
      portrait: guide.portrait,
      status: guide.slotStatus,
      episodeTitle: guide.episode?.title ?? null,
      episodeHref: live ? `/${live.slug}` : null,
      runtime: live ? formatRuntime(live.durationSeconds) : null,
      date: live?.publishedAt ? shortDate(live.publishedAt) : null,
      summonHref: guide.summonUrl ? summonLink(guide.summonUrl, "index", "home") : null,
    };
  });
}
