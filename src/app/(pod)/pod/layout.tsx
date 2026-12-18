import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { PodFooter, PodHeader } from "@/components/pod/PodShell";
import { getShow, POD_ORIGIN } from "@/lib/podcast";
import "./pod.css";

// Timestamps and runtimes line up in Geist Mono. Loaded here only, so summon.guide pages are unchanged.
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

const show = getShow();

export const metadata: Metadata = {
  metadataBase: new URL(POD_ORIGIN),
  title: { default: `${show.title}: conversations with history's greatest minds`, template: `%s | ${show.title}` },
  description: show.description,
  alternates: { canonical: "/", types: { "application/rss+xml": `${POD_ORIGIN}/feed.xml` } },
  openGraph: { siteName: show.title, type: "website", url: POD_ORIGIN, images: [{ url: "/og/show", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/og/show"] },
};

export default function PodLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${mono.variable} flex min-h-screen flex-col bg-night text-moon`}>
      <PodHeader />
      {children}
      <PodFooter disclosure={show.disclosure} />
    </div>
  );
}
