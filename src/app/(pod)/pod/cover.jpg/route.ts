import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Show cover for the feed and podcast apps, served on pod.summon.guide only.
// Replace content/podcast/cover.jpg (3000x3000 JPEG, no transparency) to change it.
export const dynamic = "force-static";

export async function GET() {
  const image = await readFile(join(process.cwd(), "content", "podcast", "cover.jpg"));
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=0, s-maxage=86400" } });
}
