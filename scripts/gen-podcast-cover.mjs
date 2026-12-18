// Renders the PLACEHOLDER Summoned cover: 3000x3000 JPEG, no transparency, as
// Apple and Spotify ask. It says PLACEHOLDER on purpose; replace it with the real
// cover before submitting the feed.  node scripts/gen-podcast-cover.mjs
import { ImageResponse } from "next/og.js";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { createElement as h } from "react";

const font = (file) => readFile(new URL(`../src/app/fonts/${file}`, import.meta.url));
const [cinzel, italic] = await Promise.all([font("cinzel-400.ttf"), font("cormorant-garamond-500-italic.ttf")]);
const S = 3000;
const box = (style, ...children) => h("div", { style: { display: "flex", ...style } }, ...children);

const art = box(
  { width: S, height: S, flexDirection: "column", alignItems: "center", justifyContent: "center", backgroundColor: "#f7f5f0", color: "#23211d", border: "60px solid #e2ddd2" },
  box({ fontFamily: "Cinzel", fontSize: 120, letterSpacing: 40, color: "#5c574e" }, "A SUMMON.GUIDE PODCAST"),
  box({ marginTop: 160, fontFamily: "Cinzel", fontSize: 380, letterSpacing: 60 }, "SUMMONED"),
  box({ marginTop: 140, width: 640, height: 10, backgroundColor: "#7d622c" }),
  box({ marginTop: 140, fontFamily: "Cormorant", fontStyle: "italic", fontSize: 190, color: "#5c574e" }, "with Adam Pang"),
  box({ marginTop: 300, fontFamily: "Cinzel", fontSize: 90, letterSpacing: 30, color: "#7d622c" }, "PLACEHOLDER COVER"),
);

const png = Buffer.from(await new ImageResponse(art, {
  width: S, height: S,
  fonts: [{ name: "Cinzel", data: cinzel, weight: 400 }, { name: "Cormorant", data: italic, style: "italic", weight: 500 }],
}).arrayBuffer());
const jpg = await sharp(png).flatten({ background: "#f7f5f0" }).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
await writeFile(new URL("../content/podcast/cover.jpg", import.meta.url), jpg);
console.log(`content/podcast/cover.jpg ${(jpg.length / 1024).toFixed(0)} KB`, await sharp(jpg).metadata().then((m) => `${m.width}x${m.height} ${m.format} alpha=${m.hasAlpha}`));
