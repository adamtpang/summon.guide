import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import GuidePortrait from "@/components/GuidePortrait";
import EpisodePlayer, { SeekButton } from "@/components/pod/EpisodePlayer";
import SummonCta from "@/components/pod/SummonCta";
import {
  episodeLabel,
  formatRuntime,
  getEpisode,
  getEpisodes,
  getGuide,
  isoDuration,
  isPublished,
  POD_ORIGIN,
  readTranscript,
  summonLink,
  type Episode,
} from "@/lib/podcast";

type Props = { params: Promise<{ slug: string }> };

// Every episode file gets a page; drafts are reachable for review but carry
// noindex and stay out of the feed and sitemap.
export const dynamicParams = false;
export function generateStaticParams() {
  return getEpisodes().map((episode) => ({ slug: episode.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const episode = getEpisode((await params).slug);
  if (!episode) return {};
  const published = isPublished(episode);
  return {
    title: episode.title,
    description: episode.summary,
    alternates: { canonical: `/${episode.slug}` },
    robots: published ? undefined : { index: false, follow: false },
    openGraph: {
      type: "video.episode",
      url: `/${episode.slug}`,
      title: `${episode.title} | Summoned`,
      description: episode.summary,
      images: [{ url: `/og/${episode.slug}`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", images: [`/og/${episode.slug}`] },
  };
}

const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export default async function EpisodePage({ params }: Props) {
  const episode = getEpisode((await params).slug);
  if (!episode) notFound();
  const guide = getGuide(episode.guideSlug);
  if (!guide) notFound();

  const published = isPublished(episode);
  const all = getEpisodes().filter((e) => (published ? isPublished(e) : true));
  const index = all.findIndex((e) => e.slug === episode.slug);
  const previous = index > 0 ? all[index - 1] : null;
  const next = index >= 0 && index < all.length - 1 ? all[index + 1] : null;
  const transcript = readTranscript(episode);
  const runtime = formatRuntime(episode.durationSeconds);
  const meta = [guide.name, runtime, episode.publishedAt ? longDate(episode.publishedAt) : null].filter(Boolean).join(" · ");

  return (
    <main className="flex-1 pb-20">
      {published && <EpisodeJsonLd episode={episode} guideName={guide.name} />}
      {!published && (
        <p className="border-b border-edge bg-raised px-5 py-3 text-center text-sm text-mist">
          <span className="font-display text-[11px] tracking-[0.24em] text-moon">PLACEHOLDER</span>{" "}
          This episode is not recorded yet. Title, chapters and media are stand-ins; the page is hidden from search and the feed.
        </p>
      )}

      <div className="mx-auto w-full max-w-3xl px-5 sm:px-8">
        <Link href="/episodes" className="mt-6 inline-flex min-h-11 items-center font-display text-[11px] tracking-[0.24em] text-mist hover:text-moon">
          ← ALL EPISODES
        </Link>

        <header className="mt-6">
          <p className="font-display text-xs tracking-[0.32em] text-dim">
            SUMMONED · {episodeLabel(episode)}
            {episode.titleIsWorking && <span className="ml-2 text-gold-500">WORKING TITLE</span>}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-[1.05] sm:text-5xl">{episode.title}</h1>
          <p className="mt-3 text-[15px] text-mist">{meta}</p>
          <div className="mt-6"><SummonCta guide={guide} campaign={episode.slug} /></div>
        </header>

        <EpisodePlayer
          audioUrl={episode.audio.url}
          youtubeId={episode.youtubeId}
          title={episode.title}
          durationSeconds={episode.durationSeconds}
          placeholder={
            <div className="flex items-center gap-5 border border-edge bg-raised p-5">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-edge bg-night">
                <GuidePortrait name={guide.name} src={guide.portrait ?? undefined} sizes="64px" decorative />
              </div>
              <p className="text-[15px] text-mist">Audio and video arrive when the episode is published.</p>
            </div>
          }
        >
          {episode.chapters.length > 0 && (
            <section aria-labelledby="chapters" className="mt-12">
              <h2 id="chapters" className="font-serif text-3xl font-medium">Chapters</h2>
              <ol className="mt-4 divide-y divide-edge border-y border-edge">
                {episode.chapters.map((chapter) => (
                  <li key={chapter.start} className="flex flex-wrap items-center gap-x-4 py-1">
                    <SeekButton seconds={chapter.start} className="w-16" />
                    <span className="min-w-0 flex-1 py-2 text-[16px] text-moon">{chapter.title}</span>
                    {chapter.ask && guide.summonUrl && (
                      <a href={summonLink(guide.summonUrl, episode.slug, "chapter", chapter.ask)} className="inline-flex min-h-11 items-center font-display text-[10px] tracking-[0.2em] text-gold-500 hover:text-gold-700" title={chapter.ask}>
                        ASK {guide.shortName.toUpperCase()} THIS
                      </a>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section aria-labelledby="notes" className="mt-12">
            <h2 id="notes" className="font-serif text-3xl font-medium">Show notes</h2>
            <div className="mt-4 space-y-4 text-[17px] leading-[1.7] text-moon/90">
              {episode.notes.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
            </div>
          </section>

          {episode.excerpts.length > 0 && (
            <section aria-labelledby="excerpts" className="mt-12">
              <h2 id="excerpts" className="font-serif text-3xl font-medium">Key moments</h2>
              <ul className="mt-6 space-y-8">
                {episode.excerpts.map((excerpt) => (
                  <li key={excerpt.start} className="pod-quote">
                    <blockquote className="font-serif text-2xl italic leading-[1.35] text-moon">{excerpt.quote}</blockquote>
                    <p className="mt-1 flex items-center gap-3 text-sm text-mist">
                      <SeekButton seconds={excerpt.start} />
                      <span>{excerpt.speaker === "guide" ? guide.name : "Adam"}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {episode.sources.length > 0 && (
            <section aria-labelledby="sources" className="mt-12">
              <h2 id="sources" className="font-serif text-3xl font-medium">Sources and reading</h2>
              <ul className="mt-4 divide-y divide-edge border-y border-edge">
                {episode.sources.map((source) => (
                  <li key={source.title} className="py-3">
                    {source.url ? (
                      <a href={source.url} className="font-serif text-xl text-moon underline decoration-edge underline-offset-4 hover:decoration-gold-500">{source.title}</a>
                    ) : (
                      <span className="font-serif text-xl text-moon">{source.title}</span>
                    )}
                    {source.note && <p className="mt-1 text-sm text-mist">{source.note}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {transcript && (
            <details className="group mt-12 border-y border-edge">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between font-serif text-3xl font-medium">
                Transcript
                <span className="font-display text-[11px] tracking-[0.24em] text-mist group-open:hidden">SHOW</span>
                <span className="hidden font-display text-[11px] tracking-[0.24em] text-mist group-open:inline">HIDE</span>
              </summary>
              <div className="space-y-3 pb-6 text-[16px] leading-[1.7] text-moon/90">
                <Transcript text={transcript} />
              </div>
            </details>
          )}
        </EpisodePlayer>

        <section className="mt-16 flex flex-col items-center border border-edge bg-raised px-6 py-10 text-center">
          <div className="relative size-20 overflow-hidden rounded-full border border-edge bg-night">
            <GuidePortrait name={guide.name} src={guide.portrait ?? undefined} sizes="80px" decorative />
          </div>
          <p className="mt-3 font-serif text-2xl">{guide.name}</p>
          <p className="mt-1 font-serif text-lg italic text-mist">Keep talking with {guide.shortName}.</p>
          <div className="mt-6"><SummonCta guide={guide} campaign={episode.slug} /></div>
        </section>

        <nav aria-label="More episodes" className="mt-10 grid gap-3 sm:grid-cols-3">
          <EpisodeLink episode={previous} label="PREVIOUS" />
          <Link href="/episodes" className="flex min-h-14 items-center justify-center border border-edge px-4 font-display text-[11px] tracking-[0.24em] text-mist hover:text-moon">
            ALL EPISODES
          </Link>
          <EpisodeLink episode={next} label="NEXT" align="right" />
        </nav>
      </div>
    </main>
  );
}

function EpisodeLink({ episode, label, align = "left" }: { episode: Episode | null; label: string; align?: "left" | "right" }) {
  if (!episode) return <span className="hidden sm:block" />;
  return (
    <Link href={`/${episode.slug}`} className={`flex min-h-14 flex-col justify-center border border-edge px-4 py-2 hover:border-moon/40 ${align === "right" ? "sm:items-end sm:text-right" : ""}`}>
      <span className="font-display text-[10px] tracking-[0.24em] text-dim">{label}</span>
      <span className="font-serif text-lg leading-tight">{episode.title}</span>
    </Link>
  );
}

const STAMP = /^\[((?:\d+:)?\d{1,2}:\d{2})\]\s*(.*)$/;
const toSeconds = (stamp: string) => stamp.split(":").reduce((total, part) => total * 60 + Number(part), 0);

/** Plain paragraphs; a line that starts with [mm:ss] or [h:mm:ss] gets a jump-to button. */
function Transcript({ text }: { text: string }) {
  return text
    .split(/\n\s*\n|\n(?=\[)/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, i) => {
      const match = block.match(STAMP);
      if (!match) return <p key={i}>{block}</p>;
      return (
        <p key={i} className="flex gap-3">
          <SeekButton seconds={toSeconds(match[1])} label={match[1]} className="!min-h-0 pt-[3px]" />
          <span>{match[2]}</span>
        </p>
      );
    });
}

function EpisodeJsonLd({ episode, guideName }: { episode: Episode; guideName: string }) {
  const url = `${POD_ORIGIN}/${episode.slug}`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "PodcastEpisode",
        name: episode.title,
        url,
        episodeNumber: episode.episodeNumber,
        datePublished: episode.publishedAt,
        description: episode.summary,
        ...(episode.durationSeconds ? { duration: isoDuration(episode.durationSeconds), timeRequired: isoDuration(episode.durationSeconds) } : {}),
        ...(episode.audio.url ? { associatedMedia: { "@type": "MediaObject", contentUrl: episode.audio.url, encodingFormat: episode.audio.type } } : {}),
        about: { "@type": "Person", name: guideName },
        partOfSeries: { "@type": "PodcastSeries", name: "Summoned", url: POD_ORIGIN },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Summoned", item: POD_ORIGIN },
          { "@type": "ListItem", position: 2, name: "Episodes", item: `${POD_ORIGIN}/episodes` },
          { "@type": "ListItem", position: 3, name: episode.title, item: url },
        ],
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
