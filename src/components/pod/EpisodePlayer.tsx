"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

// One shared seek(seconds) for the whole episode page: chapters, excerpts and
// transcript timestamps all call it. It drives whichever player the listener
// last used, the YouTube embed or the MP3, and starts it playing.

type PlayerApi = { seek: (seconds: number) => void; hasMedia: boolean };
const PlayerContext = createContext<PlayerApi>({ seek: () => {}, hasMedia: false });

const format = (value: number) => {
  const s = Math.max(0, Math.floor(value || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`;
};

type Props = {
  audioUrl: string | null;
  youtubeId: string | null;
  title: string;
  durationSeconds: number | null;
  placeholder: ReactNode;
  children: ReactNode;
};

export default function EpisodePlayer({ audioUrl, youtubeId, title, durationSeconds, placeholder, children }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const video = useRef<HTMLIFrameElement>(null);
  const last = useRef<"audio" | "video">(youtubeId ? "video" : "audio");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(durationSeconds ?? 0);
  const [rate, setRate] = useState(1);

  const command = useCallback((func: string, args: unknown[] = []) => {
    video.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "https://www.youtube-nocookie.com");
  }, []);

  const seek = useCallback((seconds: number) => {
    if (youtubeId && (last.current === "video" || !audioUrl)) {
      command("seekTo", [seconds, true]);
      command("playVideo");
      video.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const el = audio.current;
    if (!el) return;
    el.currentTime = seconds;
    setTime(seconds);
    void el.play().catch(() => {});
  }, [audioUrl, youtubeId, command]);

  // Pressing play on the video makes it the player that chapters drive.
  useEffect(() => {
    if (!youtubeId) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.youtube-nocookie.com" || typeof event.data !== "string") return;
      try {
        const data = JSON.parse(event.data);
        if (data?.info?.playerState === 1) {
          last.current = "video";
          audio.current?.pause();
        }
      } catch {}
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [youtubeId]);

  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => {});
    else el.pause();
  };
  const nudge = (by: number) => {
    const el = audio.current;
    if (el) el.currentTime = Math.min(Math.max(0, el.currentTime + by), el.duration || el.currentTime + by);
  };
  const cycleRate = () => {
    const next = rate >= 2 ? 1 : rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : 2;
    setRate(next);
    if (audio.current) audio.current.playbackRate = next;
  };

  const hasMedia = Boolean(audioUrl || youtubeId);
  return (
    <PlayerContext.Provider value={{ seek, hasMedia }}>
      <div className="mt-8">
      {youtubeId && (
        <div className="aspect-video w-full overflow-hidden border border-edge bg-raised">
          <iframe
            ref={video}
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?enablejsapi=1&rel=0&modestbranding=1`}
            title={`Video: ${title}`}
            className="h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
            onLoad={() => video.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening" }), "https://www.youtube-nocookie.com")}
          />
        </div>
      )}
      {audioUrl && (
        <div className={`${youtubeId ? "mt-3" : ""} sticky bottom-0 z-20 border border-edge bg-raised/95 px-3 py-2 backdrop-blur-sm sm:static sm:px-4 sm:py-3`}>
          <audio
            ref={audio}
            src={audioUrl}
            preload="metadata"
            onPlay={() => { setPlaying(true); last.current = "audio"; command("pauseVideo"); }}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || durationSeconds || 0)}
          />
          <div className="flex items-center gap-2 sm:gap-3">
            <button type="button" onClick={() => nudge(-15)} className="pod-icon-btn" aria-label="Back 15 seconds">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" /><text x="12" y="15.5" textAnchor="middle" fontSize="7" fill="currentColor" stroke="none">15</text></svg>
            </button>
            <button type="button" onClick={toggle} className="grid size-11 shrink-0 place-items-center rounded-full bg-moon text-night transition-colors hover:bg-gold-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500" aria-label={playing ? "Pause" : "Play"}>
              {playing ? (
                <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" /><rect x="14" y="5" width="4" height="14" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" className="ml-0.5 size-5" fill="currentColor" aria-hidden><path d="M7 4.5v15l12-7.5z" /></svg>
              )}
            </button>
            <button type="button" onClick={() => nudge(30)} className="pod-icon-btn" aria-label="Forward 30 seconds">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4" /><text x="12" y="15.5" textAnchor="middle" fontSize="7" fill="currentColor" stroke="none">30</text></svg>
            </button>
            <span className="w-14 shrink-0 text-right font-mono text-[13px] tabular-nums text-mist">{format(time)}</span>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={1}
              value={Math.min(time, duration || 0)}
              onChange={(e) => seek(Number(e.target.value))}
              className="pod-range min-w-0 flex-1"
              aria-label="Seek"
              aria-valuetext={`${format(time)} of ${format(duration)}`}
              style={{ ["--progress" as string]: `${duration ? (time / duration) * 100 : 0}%` }}
            />
            <span className="hidden w-14 shrink-0 font-mono text-[13px] tabular-nums text-mist sm:inline">{format(duration)}</span>
            <button type="button" onClick={cycleRate} className="pod-icon-btn font-mono text-[13px] tabular-nums" aria-label={`Playback speed ${rate}x`}>
              {rate}x
            </button>
          </div>
        </div>
      )}
      {!hasMedia && placeholder}
      </div>
      {children}
    </PlayerContext.Provider>
  );
}

/** A timestamp that jumps the player there. Disabled until the episode has media. */
export function SeekButton({ seconds, label, className = "" }: { seconds: number; label?: string; className?: string }) {
  const { seek, hasMedia } = useContext(PlayerContext);
  return (
    <button
      type="button"
      onClick={() => seek(seconds)}
      disabled={!hasMedia}
      title={hasMedia ? `Play from ${format(seconds)}` : "Plays once the episode is published"}
      className={`inline-flex min-h-11 shrink-0 items-center font-mono text-[13px] tabular-nums text-gold-500 hover:text-gold-700 disabled:cursor-default disabled:text-dim ${className}`}
    >
      {label ?? format(seconds)}
    </button>
  );
}
