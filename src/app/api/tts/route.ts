import { ElevenLabsClient } from "elevenlabs";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { claimFreeVoice, FREE_COOKIE, FREE_VOICE_CHARS, releaseFreeVoice } from "@/lib/freeAnswer";
import { trimToSentence } from "@/lib/spokenText";
import { getVoiceId } from "@/lib/voices";

function getClient() {
  if (!process.env.ELEVENLABS_API_KEY) {
    throw new Error("ElevenLabs API key not configured");
  }
  return new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });
}

// Voice costs money per character, so it is for signed-in people, plus the one
// free answer a visitor just received.
export async function POST(req: NextRequest) {
  let freeVoice: string | null = null;
  try {
    const { text, figureSlug } = await req.json();

    if (!text || typeof text !== "string") {
      return Response.json({ error: "Text is required" }, { status: 400 });
    }

    const session = await auth();
    if (!session?.user?.id) {
      freeVoice = await claimFreeVoice(req.cookies.get(FREE_COOKIE)?.value, String(figureSlug ?? ""), text);
      if (!freeVoice) {
        return Response.json({ error: "Sign in to hear this." }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
      }
    }

    const client = getClient();
    const voiceId = getVoiceId(figureSlug);

    // Limit text length to control costs
    const trimmedText = freeVoice ? trimToSentence(text, FREE_VOICE_CHARS) : text.slice(0, 2000);

    const audioStream = await client.textToSpeech.convert(voiceId, {
      text: trimmedText,
      model_id: "eleven_turbo_v2_5",
      voice_settings: {
        stability: 0.7,
        similarity_boost: 0.8,
        style: 0.3,
        use_speaker_boost: true,
      },
    });

    // Collect the stream into a buffer
    const chunks: Uint8Array[] = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }
    const audioBuffer = Buffer.concat(chunks);
    if (!audioBuffer.length) throw new Error("EmptyAudio");

    return new Response(audioBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (freeVoice) await releaseFreeVoice(freeVoice);
    console.error("TTS request failed", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ error: "Voice is unavailable right now." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
