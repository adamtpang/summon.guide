// Validates content/podcast before a build: guide slots, summon.guide links,
// episode fields, GUIDs and the RSS feed. Fails on anything that would break a
// page, the feed, or a Summon link.
//   npm run podcast:check            data only
//   npm run podcast:check -- --live  also confirms every Summon link answers 200 on summon.guide
import { existsSync, readFileSync } from "node:fs";
import { guidePath } from "@/lib/guideUrls";
import {
  ERAS, getEpisodes, getGuides, getShow, readTranscript, reservedEpisodeSlugs, summonPath, SUMMON_ORIGIN,
} from "@/lib/podcast";
import { buildFeed } from "@/lib/podcastFeed";

const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);
const show = getShow();
const guides = getGuides();
const episodes = getEpisodes();
const raw = JSON.parse(readFileSync("content/podcast/guides.json", "utf8"));

// Show
for (const key of ["title", "description", "author", "language", "cover", "disclosure"]) if (!show[key]) fail(`show.json: missing ${key}`);
if (show.cover !== "/cover.jpg" || !existsSync("content/podcast/cover.jpg")) fail("show.json: cover must be /cover.jpg, served from content/podcast/cover.jpg");

// Guides
const seen = { slot: new Set(), slug: new Set() };
for (const guide of raw) {
  const where = `guides.json slot ${guide.slot}`;
  if (!Number.isInteger(guide.slot) || guide.slot < 1 || guide.slot > show.targetEpisodes) fail(`${where}: slot must be 1 to ${show.targetEpisodes}`);
  if (seen.slot.has(guide.slot)) fail(`${where}: duplicate slot`);
  if (seen.slug.has(guide.guideSlug)) fail(`${where}: duplicate guideSlug ${guide.guideSlug}`);
  seen.slot.add(guide.slot);
  seen.slug.add(guide.guideSlug);
  for (const key of ["guideSlug", "name", "shortName", "era"]) if (!guide[key]) fail(`${where}: missing ${key}`);
  if (!ERAS.includes(guide.era)) fail(`${where}: era must be one of ${ERAS.join(", ")}`);
  if (!Array.isArray(guide.disciplines) || !guide.disciplines.length) fail(`${where}: needs at least one discipline`);
  if (!["planned", "coming"].includes(guide.status)) fail(`${where}: status must be planned or coming`);
  if ("summonUrl" in guide) fail(`${where}: do not store summonUrl, it is computed with guidePath()`);
  if (guide.portrait && !existsSync(`public${guide.portrait}`)) fail(`${where}: portrait ${guide.portrait} is missing`);
  if (guide.ogPortrait && (!guide.ogPortrait.startsWith("public/og/") || !existsSync(guide.ogPortrait))) fail(`${where}: ogPortrait must be a public-domain file in public/og/`);
}
for (const guide of guides) {
  const path = summonPath(guide.guideSlug);
  if (path && guide.summonUrl !== SUMMON_ORIGIN + guidePath(guide.guideSlug)) fail(`${guide.name}: summonUrl does not match guidePath()`);
  if (!path) warn(`${guide.name}: no summon.guide guide yet, so the CTA shows a coming state`);
}

