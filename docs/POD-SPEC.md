# pod.summon.guide: product and architecture spec

Status: spec for Adam's review. No code, commits, deploys, DNS changes, or signups were made.
Grounded in `adamtpang/summon.guide` `main` at `95144db`, the live site, and the Vercel project, all checked December 17, 2026 (CT).

## 1. What exists today

| Item | Finding |
| --- | --- |
| Repo | `adamtpang/summon.guide` (public), Next.js 16.4.5 App Router, React 19.2.4, Tailwind CSS 4, shadcn/ui, Prisma 6 with Postgres, NextAuth (Google), PostHog, Vercel Analytics and Speed Insights. |
| Vercel | Project `summon.guide` (team `adamtpangs-projects`), framework Next.js, Node 24.x, domains `summon.guide` and `www.summon.guide` (www redirects to apex, 308). Production runs `main` commit `95144db`. DNS for summon.guide is on Vercel nameservers. |
| pod.summon.guide | Returns Vercel `DEPLOYMENT_NOT_FOUND` (404): the hostname reaches Vercel but no project serves it. It is not attached to the summon.guide project. |
| Guide URLs | Root-level dynamic route `src/app/[figure]/page.tsx`. Public slugs drop hyphens: `/franklin`, `/leekuanyew`; `/benjaminfranklin` and `/chat/franklin` redirect to `/franklin`. Map: `data/guide-urls.json`, helper `guidePath()`. |
| Socrates | Not a guide. `/socrates` returns 404. |
| Deep links | `?q=` on a guide page auto-sends that question; query strings survive redirects. |
| Existing "episodes" | `content/episodes/` and `/watch` hold about 2 minute book-episode scripts, a different product from a 30 to 90 minute interview show. |
| Middleware | None. The repo has no `middleware.ts` or `proxy.ts`. |
| Routing conflict | `[figure]` catches every unknown top-level path, so `/feed.xml`, `/episodes` or `/socrates` on summon.guide fall through to it (and 404 if no guide matches). |
| Security headers | `next.config.ts` sets a CSP with `frame-src 'self'`, `media-src 'self' blob: data:`, `img-src` limited to self, Wikimedia and Google avatars. A YouTube embed or an external MP3 would be blocked unless the CSP is widened for the podcast host only. |
| Content layer | Repo files (JSON and Markdown under `data/` and `content/`), no CMS. |

## 2. Repo and architecture recommendation

### Options

**A. Same repo, host-based routing (recommended).** Add the podcast pages inside `adamtpang/summon.guide` under a route group, for example `src/app/(pod)/pod/...`, and add `src/proxy.ts` (Next.js 16 renamed Middleware to Proxy). When the request host is `pod.summon.guide`, the proxy rewrites `/` to `/pod`, `/franklin-and-the-art-of-...` to `/pod/<slug>`, `/feed.xml` to the podcast feed route, and so on. Requests on `summon.guide` are untouched. One alternative that needs no proxy is `beforeFiles` rewrites with `has: [{ type: "host", value: "pod.summon.guide" }]` in `next.config.ts`; Next.js applies rewrites after redirects and proxy and supports host matching.

**B. Same repo, monorepo split.** Move to a workspace with `apps/web` and `apps/pod` plus shared packages. Cleaner boundaries, but it restructures a working production app for a site with a handful of static pages. Not worth it now.

**C. Separate repo and Vercel project.** Full isolation, but fonts, tokens, portraits, the brand mark, OG helpers and `guidePath()` would be copied and drift apart over time. Two projects to keep in sync.

### Why A

