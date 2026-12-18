import Link from "next/link";

// Header and footer for pod.summon.guide. Same marble tokens, Cinzel labels and
// hairline rules as summon.guide, so the two read as one family.
export function PodHeader() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-edge px-5 sm:px-8">
      <Link href="/" className="inline-flex min-h-14 items-center font-display text-[13px] tracking-[0.3em] text-moon sm:tracking-[0.42em]" aria-label="Summoned home">
        SUMMONED
      </Link>
      <nav className="flex items-center gap-4 font-display text-[10px] tracking-[0.18em] text-mist sm:gap-5 sm:text-[11px] sm:tracking-[0.28em]">
        <Link href="/episodes" className="inline-flex min-h-11 items-center hover:text-moon">EPISODES</Link>
        <a href="https://summon.guide/?utm_source=pod.summon.guide&utm_medium=nav" className="inline-flex min-h-11 items-center hover:text-moon">SUMMON.GUIDE</a>
      </nav>
    </header>
  );
}

export function PodFooter({ disclosure }: { disclosure: string }) {
  return (
    <footer className="mt-auto border-t border-edge px-5 py-6 sm:px-8">
      <p className="mx-auto max-w-3xl text-center font-serif text-[15px] italic leading-snug text-mist">{disclosure}</p>
      <nav className="mt-4 flex flex-wrap justify-center gap-x-5 font-display text-[10px] tracking-[0.2em] text-mist">
        <Link href="/episodes" className="inline-flex min-h-11 items-center hover:text-moon">ALL EPISODES</Link>
        <a href="/feed.xml" className="inline-flex min-h-11 items-center hover:text-moon">RSS FEED</a>
        <a href="https://summon.guide/?utm_source=pod.summon.guide&utm_medium=footer" className="inline-flex min-h-11 items-center hover:text-moon">SUMMON.GUIDE</a>
        <a href="https://summon.guide/credits" className="inline-flex min-h-11 items-center hover:text-moon">CREDITS</a>
        <a href="https://summon.guide/privacy" className="inline-flex min-h-11 items-center hover:text-moon">PRIVACY</a>
      </nav>
    </footer>
  );
}

/** A Greek key band, the same mark the summon.guide homepage uses. */
export function Meander({ className = "" }: { className?: string }) {
  return (
    <svg className={`block h-3 w-48 text-dim ${className}`} viewBox="0 0 96 6" preserveAspectRatio="none" aria-hidden>
      <path d={Array.from({ length: 8 }, (_, i) => `M${i * 12} 6V0h9v4.5H4V2`).join(" ")} fill="none" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  );
}

export function Progress({ published, target }: { published: number; target: number }) {
  return (
    <div className="mt-5 w-full max-w-md">
      <p className="font-mono text-[13px] tabular-nums text-mist">{published} of {target} published</p>
      <div className="mt-2 h-[3px] bg-edge" role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={published} aria-label="Episodes published">
        <div className="h-full bg-gold-500" style={{ width: `${(published / target) * 100}%` }} />
      </div>
    </div>
  );
}
