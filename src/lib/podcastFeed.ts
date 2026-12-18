import "server-only";
import { getGuide, getShow, POD_ORIGIN, publishedEpisodes, rfc2822, summonLink, type Episode } from "@/lib/podcast";

// RSS 2.0 for Apple Podcasts and Spotify, with the iTunes and Podcasting 2.0
// namespaces. Only published episodes appear; with none, the channel is valid and empty.

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const cdata = (value: string) => `<![CDATA[${value.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
const tag = (name: string, value: string | number) => `<${name}>${escape(String(value))}</${name}>`;

function summonLine(episode: Episode) {
  const guide = getGuide(episode.guideSlug);
  if (!guide?.summonUrl) return null;
  return { text: `Keep talking with ${guide.shortName}: ${summonLink(guide.summonUrl, episode.slug)}`, url: summonLink(guide.summonUrl, episode.slug), name: guide.shortName };
}

function item(episode: Episode) {
  const link = `${POD_ORIGIN}/${episode.slug}`;
  const summon = summonLine(episode);
  const description = [episode.summary, summon?.text].filter(Boolean).join("\n\n");
  const html = [
    ...episode.notes.map((p) => `<p>${escape(p)}</p>`),
    summon ? `<p><a href="${escape(summon.url)}">Summon ${escape(summon.name)} on summon.guide</a> and keep the conversation going.</p>` : "",
    `<p><a href="${escape(link)}">Chapters, sources and transcript</a></p>`,
  ].join("");
  return [
    "<item>",
    tag("title", episode.title),
    tag("description", description),
    `<content:encoded>${cdata(html)}</content:encoded>`,
    tag("link", link),
    `<guid isPermaLink="false">${escape(episode.guid)}</guid>`,
    tag("pubDate", rfc2822(episode.publishedAt!)),
    `<enclosure url="${escape(episode.audio.url!)}" length="${episode.audio.bytes}" type="${escape(episode.audio.type)}" />`,
    tag("itunes:title", episode.title),
    tag("itunes:duration", Math.round(episode.durationSeconds!)),
    tag("itunes:episode", episode.episodeNumber),
    tag("itunes:episodeType", "full"),
    tag("itunes:explicit", "false"),
    `<podcast:chapters url="${POD_ORIGIN}/chapters/${escape(episode.slug)}.json" type="application/json+chapters" />`,
    "</item>",
  ].join("\n    ");
}

export function buildFeed() {
  const show = getShow();
  const episodes = publishedEpisodes().sort((a, b) => Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!));
  const cover = `${POD_ORIGIN}${show.cover}`;
  const category = show.category.secondary
    ? `<itunes:category text="${escape(show.category.primary)}"><itunes:category text="${escape(show.category.secondary)}" /></itunes:category>`
    : `<itunes:category text="${escape(show.category.primary)}" />`;
  const owner = show.owner.email
    ? `<itunes:owner>${tag("itunes:name", show.owner.name)}${tag("itunes:email", show.owner.email)}</itunes:owner>`
    : "";
  const channel = [
    tag("title", show.title),
    tag("link", POD_ORIGIN),
    tag("description", `${show.description} ${show.disclosure}`),
    tag("language", show.language),
    `<atom:link href="${POD_ORIGIN}/feed.xml" rel="self" type="application/rss+xml" />`,
    tag("copyright", `© ${new Date().getUTCFullYear()} ${show.author}`),
    episodes[0] ? tag("lastBuildDate", rfc2822(episodes[0].publishedAt!)) : "",
    tag("itunes:author", show.author),
    tag("itunes:subtitle", show.subtitle),
    tag("itunes:summary", show.description),
    owner,
    `<itunes:image href="${escape(cover)}" />`,
    `<image><url>${escape(cover)}</url>${tag("title", show.title)}${tag("link", POD_ORIGIN)}</image>`,
    category,
    tag("itunes:explicit", show.explicit ? "true" : "false"),
    tag("itunes:type", show.type),
    tag("podcast:locked", "no"),
    ...episodes.map(item),
  ].filter(Boolean);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:podcast="https://podcastindex.org/namespace/1.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    ${channel.join("\n    ")}
  </channel>
</rss>
`;
}
