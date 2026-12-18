import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { episodeLabel, getEpisode, getEpisodes, getGuide, getGuides, getShow, type Guide } from "@/lib/podcast";

// 1200x630 share cards for pod.summon.guide: /og/show for the site, /og/<episode-slug>
// per episode. Marble palette and the site's own TTF fonts, like the summon.guide
// homepage card. Only public-domain portraits (guides.json ogPortrait) are drawn;
// everyone else gets a monogram.

const NIGHT = "#f7f5f0";
const RAISED = "#fffdf9";
const EDGE = "#e2ddd2";
const MOON = "#23211d";
const MIST = "#5c574e";
const BRONZE = "#7d622c";
const size = { width: 1200, height: 630 };

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ slug: "show" }, ...getEpisodes().map((episode) => ({ slug: episode.slug }))];
}

async function fonts() {
  const root = process.cwd();
  const [cinzel, cormorant, cormorantItalic] = await Promise.all([
    readFile(join(root, "src/app/fonts/cinzel-400.ttf")),
    readFile(join(root, "src/app/fonts/cormorant-garamond-500.ttf")),
    readFile(join(root, "src/app/fonts/cormorant-garamond-500-italic.ttf")),
  ]);
  return [
    { name: "Cinzel", data: cinzel, style: "normal" as const, weight: 400 as const },
    { name: "Cormorant", data: cormorant, style: "normal" as const, weight: 500 as const },
    { name: "Cormorant", data: cormorantItalic, style: "italic" as const, weight: 500 as const },
  ];
}

async function Portrait({ guide, diameter }: { guide: Guide; diameter: number }) {
  const inner = diameter - 4;
  const photo = guide.ogPortrait ? await readFile(join(process.cwd(), "public", "og", basename(guide.ogPortrait))) : null;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: diameter, height: diameter, borderRadius: diameter / 2, border: `2px solid ${EDGE}`, backgroundColor: RAISED, overflow: "hidden" }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" width={inner} height={inner} src={`data:image/jpeg;base64,${photo.toString("base64")}`} style={{ width: inner, height: inner, borderRadius: inner / 2, objectFit: "cover" }} />
      ) : (
        <div style={{ display: "flex", fontFamily: "Cinzel", fontSize: diameter * 0.3, letterSpacing: 4, color: MIST }}>
          {guide.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}
        </div>
      )}
    </div>
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const show = getShow();
  const options = { ...size, fonts: await fonts() };

  if (slug === "show") {
    const guides = getGuides().slice(0, 3);
    const portraits = await Promise.all(guides.map((guide) => Portrait({ guide, diameter: 132 })));
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", backgroundColor: NIGHT, padding: "64px 64px 56px", fontFamily: "Cormorant", color: MOON }}>
          <div style={{ display: "flex", fontFamily: "Cinzel", fontSize: 24, letterSpacing: 8, color: MIST }}>A SUMMON.GUIDE PODCAST</div>
          <div style={{ display: "flex", marginTop: 34, fontFamily: "Cinzel", fontSize: 104, lineHeight: 1, letterSpacing: 18 }}>SUMMONED</div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 44, fontStyle: "italic", color: MIST }}>Conversations with history&apos;s greatest minds</div>
          <div style={{ display: "flex", marginTop: "auto", gap: 40 }}>
            {guides.map((guide, i) => (
              <div key={guide.slot} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 200 }}>
                {portraits[i]}
                <div style={{ display: "flex", marginTop: 12, fontSize: 26 }}>{guide.name}</div>
              </div>
            ))}
          </div>
        </div>
      ),
      options,
    );
  }

  const episode = getEpisode(slug);
  const guide = episode ? getGuide(episode.guideSlug) : null;
  if (!episode || !guide) return new Response("Not found", { status: 404 });
  const portrait = await Portrait({ guide, diameter: 340 });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 64, backgroundColor: NIGHT, padding: "0 80px", fontFamily: "Cormorant", color: MOON }}>
        {portrait}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontFamily: "Cinzel", fontSize: 24, letterSpacing: 7, color: MIST }}>{`${show.title.toUpperCase()} · ${episodeLabel(episode)}`}</div>
          <div style={{ display: "flex", marginTop: 26, fontSize: episode.title.length > 48 ? 58 : 70, lineHeight: 1.05 }}>{episode.title}</div>
          <div style={{ display: "flex", width: 120, height: 3, marginTop: 30, backgroundColor: BRONZE }} />
          <div style={{ display: "flex", marginTop: 26, fontSize: 36, fontStyle: "italic", color: MIST }}>{guide.summonUrl ? `Then keep talking with ${guide.shortName} on summon.guide` : `${guide.shortName} is coming to summon.guide`}</div>
        </div>
      </div>
    ),
    options,
  );
}
