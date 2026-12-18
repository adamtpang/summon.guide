# Claude Code prompt: build pod.summon.guide (Phase 1 and 2)

Run only after Adam has reviewed and approved the spec. Paste into Claude Code on Adam's laptop:

```
Open docs/POD-CLAUDE-PROMPT.md in the summon.guide repo and follow it exactly.
```

---

You are building the first version of **pod.summon.guide**, the home of Adam's podcast **Summoned**: 30 to 90 minute solo interviews with dead historical figures through summon.guide, targeting 100 greats. Every episode funnels listeners to the matching guide on summon.guide.

Read first, in this order:
1. `docs/POD-VISION-STRATEGY.md`
2. `docs/POD-SPEC.md`
3. `docs/DESIGN-SYSTEM.md`
4. `DESIGN.md`, `src/app/globals.css`, `src/app/layout.tsx`, `next.config.ts`, `src/lib/guideUrls.ts`, `data/guide-urls.json`

## Hard rules

- Work on a new branch `feat/pod-summon-guide` from the latest `origin/main`. Do not work on `main`.
- Do not touch Adam's uncommitted local changes. If the working tree is dirty, use a separate git worktree.
- Open a pull request when done. **Do not merge. Do not deploy to production. Do not add `pod.summon.guide` to the Vercel project. Do not change DNS.** Those need Adam's explicit yes.
- Do not sign up for any service (Spotify for Creators, Cloudflare, YouTube, Apple Podcasts Connect).
- Do not change how summon.guide behaves on the `summon.guide` host. Existing routes, redirects, rewrites and CSP for summon.guide must stay the same.
- No secrets in code or docs. No em dashes or en dashes in copy.
- Do not invent episode audio, video, transcripts, quotes, or publish dates. Use clearly marked placeholders until Adam supplies real media.

## Build

1. **Host routing.** Add host-based routing so requests for host `pod.summon.guide` serve the podcast routes under `src/app/(pod)/pod/...`, while `summon.guide` is unchanged. Use `src/proxy.ts` (Next.js 16 Proxy) or `beforeFiles` rewrites with a `host` match, whichever is cleaner with Next 16.4.5. Map `/`, `/episodes`, `/<episode-slug>`, `/feed.xml`, `/chapters/<slug>.json`, `/sitemap.xml`, `/robots.txt`, `/og/<slug>` on the podcast host. Make sure the root `[figure]` route never handles podcast paths.
2. **CSP for the podcast host only.** Allow the YouTube privacy-enhanced embed in `frame-src` and the chosen audio host in `media-src` only for podcast-host responses. Leave summon.guide's CSP as is.
3. **Data.** Create `content/podcast/show.json`, `content/podcast/guides.json`, and `content/podcast/episodes/` following the data model in POD-SPEC.md. Seed guides with Socrates, Benjamin Franklin, and Lee Kuan Yew. Compute `summonUrl` with `guidePath()`. Socrates has no guide page today (`/socrates` is 404), so its `summonUrl` is null and its CTA shows a "coming" state, never a 404 link.
4. **Pages.** Show home, 100-guide index (published, coming soon, planned, empty slots; era, discipline and status filters; client-side search), and the episode template: header, top Summon CTA, YouTube plus audio player, clickable chapters that seek the player, show notes, key excerpts, primary sources and reading list, collapsible transcript, closing Summon CTA, next and previous links.
5. **Summon CTA.** Link to `https://summon.guide/<publicSlug>` with `utm_source=pod.summon.guide&utm_medium=episode&utm_campaign=<episode-slug>`. Chapter "Ask this" links may add `?q=`, which auto-sends on summon.guide, so only use it on links the listener clicks.
6. **Feed.** `/feed.xml` RSS 2.0 with the iTunes and Podcasting 2.0 namespaces, stable GUIDs, enclosures with exact byte length and `audio/mpeg`, RFC 2822 dates, `podcast:chapters` links, and the Summon link in show notes. Only published episodes appear. With no published episodes, output a valid channel with no items. Add `/chapters/<slug>.json`.
7. **SEO.** Canonical URLs on `https://pod.summon.guide`, per-episode OG images (1200x630, marble palette, local TTF fonts), JSON-LD `PodcastSeries` and `PodcastEpisode`, podcast-host `sitemap.xml` and `robots.txt`.
8. **Design.** Follow DESIGN-SYSTEM.md: existing marble tokens, Cinzel, Cormorant Garamond, Geist, same icons as summon.guide. Do not redraw the favicon unless Adam chose the marble option. Placeholder 3000x3000 cover art only if clearly marked as a placeholder.
9. **Check script.** Add `podcast:check` that validates guide slugs, summon URLs, unique GUIDs, and required fields on published episodes.

## Verify before opening the PR

- `npm run build` and `npm run lint` pass, plus `podcast:check`.
- Locally, `curl -H "Host: pod.summon.guide" http://localhost:3000/` serves the podcast home, and the same path without the host serves summon.guide as before.
- Existing summon.guide routes still work: `/`, `/franklin`, `/leekuanyew`, `/chat/franklin` redirect, `/sitemap.xml`, `/robots.txt`.
- Every Summon link resolves with HTTP 200 on https://summon.guide.
- The feed validates as XML.

## PR description must include

- What was built, with screenshots of home, index, and an episode page on desktop and mobile.
- How host routing works and proof that summon.guide is unchanged.
- What is placeholder.
- The steps left for Adam: review, attach `pod.summon.guide` to the Vercel project, merge, add real episode media, submit the feed to Apple and Spotify.