// Episodes
const reserved = reservedEpisodeSlugs();
const unique = { guid: new Map(), slug: new Map(), number: new Map(), audio: new Map() };
for (const episode of episodes) {
  const where = `episode ${episode.slug ?? "(no slug)"}`;
  for (const key of ["guid", "slug", "guideSlug", "title", "summary", "status"]) if (!episode[key]) fail(`${where}: missing ${key}`);
  if (!Number.isInteger(episode.episodeNumber) || episode.episodeNumber < 1) fail(`${where}: episodeNumber must be a positive integer`);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(episode.slug)) fail(`${where}: slug must be lowercase letters, digits and hyphens`);
  if (reserved.has(episode.slug) || /^(pod|icon)(-|$)/.test(episode.slug) || episode.slug === "show") fail(`${where}: slug is reserved or redirected by summon.guide`);
  if (!/^summoned-\d{4,}$/.test(episode.guid)) fail(`${where}: guid should look like summoned-0001 and never change`);
  if (!["draft", "scheduled", "published"].includes(episode.status)) fail(`${where}: status must be draft, scheduled or published`);
  if (!seen.slug.has(episode.guideSlug)) fail(`${where}: guideSlug ${episode.guideSlug} is not in guides.json`);
  for (const [key, value] of [["guid", episode.guid], ["slug", episode.slug], ["number", episode.episodeNumber], ["audio", episode.audio?.url]]) {
    if (value == null) continue;
    if (unique[key].has(value)) fail(`${where}: ${key} ${value} is also used by ${unique[key].get(value)}`);
    unique[key].set(value, episode.slug);
  }
  let last = -1;
  for (const chapter of episode.chapters ?? []) {
    if (!(chapter.start >= 0) || chapter.start <= last) fail(`${where}: chapter starts must be increasing seconds`);
    if (episode.durationSeconds && chapter.start >= episode.durationSeconds) fail(`${where}: chapter at ${chapter.start}s is past the end`);
    if (!chapter.title) fail(`${where}: chapter at ${chapter.start}s has no title`);
    last = chapter.start;
  }
  for (const source of episode.sources ?? []) if (source.url && !/^https:\/\//.test(source.url)) fail(`${where}: source ${source.title} needs an https URL`);
  if (episode.youtubeId && !/^[A-Za-z0-9_-]{11}$/.test(episode.youtubeId)) fail(`${where}: youtubeId should be the 11-character video id`);
  if (episode.transcript && !episode.transcript.startsWith("content/podcast/transcripts/")) fail(`${where}: transcript must be in content/podcast/transcripts/`);
  if (episode.transcript && !readTranscript(episode)) fail(`${where}: transcript file ${episode.transcript} is missing`);
  if (/[\u2013\u2014]/.test(JSON.stringify(episode))) fail(`${where}: contains an em or en dash`);

  if (episode.status === "published") {
    if (!episode.publishedAt || Number.isNaN(Date.parse(episode.publishedAt))) fail(`${where}: published episodes need a publishedAt date with a UTC offset`);
    if (!(episode.durationSeconds > 0)) fail(`${where}: published episodes need durationSeconds`);
    if (!/^https:\/\//.test(episode.audio?.url ?? "")) fail(`${where}: published episodes need an https audio.url`);
    if (!Number.isInteger(episode.audio?.bytes) || episode.audio.bytes <= 0) fail(`${where}: audio.bytes must be the exact file size in bytes`);
    if (episode.audio?.type !== "audio/mpeg") fail(`${where}: audio.type must be audio/mpeg`);
    if (episode.titleIsWorking) fail(`${where}: still marked as a working title`);
    if (!show.owner?.email) fail("show.json: owner.email is required by Apple once an episode is published");
    if (show.coverIsPlaceholder) fail("show.json: replace the placeholder cover before publishing");
  }
}

// Feed
const feed = buildFeed();
const items = feed.match(/<item>/g)?.length ?? 0;
const published = episodes.filter((e) => e.status === "published").length;
if (items !== published) fail(`feed.xml lists ${items} items but ${published} episodes are published`);
if (!feed.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) fail("feed.xml: missing XML declaration");
if (/&(?!amp;|lt;|gt;|quot;|apos;|#)/.test(feed.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, ""))) fail("feed.xml: unescaped ampersand or named entity");
if (show.coverIsPlaceholder) warn("show.json: the cover is a placeholder");
if (!show.owner?.email) warn("show.json: owner.email is empty (Apple needs it before submission)");

// Live check of every Summon link
if (process.argv.includes("--live")) {
  for (const guide of guides.filter((g) => g.summonUrl)) {
    const response = await fetch(guide.summonUrl, { method: "GET", redirect: "manual", headers: { "user-agent": "summon-podcast-check" } });
    if (response.status !== 200) fail(`${guide.name}: ${guide.summonUrl} answered ${response.status}`);
    else console.log(`ok   ${response.status} ${guide.summonUrl}`);
  }
}

for (const message of warnings) console.log(`note ${message}`);
for (const message of errors) console.error(`FAIL ${message}`);
console.log(`podcast:check ${errors.length ? "failed" : "passed"}: ${guides.length} guides, ${episodes.length} episodes (${published} published), feed with ${items} items`);
process.exit(errors.length ? 1 : 0);
