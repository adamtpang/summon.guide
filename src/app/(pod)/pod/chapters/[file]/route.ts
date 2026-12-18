import { getEpisodes } from "@/lib/podcast";

// Podcasting 2.0 chapters: /chapters/<episode-slug>.json on the podcast host.
export const dynamicParams = false;
export function generateStaticParams() {
  return getEpisodes().map((episode) => ({ file: `${episode.slug}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const episode = getEpisodes().find((e) => `${e.slug}.json` === file);
  if (!episode) return new Response("Not found", { status: 404 });
  const body = {
    version: "1.2.0",
    title: episode.title,
    chapters: episode.chapters.map((chapter) => ({ startTime: chapter.start, title: chapter.title })),
  };
  return Response.json(body, { headers: { "Content-Type": "application/json+chapters; charset=utf-8" } });
}