- One design system by construction: the podcast imports the same `globals.css` tokens, local fonts, `SUMMON_MARK_SVG`, portraits, and `guidePath()`, so the Summon CTA always points at the real guide URL.
- No routing collision: the host decides which site answers, so `[figure]` never sees podcast paths.
- Free or cheap: it uses the existing Vercel project. Hobby includes 100 GB of fast data transfer, 1,000,000 function invocations, and up to 50 domains per project ([Vercel Hobby plan](https://vercel.com/docs/plans/hobby)). Vercel's fair use guidelines list "media hosting for hot-linking" as never fair use ([Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines)), so episode audio should not be served from Vercel.
- Risk is contained: the proxy only acts on the `pod.summon.guide` host, and the PR preview can be tested with a preview URL plus a host override before any domain is attached.

### Hosting plan (free or cheap)

| Need | Recommendation | Notes |
| --- | --- | --- |
| Site | Existing Vercel project `summon.guide`, plus `pod.summon.guide` attached to it | Attaching the domain is Adam's call; not done in this spec. |
| Video | YouTube (unlisted until launch), embedded with `youtube-nocookie.com` | Needs `frame-src` widened for the podcast host only. |
| Audio for the RSS feed | Spotify for Creators if Adam wants free hosting with distribution built in, or Cloudflare R2 | R2 free tier: 10 GB-month storage, 1 million Class A and 10 million Class B operations per month, egress free; Standard storage is $0.015 per GB-month for subscriptions started before January 1, 2027 and $0.0185 after ([Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)). |
| Audio on the page | Native `<audio>` pointed at the same hosted MP3 | Needs `media-src` widened for that host on the podcast host only. |

Storage estimate (estimate, not a quote): a 60 minute episode at 128 kbps MP3 is about 58 MB (60 x 60 x 128 / 8 / 1000). 100 episodes is about 5.8 GB, inside R2's 10 GB-month free tier. At 192 kbps it is about 86 MB per hour, about 8.6 GB for 100.

## 3. Routes on pod.summon.guide

| Public URL | Page |
| --- | --- |
| `/` | Show home: what Summoned is, latest episode, progress toward 100, link to the index. |
| `/episodes` | 100-guide index. |
| `/<episode-slug>` | Episode page, for example `/franklin-on-building-yourself`. Guide slugs are fine as episode slugs when there is one episode per guide. |
| `/guides/<guide-slug>` | Optional guide hub listing every episode with that guide (later). |
| `/feed.xml` | RSS 2.0 podcast feed. |
| `/chapters/<episode-slug>.json` | Podcasting 2.0 chapters file. |
| `/sitemap.xml`, `/robots.txt` | Podcast-host versions (host-aware). |
| `/og/<episode-slug>` | 1200x630 OG image per episode. |

## 4. Episode template

Order on the page, top to bottom:

1. **Header:** small Cinzel label "SUMMONED, EPISODE 01", episode title in Cormorant Garamond, guide name, runtime, publish date.
2. **Primary CTA:** **Summon Franklin** button linking to `https://summon.guide/franklin` with UTM tags. Always visible near the top.
3. **Player:** YouTube embed (privacy-enhanced domain) when a video exists, plus a native audio player for the MP3. If there is no video, show the audio player with the guide portrait.
4. **Chapters:** clickable timestamps (`12:34 Title`). Clicking seeks the audio or video player. Each chapter can carry an optional "Ask Franklin this" link using `?q=`.
5. **Show notes:** short summary, 2 to 4 paragraphs.
6. **Key excerpts:** 3 to 6 pull quotes with timestamps, each linking to that moment.
7. **Primary sources and reading list:** the books, letters, speeches, or dialogues behind the conversation, each with a link where one exists.
8. **Transcript:** full transcript inside a collapsed disclosure, searchable by the browser's find.
9. **Closing CTA block:** portrait, one line ("Keep talking with Franklin."), **Summon Franklin** button.
10. **Next and previous episode** links, and a link back to the index.

Player behavior: chapters, excerpts and transcript timestamps all call one shared `seek(seconds)` function. Timestamps are stored as seconds in the data.

CTA rules:

| Guide state | CTA |
| --- | --- |
| Live guide (Franklin, Lee Kuan Yew) | "Summon Franklin" to `https://summon.guide/franklin` |
| Guide not built (Socrates today) | "Socrates is coming to summon.guide" with a link to the summon.guide homepage, or a request option if Adam wants one. Never link to a 404. |
| Archived guide whose direct link still works | Link allowed, labeled normally. |

## 5. 100-guide index

- Header: "Summoned: 100 conversations with the greats" and a progress line, for example "1 of 100 published".
- Grid of 100 slots. Slot number shown in Cinzel small caps.
- **Published** card: guide portrait in color, episode title, runtime, date, play affordance, small "Summon" link.
- **Recorded, not yet released** card: portrait, "Coming soon", optional date.
- **Planned** slot: portrait in grayscale or initials fallback, guide name, "Planned", not clickable to an episode. Visually quiet (lower contrast, dashed border using `edge`).
- **Empty** slot: number only, "To be announced".
- Filters: era (Ancient, Medieval, Early modern, Modern, Contemporary), discipline (Philosophy, Leadership, Business, Science, Arts, and so on), and status (Published, Coming soon, Planned). Search box matches guide name and episode title, client side.
- Seed: slot candidates Socrates, Benjamin Franklin, Lee Kuan Yew at the top as the first three. The remaining planned names can be drawn from `data/greatest-humans.json` (124 ranked humans, 13 domains) once Adam picks the list.
- Era and discipline values are stored per guide in the podcast data, not inferred.

## 6. RSS 2.0 podcast feed (`/feed.xml`)

Generated at build time from the episode data as a route handler returning `application/rss+xml`.

Channel requirements:

- XML declaration, `<rss version="2.0">` with namespaces: `xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"`, `xmlns:podcast="https://podcastindex.org/namespace/1.0"`, `xmlns:atom="http://www.w3.org/2005/Atom"`, `xmlns:content="http://purl.org/rss/1.0/modules/content/"`.
- `<title>Summoned</title>`, `<link>https://pod.summon.guide</link>`, `<description>`, `<language>en-us</language>`.
- `<atom:link href="https://pod.summon.guide/feed.xml" rel="self" type="application/rss+xml" />`.
- `<itunes:author>Adam Pang</itunes:author>` (confirm the display name with Adam), `<itunes:owner>` with name and email (Adam supplies the email; none is written here).
- `<itunes:image href="https://pod.summon.guide/podcast-cover.jpg" />`: 3000x3000. Apple accepts 1400x1400 to 3000x3000 via RSS, largest preferred, PNG or JPG, no transparency ([Apple show cover specs](https://podcasters.apple.com/support/5514-show-cover-template)). Spotify wants a square 1:1 image, TIFF, PNG or JPEG ([Spotify Podcast Delivery Specification](https://assets.ctfassets.net/jtdj514wr91r/4r4op9KhH3fY1t3BKt2eiH/7b1b682acf4c41baf79f9574d6dedd7f/Podcast_Delivery_Specification_v1.10_-_master_doc.pdf)).
- `<itunes:category text="Education"><itunes:category text="Self-Improvement" /></itunes:category>` as a starting suggestion; Adam picks. Tag casing matters to Apple.
- `<itunes:explicit>false</itunes:explicit>`, `<itunes:type>episodic</itunes:type>`.

Item requirements (per published episode):

- `<title>`, `<description>`, `<link>https://pod.summon.guide/<episode-slug></link>`.
- `<enclosure url="https://<audio-host>/summoned/<episode-slug>.mp3" length="<bytes>" type="audio/mpeg" />`. Length is the exact byte size of the file, stored in the episode data. Apple requires a unique enclosure per episode with URL, length and type ([Apple RSS requirements](https://podcasters.apple.com/support/823-podcast-requirements)). Spotify recommends MP3 at 128 kbps or higher ([Spotify spec](https://assets.ctfassets.net/jtdj514wr91r/4r4op9KhH3fY1t3BKt2eiH/7b1b682acf4c41baf79f9574d6dedd7f/Podcast_Delivery_Specification_v1.10_-_master_doc.pdf)).
- `<guid isPermaLink="false">summoned-<stable-id></guid>`: a permanent ID assigned once and never changed, even if the title or slug changes. Apple and Spotify both require stable GUIDs.
- `<pubDate>` in RFC 2822, for example `Wed, 06 Jan 2027 09:00:00 -0600`.
- `<itunes:duration>` as seconds or `HH:MM:SS`, `<itunes:episode>` number, `<itunes:episodeType>full</itunes:episodeType>`.
- `<podcast:chapters url="https://pod.summon.guide/chapters/<episode-slug>.json" type="application/json+chapters" />` ([Podcasting 2.0 chapters](https://github.com/Podcastindex-org/podcast-namespace/blob/main/docs/tags/chapters.md)).
- Optional `<podcast:transcript url="..." type="text/vtt" />`.
- Show notes include the Summon link for that guide, so podcast app listeners can still reach the guide.
- Escape `&`, `<`, `>`; avoid HTML named entities like `&rsquo;` (Apple).

Chapters JSON shape:

```json
{ "version": "1.2.0", "chapters": [ { "startTime": 0, "title": "Opening" }, { "startTime": 754, "title": "The thirteen virtues" } ] }
```

The audio host must answer HTTP HEAD and byte-range requests (Apple).

Validation checklist before submitting:

- [ ] Feed parses as XML and validates as RSS 2.0.
- [ ] Every item has a unique, stable GUID and a unique enclosure URL.
- [ ] Enclosure length equals the real file size in bytes; type is `audio/mpeg`.
- [ ] Cover art is 3000x3000, square, JPG or PNG, no alpha.
- [ ] Dates are RFC 2822 with offset.
- [ ] Feed and audio URLs are public, HTTPS, and support HEAD and range requests.
- [ ] Apple Podcasts Connect validation passes (Adam submits).
- [ ] Spotify accepts the feed (Adam submits).
- [ ] Cast Feed Validator or podba.se shows no errors.

## 7. SEO and Open Graph

- Each page sets `metadataBase` to `https://pod.summon.guide`, a canonical URL, title "Episode title | Summoned", and description from the summary.
- OG and Twitter `summary_large_image`: per-episode 1200x630 image generated with `next/og` `ImageResponse`, reusing the TTF fonts in `src/app/fonts/` (Cinzel, Cormorant Garamond) and public domain portraits, in the marble palette used by the current homepage OG image. Layout: portrait left, "SUMMONED" label, episode title, guide name.
- JSON-LD on home: `PodcastSeries` (name Summoned, url, description, author, image, webFeed `https://pod.summon.guide/feed.xml`).
- JSON-LD on episode pages: `PodcastEpisode` (name, episodeNumber, datePublished, duration in ISO 8601 like `PT1H5M`, associatedMedia with the MP3 URL, partOfSeries, url), plus `BreadcrumbList`.
- `sitemap.xml` on the podcast host lists home, index, and published episodes only. Planned slots are not indexed.
- `robots.txt` on the podcast host allows all and points at `https://pod.summon.guide/sitemap.xml`.
- Planned or unreleased episode pages are not generated, or carry `noindex`.

## 8. Data model

Repo files, matching summon.guide's file-based content. Proposed folder `content/podcast/`.

`content/podcast/show.json`:

```json
{
  "title": "Summoned",
  "subtitle": "A summon.guide podcast",
  "description": "Long conversations with history's greatest minds.",
  "author": "Adam Pang",
  "language": "en-us",
  "category": { "primary": "Education", "secondary": "Self-Improvement" },
  "explicit": false,
  "cover": "/podcast-cover.jpg",
  "targetEpisodes": 100
}
```

`content/podcast/guides.json` (one entry per slot):

```json
[
  {
    "slot": 1,
    "guideSlug": "franklin",
    "name": "Benjamin Franklin",
    "era": "Early modern",
    "disciplines": ["Business", "Leadership"],
    "portrait": "/portraits/benjamin-franklin.jpg",
    "status": "planned",
    "summonUrl": "https://summon.guide/franklin"
  },
  {
    "slot": 2,
    "guideSlug": "lee-kuan-yew",
    "name": "Lee Kuan Yew",
    "era": "Contemporary",
    "disciplines": ["Leadership"],
    "portrait": "/portraits/lee-kuan-yew.jpg",
    "status": "planned",
    "summonUrl": "https://summon.guide/leekuanyew"
  },
  {
    "slot": 3,
    "guideSlug": "socrates",
    "name": "Socrates",
    "era": "Ancient",
    "disciplines": ["Philosophy"],
    "portrait": null,
    "status": "planned",
    "summonUrl": null
  }
]
```

`summonUrl` is computed with `guidePath()` at build time rather than typed by hand, and is `null` when the guide page does not exist.

`content/podcast/episodes/<episode-slug>.json` plus an optional `.mdx` or `.md` for show notes and transcript:

```json
{
  "guid": "summoned-0001",
  "episodeNumber": 1,
  "slug": "franklin-on-building-yourself",
  "guideSlug": "franklin",
  "title": "Benjamin Franklin on building yourself",
  "summary": "...",
  "status": "draft",
  "publishedAt": null,
  "durationSeconds": null,
  "audio": { "url": null, "bytes": null, "type": "audio/mpeg" },
  "youtubeId": null,
  "chapters": [ { "start": 0, "title": "Opening", "ask": null } ],
  "excerpts": [ { "start": 0, "quote": "...", "speaker": "guide" } ],
  "sources": [ { "title": "The Autobiography of Benjamin Franklin", "url": null, "note": "Primary source" } ],
  "transcript": "content/podcast/transcripts/franklin-on-building-yourself.md",
  "ogImage": null
}
```

Status values: `draft`, `scheduled`, `published`. Only `published` episodes appear in the feed, sitemap, and as live cards.

A build check (`podcast:check`) verifies: every episode's `guideSlug` exists in `guides.json`, every `summonUrl` matches `guidePath()`, published episodes have audio URL, byte length, duration and GUID, and GUIDs are unique.

## 9. Phased rollout

| Phase | Scope | Gate |
| --- | --- | --- |
| 0 | Adam reviews this spec and answers the open decisions. | Adam's yes |
| 1 | Host routing for `pod.summon.guide`, show home, index seeded with the 3 candidates, episode template with placeholder media, shared design tokens. PR only. | Adam reviews PR |
| 2 | First real episode: audio, video, chapters, sources, transcript, Summon CTA. Feed, chapters JSON, sitemap, OG images. | Adam reviews PR |
| 3 | Attach `pod.summon.guide` to the Vercel project, merge, submit feed to Apple and Spotify. | Adam's explicit yes for domain, merge, deploy |
| 4 | Link from summon.guide, funnel tracking, more episodes toward 100. | Adam's yes |
