# Summoned (pod.summon.guide) content

Everything the podcast site, feed and share images show comes from this folder.
Run `npm run podcast:check` after any change (the build runs it too).

- `show.json`: show title, description, author, cover flag, AI disclosure. Fill in
  `owner.email` before submitting the feed to Apple.
- `guides.json`: the 100 slots. Era must be one of Ancient, Medieval, Early modern,
  Modern, Contemporary. Do not store `summonUrl`; it is computed with `guidePath()`
  and is null for guides with no summon.guide page (they show a "coming" state).
  `ogPortrait` is only for public-domain images in `public/og/`.
- `episodes/<slug>.json`: one file per episode. `guid` is permanent (summoned-0001,
  summoned-0002, ...), never change it. Status is draft, scheduled or published; only
  published episodes reach the feed and sitemap. Drafts render with a placeholder banner
  and noindex. Times are in seconds.
- `transcripts/<slug>.md`: plain text. A line that starts with `[12:34]` becomes a
  link that jumps the player there.
- `cover.jpg`: the show cover, served at pod.summon.guide/cover.jpg. The current one is a
  placeholder (`npm run podcast:cover` redraws it). Replace it with a real 3000x3000 JPEG
  and set `coverIsPlaceholder` to false before submitting the feed.

To publish an episode: upload the MP3 to the audio host, then set `status`,
`publishedAt` (with a UTC offset), `durationSeconds`, `audio.url` (https),
`audio.bytes` (exact file size), and `youtubeId` if there is a video. The audio
host is allowed in the podcast's security policy automatically.
