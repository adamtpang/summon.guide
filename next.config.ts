import type { NextConfig } from "next";
import { readdirSync, readFileSync } from "node:fs";
import guideUrls from "./data/guide-urls.json";

// Old long slugs map to short canonical slugs.
// Keep this in sync with figures.ts.
const SLUG_REDIRECTS: Array<[string, string]> = [
  ["john-d-rockefeller", "rockefeller"],
  ["benjamin-franklin", "franklin"],
  ["elon-musk", "elon"],
  ["alexander-the-great", "alexander"],
  ["david-deutsch", "deutsch"],
];

// Every origin the browser loads from, and nothing else. PostHog serves its
// config and lazy extensions from the assets host and receives events on the
// ingest host; Google profile photos come from googleusercontent; guide
// portraits can fall back to Wikimedia. Fonts, music, and scenes are local.
// 'unsafe-inline' stays on scripts because Next inlines its hydration data
// without nonces on statically rendered pages.
const POSTHOG = ["https://us.i.posthog.com", "https://us-assets.i.posthog.com"];
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${POSTHOG.join(" ")}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://upload.wikimedia.org https://lh3.googleusercontent.com ${POSTHOG.join(" ")}`,
  "font-src 'self' data:",
  `connect-src 'self' ${POSTHOG.join(" ")}`,
  "media-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

// pod.summon.guide (the Summoned podcast) is served by this same app. Its pages
// live under src/app/(pod)/pod, and the rules below route only that host there,
// so nothing on summon.guide changes. pod.localhost is for local previews
// (browsers resolve it to 127.0.0.1); no one else can send that host to Vercel.
const POD_HOSTS = ["pod.summon.guide", "pod.localhost"];
// Single-segment paths the podcast host leaves alone (framework files and icons).
const POD_PASS = "_|api/|icon|apple-icon|opengraph-image|twitter-image|manifest";

// The podcast embeds YouTube (privacy-enhanced) and plays MP3s from wherever the
// episodes are hosted, so only its responses widen frame-src and media-src.
const podAudioOrigins = [
  ...new Set(
    readdirSync("content/podcast/episodes")
      .filter((file) => file.endsWith(".json"))
      .map((file) => JSON.parse(readFileSync(`content/podcast/episodes/${file}`, "utf8")).audio?.url as string | null)
      .filter((url): url is string => Boolean(url) && /^https:/.test(url!))
      .map((url) => new URL(url).origin),
  ),
];
const POD_CONTENT_SECURITY_POLICY = CONTENT_SECURITY_POLICY
  .replace("media-src 'self' blob: data:", ["media-src 'self' blob: data:", ...podAudioOrigins].join(" "))
  .replace("frame-src 'self'", "frame-src 'self' https://www.youtube-nocookie.com");

const nextConfig: NextConfig = {
  async headers() {
    // Dev mode needs eval for React refresh, so the policy ships with builds only.
    if (process.env.NODE_ENV !== "production") return [];
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // Later rules win for the same header, so this replaces the CSP on the podcast host only.
      ...POD_HOSTS.map((value) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value }],
        headers: [{ key: "Content-Security-Policy", value: POD_CONTENT_SECURITY_POLICY }],
      })),
    ];
  },
  // Agent builds and durable session artifacts belong to Eve, not Next routes.
  outputFileTracingExcludes: { "/*": ["./eve-guides/**/*", "./scripts/sage-rag/**/*"] },
  reactCompiler: true,
  images: {
    // Newly onboarded guides use public-domain Wikimedia portraits until a
    // local /public/portraits/<slug>.jpg is added. This unblocks the guide
    // onboarding pipeline (see GUIDE_ONBOARDING.md) without a manual
    // image-download step per figure.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/wikipedia/commons/**",
      },
    ],
  },
  async rewrites() {
    const onPod = (value: string) => [{ type: "host" as const, value }];
    return {
      // beforeFiles rules run in order and keep going after a match, which is
      // why every pattern below skips paths that already start with /pod.
      beforeFiles: [
        ...POD_HOSTS.flatMap((host) => [
          // The internal /pod paths are not public URLs on the podcast host either.
          { source: "/pod/:path*", has: onPod(host), destination: "/pod/not-found" },
          { source: "/pod", has: onPod(host), destination: "/pod/not-found" },
          // An episode, or the episode index: pod.summon.guide/<slug>.
          { source: `/:slug((?!(?:pod|${POD_PASS})(?:$|-))[a-z0-9][a-z0-9-]*)`, has: onPod(host), destination: "/pod/:slug" },
          { source: "/", has: onPod(host), destination: "/pod" },
          { source: "/feed.xml", has: onPod(host), destination: "/pod/feed.xml" },
          { source: "/sitemap.xml", has: onPod(host), destination: "/pod/sitemap.xml" },
          { source: "/robots.txt", has: onPod(host), destination: "/pod/robots.txt" },
          { source: "/cover.jpg", has: onPod(host), destination: "/pod/cover.jpg" },
          { source: "/chapters/:file", has: onPod(host), destination: "/pod/chapters/:file" },
          { source: "/og/:slug", has: onPod(host), destination: "/pod/og/:slug" },
          // Any other page path is not part of the podcast: show its 404 rather than a summon.guide page.
          { source: `/:path((?!pod(?:/|$)|${POD_PASS})[^.]+)`, has: onPod(host), destination: "/pod/not-found" },
        ]),
        // The podcast's internal paths stay hidden on summon.guide, where /pod already 404s today.
        {
          source: "/pod/:path*",
          missing: POD_HOSTS.map((value) => ({ type: "host" as const, value })),
          destination: "/__pod",
        },
        {
          source: "/pod",
          missing: POD_HOSTS.map((value) => ({ type: "host" as const, value })),
          destination: "/__pod",
        },
      ],
      afterFiles: guideUrls.filter(r => r.slug !== r.publicSlug).flatMap(r => [
        { source: `/${r.publicSlug}`, destination: `/${r.slug}` },
        { source: `/${r.publicSlug}/about`, destination: `/${r.slug}/about` },
      ]),
      fallback: [],
    };
  },
  async redirects() {
    return [
      ...guideUrls.flatMap(r => r.aliases.filter(alias => alias !== r.publicSlug).flatMap(alias => [
        { source: `/${alias}`, destination: `/${r.publicSlug}`, permanent: true },
        { source: `/${alias}/about`, destination: `/${r.publicSlug}/about`, permanent: true },
      ])),
      { source: "/founders-lens", destination: "/sage", permanent: true },
      { source: "/founders-podcast", destination: "/sage", permanent: true },
      { source: "/chat/source/founders-podcast", destination: "/sage", permanent: true },
      { source: "/chat/source/:slug", destination: "/:slug", permanent: true },
      ...SLUG_REDIRECTS.map(([oldSlug, newSlug]) => ({ source: `/chat/${oldSlug}`, destination: `/${newSlug}`, permanent: true })),
      { source: "/chat/:slug", destination: "/:slug", permanent: true },
      ...SLUG_REDIRECTS.flatMap(([oldSlug, newSlug]) => [
      // Profile page
      {
        source: `/${oldSlug}`,
        destination: `/${newSlug}`,
        permanent: true,
      },
      // OG image
      {
        source: `/api/og/${oldSlug}`,
        destination: `/api/og/${newSlug}`,
        permanent: true,
      },
    ])];
  },
};

export default nextConfig;
