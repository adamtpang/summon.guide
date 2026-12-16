import { answerFingerprint, spokenText } from "@/lib/spokenText";

// Browser side. One ElevenLabs request per answer: the automatic read-aloud and
// the Listen button share the same audio instead of paying for it twice.
const MAX_KEPT = 12;
const kept = new Map<string, Blob>();

export async function fetchGuideVoice(text: string, figureSlug: string, signal?: AbortSignal): Promise<Blob> {
  const key = `${figureSlug}:${answerFingerprint(text)}`;
  const cached = kept.get(key);
  if (cached) return cached;
  const response = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: spokenText(text), figureSlug }),
    signal,
  });
  if (response.status === 401) throw new Error("Sign in to hear this answer.");
  if (!response.ok) throw new Error("Voice is unavailable right now. You can still read the answer.");
  const blob = await response.blob();
  kept.set(key, blob);
  if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value!);
  return blob;
}
