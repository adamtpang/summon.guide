# Summoned: vision and strategy for pod.summon.guide

Status: spec for Adam's review. Nothing here is built, committed, or deployed.
Prepared: December 17, 2026 (CT). Grounded in `adamtpang/summon.guide` at `main` commit `95144db` (December 15, 2026, 10:29 PM CT).

## The show

**Summoned** is Adam's solo podcast. Adam interviews dead historical figures through summon.guide: long, unhurried conversations of 30 to 90 minutes with the people who shaped how we think, build, lead, and live. The target is **100 greats**, one guide per episode, grown over time.

The spirit is David Senra's Founders podcast (one life, studied closely, mined for lessons) crossed with Rick Rubin's Tetragrammaton and its "Unexpected Conversations" feel (patient, spacious, curious, willing to sit with an idea). Both inspirations are already part of summon.guide: David Senra (`/senra`) and Rick Rubin (`/rickrubin`) exist in the repo's guide URL map, and the homepage notes for summoned guests can link to them.

First episode candidates:

| Candidate | Guide on summon.guide today | Chat URL |
| --- | --- | --- |
| Socrates | Not a guide yet. `https://summon.guide/socrates` returns 404 (checked December 17, 2026). Listed in `data/greatest-humans.json` as S-tier, with the note that he left no writings and is known through Plato and Xenophon. | none until onboarded |
| Benjamin Franklin | Curated guide | `https://summon.guide/franklin` |
| Lee Kuan Yew | Curated guide | `https://summon.guide/leekuanyew` |

## Mission

Bring history's greatest minds into a conversation anyone can join. Each episode is a long talk with one guide, and every listener can keep that conversation going themselves on summon.guide.

## Vision

A library of 100 conversations with the greats, hosted at `pod.summon.guide`, where every episode is also a door into a live mentor. Listening turns into talking.

## Funnel strategy: every episode is a live door

The core idea: a podcast usually ends when the episode ends. Summoned doesn't. The listener hears Adam talk with Franklin, then clicks **Summon Franklin** and asks Franklin their own question.

```
Discover (Apple, Spotify, YouTube, search, shares)
   -> Listen or watch the episode on pod.summon.guide/<episode>
      -> "Summon [Guide]" CTA (above the fold, again after the player, again at the end)
         -> summon.guide/<guide>  (the live chat with that exact guide)
            -> follow the conversation, come back for the next episode
```

How the handoff works with the site as it is today:

- Guide pages live at the root: `https://summon.guide/<publicSlug>`. Multi-word names drop hyphens (`lee-kuan-yew` is served at `/leekuanyew`; the hyphenated form redirects there). The mapping is `data/guide-urls.json` and `guidePath()` in `src/lib/guideUrls.ts`.
- `?q=` on a guide page is still supported and **auto-sends** the question (see `src/app/chat/[figure]/page.tsx`, "The legacy q parameter remains supported"). So `https://summon.guide/franklin?q=How%20did%20you%20build%20the%20habit%20of%20reviewing%20your%20day%3F` opens Franklin and asks that question.
- Query strings survive redirects: `/chat/franklin?q=test&utm_source=pod` returns a 308 to `/franklin?q=test&utm_source=pod` (checked December 17, 2026).
- Since PR #128, a visitor gets one free spoken answer before sign-in, so a first click from the podcast can land on a real answer.

Recommended CTA link format:

```
https://summon.guide/<publicSlug>?utm_source=pod.summon.guide&utm_medium=episode&utm_campaign=<episode-slug>
```

Optional "Ask [Guide] this" links under each chapter reuse a question from that chapter:

```
https://summon.guide/<publicSlug>?q=<chapter-question>&utm_source=pod.summon.guide&utm_medium=chapter&utm_campaign=<episode-slug>
```

Because `?q=` auto-sends, use it only for questions the listener deliberately clicks, never as the default CTA target.

Measurement (no new tools needed): summon.guide already runs PostHog and Vercel Analytics. The UTM tags above let Adam see how many visits and chats start from each episode. A funnel event on the guide page for `utm_source=pod.summon.guide` is a small later addition.

## Why this fits what already exists

- `TODO.md` in the repo already lists "Podcast episodes with legends (AI voice)".
- `/speak` turns a script into an MP3 voiceover with a guide's voice, and `content/episodes/` holds short book-episode scripts (for example Franklin's "Thirteen Virtues"). Those are about 2 minutes each and are a different product; Summoned is the long-form interview show. Reuse the voice mapping where helpful, but keep the content separate.
- `remotion/` renders editorial videos from a handoff file, which could later produce YouTube cuts or clips.

## Launch shape

1. Pick the first guide and record one episode (30 to 90 minutes).
2. Publish it on `pod.summon.guide` with chapters, sources, transcript, and the Summon CTA.
3. Publish the audio feed at `https://pod.summon.guide/feed.xml` and submit it to Apple Podcasts and Spotify (Adam does the submissions himself).
4. Put the video on YouTube and embed it on the episode page.
5. Link the podcast from summon.guide (a small "Listen: Summoned" link) once Adam approves.

## Open strategic decisions for Adam

1. **First episode:** Socrates, Franklin, or Lee Kuan Yew? Franklin and Lee Kuan Yew are live guides today. Socrates needs a guide built first, or the episode launches with a "Socrates is coming" state.
2. **Socrates guide:** should Socrates be onboarded to summon.guide before his episode? His sources would be Plato's and Xenophon's dialogues, since he wrote nothing.
3. **Who voices the guide:** the guide's mapped summon.guide voice (ElevenLabs, already used by `/speak` and Listen), or another voice? And how is the conversation produced: Adam asks, the guide answers through summon.guide, then the audio is edited?
4. **AI disclosure:** how openly should each episode say the guide is an AI grounded in that person's writings and biographies? summon.guide already shows an AI persona notice; the podcast should match that honesty.
5. **Video or audio first:** record video for YouTube from day one, or start audio only?
6. **Audio host:** Spotify for Creators (free hosting, Adam signs up), Cloudflare R2 (free tier, needs an account or bucket), or another host. See POD-SPEC.md.
7. **Cadence:** weekly, every two weeks, or whenever an episode is ready?
8. **Repo location:** the recommendation is to build inside the existing summon.guide repo and serve it on the `pod.summon.guide` host (see POD-SPEC.md). Adam confirms or picks a separate repo.
9. **Show name and branding:** "Summoned" as the show name, with "a summon.guide podcast" as the subtitle?
10. **The other 97:** which list seeds the 100? `data/greatest-humans.json` has 124 ranked humans across 13 domains and is a ready starting point.
