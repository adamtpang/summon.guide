import Link from "next/link";
import GuidePortrait from "@/components/GuidePortrait";
import { Meander, Progress } from "@/components/pod/PodShell";
import SummonCta from "@/components/pod/SummonCta";
import { episodeLabel, formatRuntime, getGuide, getGuides, getShow, POD_ORIGIN, publishedEpisodes } from "@/lib/podcast";

export default function PodHome() {
  const show = getShow();
  const published = publishedEpisodes();
  const latest = published.at(-1) ?? null;
  const latestGuide = latest ? getGuide(latest.guideSlug) : null;
  const candidates = getGuides().slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "PodcastSeries",
    name: show.title,
    url: POD_ORIGIN,
    description: show.description,
    inLanguage: "en",
    author: { "@type": "Person", name: show.author },
    image: `${POD_ORIGIN}${show.cover}`,
    webFeed: `${POD_ORIGIN}/feed.xml`,
  };

  return (
    <main className="flex-1">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="flex flex-col items-center px-5 pb-16 pt-16 text-center sm:pt-24">
        <p className="font-display text-[11px] tracking-[0.42em] text-dim">A SUMMON.GUIDE PODCAST</p>
        <h1 className="mt-5 font-display text-[40px] font-normal leading-[1.1] tracking-[0.14em] text-moon/85 sm:text-6xl">SUMMONED</h1>
        <p className="mt-4 max-w-md font-serif text-xl italic leading-snug text-mist">Long conversations with history&apos;s greatest minds.</p>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-mist">
          One great per episode, 30 to 90 minutes, recorded through summon.guide. When it ends, you can keep talking with them yourself.
        </p>
        <Progress published={published.length} target={show.targetEpisodes} />
      </section>

      <section className="border-t border-edge px-5 py-14 sm:px-8">
        <div className="mx-auto max-w-4xl">
          {latest && latestGuide ? (
            <article className="grid items-center gap-6 border border-edge bg-raised p-6 sm:grid-cols-[auto_1fr] sm:p-8">
              <div className="relative size-28 overflow-hidden rounded-full border border-edge sm:size-36">
                <GuidePortrait name={latestGuide.name} src={latestGuide.portrait ?? undefined} sizes="144px" decorative />
              </div>
              <div>
                <p className="font-display text-xs tracking-[0.28em] text-dim">LATEST · {episodeLabel(latest)}</p>
                <h2 className="mt-2 font-serif text-3xl font-medium leading-tight">
                  <Link href={`/${latest.slug}`} className="hover:text-gold-700">{latest.title}</Link>
                </h2>
                <p className="mt-2 text-[15px] text-mist">{latest.summary}</p>
                <p className="mt-2 font-mono text-[13px] tabular-nums text-dim">{formatRuntime(latest.durationSeconds)}</p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link href={`/${latest.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-moon/40 px-6 font-display text-xs tracking-[0.24em] hover:bg-moon hover:text-night">LISTEN</Link>
                  <SummonCta guide={latestGuide} campaign={latest.slug} />
                </div>
              </div>
            </article>
          ) : (
            <div className="text-center">
              <p className="font-display text-xs tracking-[0.32em] text-dim">FIRST CONVERSATION</p>
              <h2 className="mt-3 font-serif text-3xl font-medium sm:text-4xl">In preparation</h2>
              <p className="mx-auto mt-3 max-w-md text-[15px] text-mist">The first three guests on the list. Any guest with a guide already takes your questions on summon.guide.</p>
              <ul className="mt-10 grid gap-4 sm:grid-cols-3">
                {candidates.map((guide) => (
                  <li key={guide.slot} className="flex flex-col items-center border border-dashed border-edge p-6">
                    <span className="self-start font-display text-xs tracking-[0.28em] text-dim">{String(guide.slot).padStart(3, "0")}</span>
                    <div className="relative mt-2 size-24 overflow-hidden rounded-full border border-edge bg-night grayscale">
                      <GuidePortrait name={guide.name} src={guide.portrait ?? undefined} sizes="96px" decorative />
                    </div>
                    <p className="mt-3 font-serif text-xl">{guide.name}</p>
                    <p className="mt-1 font-display text-[10px] tracking-[0.2em] text-dim">{guide.era.toUpperCase()}</p>
                    <div className="mt-4"><SummonCta guide={guide} campaign="home" variant="outline" /></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-10 flex justify-center">
            <Link href="/episodes" className="inline-flex min-h-11 items-center border border-moon/40 px-6 font-display text-xs tracking-[0.28em] text-moon transition-colors hover:bg-moon hover:text-night">
              SEE ALL {show.targetEpisodes}
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-edge px-5 py-16 sm:px-8">
        <Meander className="mx-auto" />
        <ol className="mx-auto mt-10 grid max-w-4xl gap-8 text-center sm:grid-cols-3">
          {[
            ["LISTEN", "Hear a long, unhurried conversation with one great."],
            ["SUMMON", "Open that same guide on summon.guide."],
            ["ASK", "Bring your own question and keep the conversation going."],
          ].map(([title, body]) => (
            <li key={title}>
              <p className="font-display text-sm tracking-[0.28em]">{title}</p>
              <p className="mt-3 font-serif text-lg italic leading-snug text-mist">{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
