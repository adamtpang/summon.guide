import { POD_ORIGIN, publishedEpisodes } from "@/lib/podcast";

// The podcast host's own sitemap: home, the index, and published episodes only.
export const dynamic = "force-static";

export function GET() {
  const urls = [
    { loc: POD_ORIGIN, lastmod: null as string | null },
    { loc: `${POD_ORIGIN}/episodes`, lastmod: null },
    ...publishedEpisodes().map((episode) => ({ loc: `${POD_ORIGIN}/${episode.slug}`, lastmod: episode.publishedAt })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
