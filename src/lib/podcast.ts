import "server-only";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { basename, join } from "node:path";
import { figures } from "@/lib/figures";
import { guidePath } from "@/lib/guideUrls";
import guideUrls from "../../data/guide-urls.json";

// Summoned, the podcast served on pod.summon.guide. Everything comes from the
// files in content/podcast, read at build time; every podcast page and route is
// prerendered. See docs/POD-SPEC.md for the data model.

export const POD_ORIGIN = "https://pod.summon.guide";
export const SUMMON_ORIGIN = "https://summon.guide";
export const ERAS = ["Ancient", "Medieval", "Early modern", "Modern", "Contemporary"] as const;
export const SLOT_STATUSES = ["published", "coming", "planned"] as const;
export type SlotStatus = (typeof SLOT_STATUSES)[number];
export type EpisodeStatus = "draft" | "scheduled" | "published";

export type Show = {
  title: string;
  subtitle: string;
  description: string;
  author: string;
  owner: { name: string; email: string | null };
  language: string;
  category: { primary: string; secondary?: string };
  explicit: boolean;
  type: "episodic" | "serial";
  cover: string;
  coverIsPlaceholder: boolean;
  targetEpisodes: number;
  disclosure: string;
};

type GuideRecord = {
  slot: number;
  guideSlug: string;
  name: string;
  /** How the CTA and copy address the guide: "Summon Franklin". */
  shortName: string;
  era: string;
  disciplines: string[];
  portrait: string | null;
  ogPortrait: string | null;
  status: "planned" | "coming";
  note: string | null;
};

export type Chapter = { start: number; title: string; ask: string | null };
export type Excerpt = { start: number; quote: string; speaker: "guide" | "host" };
export type Source = { title: string; url: string | null; note: string | null };

export type Episode = {
  guid: string;
  episodeNumber: number;
  slug: string;
  guideSlug: string;
  title: string;
  titleIsWorking?: boolean;
  summary: string;
  notes: string[];
  status: EpisodeStatus;
  publishedAt: string | null;
  durationSeconds: number | null;
  audio: { url: string | null; bytes: number | null; type: string };
  youtubeId: string | null;
  chapters: Chapter[];
  excerpts: Excerpt[];
  sources: Source[];
  transcript: string | null;
};

export type Guide = GuideRecord & {
  /** Live chat on summon.guide, or null when that guide has no page yet. */
  summonUrl: string | null;
  publicSlug: string | null;
  slotStatus: SlotStatus;
  episode: Episode | null;
};

// Paths stay inside content/podcast so the build traces only that folder.
const podcastDir = () => join(process.cwd(), "content", "podcast");
const readJson = <T,>(file: string): T => JSON.parse(readFileSync(join(podcastDir(), file), "utf8")) as T;

export function getShow(): Show {
  return readJson<Show>("show.json");
}

/** Every episode file, sorted by episode number. Drafts included. */
export function getEpisodes(): Episode[] {
  const dir = join(podcastDir(), "episodes");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(podcastDir(), "episodes", file), "utf8")) as Episode)
    .sort((a, b) => a.episodeNumber - b.episodeNumber);
}

export const isPublished = (episode: Episode) => episode.status === "published";
export const publishedEpisodes = () => getEpisodes().filter(isPublished);
export const getEpisode = (slug: string) => getEpisodes().find((episode) => episode.slug === slug) ?? null;

/** The summon.guide chat for a guide, built with guidePath(), or null when no guide page exists. */
export function summonPath(guideSlug: string): string | null {
  return figures.some((figure) => figure.slug === guideSlug) ? guidePath(guideSlug) : null;
}

export function getGuides(): Guide[] {
  const episodes = getEpisodes();
  return readJson<GuideRecord[]>("guides.json")
    .sort((a, b) => a.slot - b.slot)
    .map((guide) => {
      const forGuide = episodes.filter((episode) => episode.guideSlug === guide.guideSlug);
      const episode =
        forGuide.find(isPublished) ?? forGuide.find((e) => e.status === "scheduled") ?? null;
      const slotStatus: SlotStatus = episode?.status === "published" ? "published" : episode ? "coming" : guide.status;
      const path = summonPath(guide.guideSlug);
      return {
        ...guide,
        summonUrl: path ? SUMMON_ORIGIN + path : null,
        publicSlug: path ? path.slice(1) : null,
        slotStatus,
        episode,
      };
    });
}

export const getGuide = (guideSlug: string) => getGuides().find((guide) => guide.guideSlug === guideSlug) ?? null;

export function readTranscript(episode: Episode): string | null {
  if (!episode.transcript) return null;
  // Transcripts live in content/podcast/transcripts; the field keeps the repo path for people reading the JSON.
  const file = join(podcastDir(), "transcripts", basename(episode.transcript));
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}

type CtaMedium = "episode" | "chapter" | "home";

/** Link into the live guide, tagged so PostHog shows which episode sent the visit. */
export function summonLink(summonUrl: string, campaign: string, medium: CtaMedium = "episode", question?: string) {
  const url = new URL(summonUrl);
  // ?q= auto-sends on summon.guide, so it is only ever added to links a listener clicks on purpose.
  if (question) url.searchParams.set("q", question);
  url.searchParams.set("utm_source", "pod.summon.guide");
  url.searchParams.set("utm_medium", medium);
  url.searchParams.set("utm_campaign", campaign);
  return url.toString();
}

/** 754 -> "12:34", 3754 -> "1:02:34". */
export function formatTimestamp(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`;
}

/** "1 hr 5 min" for page meta. */
export function formatRuntime(seconds: number | null) {
  if (!seconds) return null;
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  return h ? `${h} hr${minutes % 60 ? ` ${minutes % 60} min` : ""}` : `${minutes} min`;
}

/** ISO 8601 duration for JSON-LD, for example PT1H5M3S. */
export function isoDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
}

/** RFC 2822 date for RSS, in UTC: "Wed, 06 Jan 2027 15:00:00 +0000". */
export function rfc2822(iso: string) {
  return new Date(iso).toUTCString().replace("GMT", "+0000");
}

export function episodeLabel(episode: Episode) {
  return `EPISODE ${String(episode.episodeNumber).padStart(2, "0")}`;
}

/** Slugs the podcast host must never use for an episode: its own routes, and anything summon.guide redirects. */
export function reservedEpisodeSlugs(): Set<string> {
  const urls = guideUrls;
  return new Set([
    "pod", "episodes", "chapters", "og", "feed", "guides", "icon", "apple-icon", "opengraph-image", "twitter-image",
    "manifest", "chat", "api", "founders-lens", "founders-podcast",
    // summon.guide redirects these on every host, before any rewrite runs.
    ...urls.flatMap((row) => row.aliases.filter((alias) => alias !== row.publicSlug)),
    "john-d-rockefeller", "benjamin-franklin", "elon-musk", "alexander-the-great", "david-deutsch",
  ]);
}
