import { summonLink, type Guide } from "@/lib/podcast";

/** "Summon Franklin" into the live guide, or an honest "coming" state when the guide has no page yet. */
export default function SummonCta({ guide, campaign, variant = "solid" }: { guide: Guide; campaign: string; variant?: "solid" | "outline" }) {
  const label = `SUMMON ${guide.shortName.toUpperCase()}`;
  if (!guide.summonUrl) {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex min-h-11 items-center rounded-full border border-dashed border-moon/30 px-6 font-display text-xs tracking-[0.24em] text-mist" aria-disabled>
          {guide.name.toUpperCase()} IS COMING
        </span>
        <span className="text-sm text-mist">
          {guide.name} is not a summon.guide guide yet.{" "}
          <a href={summonLink("https://summon.guide/", campaign)} className="text-moon underline underline-offset-4">Talk to the guides already there</a>.
        </span>
      </div>
    );
  }
  const style =
    variant === "solid"
      ? "bg-moon text-night hover:bg-gold-700"
      : "border border-moon/40 text-moon hover:bg-moon hover:text-night";
  return (
    <a href={summonLink(guide.summonUrl, campaign)} className={`inline-flex min-h-11 items-center justify-center rounded-full px-7 py-2 text-center leading-snug font-display text-xs tracking-[0.24em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${style}`}>
      {label}
    </a>
  );
}
