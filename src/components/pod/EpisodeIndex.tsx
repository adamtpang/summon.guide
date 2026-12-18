"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import GuidePortrait from "@/components/GuidePortrait";

export type Slot = {
  slot: number;
  name: string | null;
  era: string | null;
  disciplines: string[];
  portrait: string | null;
  status: "published" | "coming" | "planned" | "empty";
  episodeTitle: string | null;
  episodeHref: string | null;
  runtime: string | null;
  date: string | null;
  summonHref: string | null;
  shortName: string | null;
};

const STATUS_LABEL = { published: "Published", coming: "Coming soon", planned: "Planned" } as const;

export default function EpisodeIndex({ slots, eras, disciplines }: { slots: Slot[]; eras: string[]; disciplines: string[] }) {
  const [era, setEra] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const filtering = Boolean(era || discipline || status || query.trim());

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return slots.filter((slot) => {
      if (slot.status === "empty") return !filtering;
      if (era && slot.era !== era) return false;
      if (discipline && !slot.disciplines.includes(discipline)) return false;
      if (status && slot.status !== status) return false;
      if (q && !`${slot.name} ${slot.episodeTitle ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [slots, era, discipline, status, query, filtering]);

  return (
    <div>
      <div className="flex flex-col gap-3 border-y border-edge py-4 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="flex min-h-11 flex-1 items-center gap-2 border border-edge bg-raised px-3 focus-within:border-moon/50 sm:min-w-56">
          <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-dim" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
          <span className="sr-only">Search guides and episodes</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a name or episode" className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-moon outline-none placeholder:text-dim" />
        </label>
        <div className="grid grid-cols-3 gap-2 sm:flex">
          <Filter label="Era" value={era} onChange={setEra} options={eras} />
          <Filter label="Discipline" value={discipline} onChange={setDiscipline} options={disciplines} />
          <Filter label="Status" value={status} onChange={setStatus} options={Object.keys(STATUS_LABEL)} labels={STATUS_LABEL} />
        </div>
      </div>
      <p className="mt-3 text-sm text-mist" aria-live="polite">
        {filtering ? `${shown.length} ${shown.length === 1 ? "match" : "matches"}` : `${slots.length} slots`}
        {filtering && (
          <button type="button" onClick={() => { setEra(""); setDiscipline(""); setStatus(""); setQuery(""); }} className="ml-3 inline-flex min-h-11 items-center text-moon underline underline-offset-4">
            Clear
          </button>
        )}
      </p>
      <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((slot) => (
          <li key={slot.slot}><SlotCard slot={slot} /></li>
        ))}
      </ol>
      {filtering && shown.length === 0 && <p className="mt-8 text-center font-serif text-lg italic text-mist">No guide matches yet.</p>}
    </div>
  );
}

function Filter({ label, value, onChange, options, labels }: { label: string; value: string; onChange: (v: string) => void; options: string[]; labels?: Record<string, string> }) {
  return (
    <label className="relative flex min-h-11 items-center border border-edge bg-raised focus-within:border-moon/50">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full min-h-11 w-full appearance-none bg-transparent pl-2.5 pr-7 font-display text-[10px] tracking-[0.1em] text-moon outline-none sm:pl-3 sm:pr-8 sm:text-[11px] sm:tracking-[0.18em]">
        <option value="">{label.toUpperCase()}</option>
        {options.map((option) => <option key={option} value={option}>{(labels?.[option] ?? option).toUpperCase()}</option>)}
      </select>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-2 size-3.5 text-dim" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
    </label>
  );
}

function SlotCard({ slot }: { slot: Slot }) {
  const number = String(slot.slot).padStart(3, "0");
  if (slot.status === "empty") {
    return (
      <div className="flex aspect-[4/5] flex-col justify-between border border-dashed border-edge p-4 text-dim">
        <span className="font-display text-xs tracking-[0.28em]">{number}</span>
        <span className="font-serif text-[15px] italic">To be announced</span>
      </div>
    );
  }
  const planned = slot.status === "planned";
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className="font-display text-xs tracking-[0.28em] text-dim">{number}</span>
        <span className={`font-display text-[10px] tracking-[0.2em] ${slot.status === "published" ? "text-gold-500" : "text-dim"}`}>
          {STATUS_LABEL[slot.status].toUpperCase()}
        </span>
      </div>
      <div className={`relative mx-auto mt-3 size-20 overflow-hidden rounded-full border border-edge bg-night sm:size-24 ${planned ? "grayscale" : ""}`}>
        <GuidePortrait name={slot.name ?? ""} src={slot.portrait ?? undefined} sizes="96px" decorative />
      </div>
      <p className="mt-3 text-center font-serif text-xl leading-tight text-moon">{slot.name}</p>
      <p className="mt-1 text-center font-display text-[10px] tracking-[0.2em] text-dim">{slot.era?.toUpperCase()}</p>
      {slot.episodeTitle && <p className="mt-2 line-clamp-2 text-center text-sm text-mist">{slot.episodeTitle}</p>}
      {(slot.runtime || slot.date) && (
        <p className="mt-1 text-center font-mono text-[12px] tabular-nums text-dim">{[slot.runtime, slot.date].filter(Boolean).join(" · ")}</p>
      )}
    </>
  );
  return (
    <div className={`flex h-full flex-col border p-4 ${planned ? "border-dashed border-edge" : "border-edge bg-raised"}`}>
      {slot.episodeHref ? (
        <Link href={slot.episodeHref} className="flex-1 hover:opacity-90" aria-label={`${slot.name}: ${slot.episodeTitle}`}>{body}</Link>
      ) : (
        <div className={`flex-1 ${planned ? "opacity-60" : ""}`}>{body}</div>
      )}
      {slot.summonHref && (
        <a href={slot.summonHref} className="mt-2 inline-flex min-h-11 items-center justify-center font-display text-[10px] tracking-[0.22em] text-gold-500 hover:text-gold-700">
          SUMMON {slot.shortName?.toUpperCase()}
        </a>
      )}
    </div>
  );
}
