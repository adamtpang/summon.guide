import { buildFeed } from "@/lib/podcastFeed";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildFeed(), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
