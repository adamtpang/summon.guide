import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { answerFingerprint } from "@/lib/spokenText";

// One free answer, with voice, before sign-in. Every limit is enforced here on
// the server and counted in Postgres, so clearing cookies or calling the API
// directly cannot get past the daily cap:
//   1 per visitor (signed cookie), 3 per network per day, FREE_ANSWERS_PER_DAY overall.
// If the counter cannot be reached the answer is "sign in", never "free".

export const FREE_COOKIE = "summon_free";
export const FREE_QUESTION_CHARS = 2_000;
export const FREE_ANSWER_TOKENS = 700;
export const FREE_VOICE_CHARS = 900;
const FREE_PER_NETWORK_PER_DAY = 3;
const DEFAULT_DAILY_CAP = 50;
const HARD_DAILY_CAP = 200;

export const FREE_ANSWER_RULE =
  "LENGTH: This answer is read aloud to someone meeting you for the first time. Answer in 60 to 110 words, one or two short paragraphs, and make one useful point. Keep the citation and follow-up lines.";

/** Overall free answers per day. FREE_ANSWERS_PER_DAY=0 switches the free answer off. */
export function dailyFreeCap(value = process.env.FREE_ANSWERS_PER_DAY): number {
  if (value === undefined || value.trim() === "") return DEFAULT_DAILY_CAP;
  const cap = Number(value);
  return Number.isInteger(cap) && cap >= 0 ? Math.min(cap, HARD_DAILY_CAP) : DEFAULT_DAILY_CAP;
}

function sign(value: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return createHmac("sha256", secret).update(`summon-free:${value}`).digest("base64url");
}

/** The visitor id inside a cookie we signed, or null for anything else. */
export function readVisitor(cookie: string | undefined): string | null {
  const [id, mac, extra] = (cookie ?? "").split(".");
  if (!id || !mac || extra !== undefined) return null;
  const expected = Buffer.from(sign(id));
  const given = Buffer.from(mac);
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : null;
}

/** The caller's network. IPv6 is cut to its /64 so one connection is one network. */
export function networkOf(headers: Headers): string {
  const ip =
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown";
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.split("::");
  const left = head.split(":").filter(Boolean);
  const right = tail.split(":").filter(Boolean);
  const full = ip.includes("::") ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return full.slice(0, 4).map((part) => part.replace(/^0+(?=.)/, "").toLowerCase()).join(":");
}

class CapReached extends Error {}

type Claim = { visitorKey: string; cookie: string };

/** Take the visitor's one free answer, or return null when they must sign in. */
export async function claimFreeAnswer(headers: Headers, cookie: string | undefined): Promise<Claim | null> {
  const cap = dailyFreeCap();
  if (!cap) return null;
  try {
    const id = readVisitor(cookie) ?? randomBytes(16).toString("base64url");
    const day = new Date().toISOString().slice(0, 10);
    const visitorKey = `visitor:${sign(id)}`;
    const limits: [string, number][] = [
      [visitorKey, 1],
      // Salted with the day, so no address is stored and days cannot be linked.
      [`network:${day}:${sign(`${day}:${networkOf(headers)}`)}`, FREE_PER_NETWORK_PER_DAY],
      [`day:${day}`, cap],
    ];
    // All three or none. Each insert counts up only while under its limit, and
    // Postgres locks the row, so simultaneous requests cannot slip past.
    await prisma.$transaction(async (tx) => {
      for (const [key, limit] of limits) {
        const counted = await tx.$executeRaw`
          INSERT INTO "FreeAnswerUsage" ("key", "count") VALUES (${key}, 1)
          ON CONFLICT ("key") DO UPDATE SET "count" = "FreeAnswerUsage"."count" + 1
          WHERE "FreeAnswerUsage"."count" < ${limit}`;
        if (counted === 0) throw new CapReached();
      }
    });
    return { visitorKey, cookie: `${id}.${sign(id)}` };
  } catch (error) {
    if (!(error instanceof CapReached)) console.error("[free-answer] counter unavailable", error instanceof Error ? error.name : error);
    return null;
  }
}

/** The answer never arrived: give the visitor their turn back. The day's count stays. */
async function releaseFreeAnswer(visitorKey: string) {
  await prisma.freeAnswerUsage.deleteMany({ where: { key: visitorKey, answerHash: null } });
}

/** Pass the stream through unchanged, then note which answer may be voiced for free. */
export function recordFreeAnswer(response: Response, claim: Claim, figureSlug: string): Response {
  if (!response.body) return response;
  const decoder = new TextDecoder();
  let buffer = "";
  let answer = "";
  let failed = false;
  const read = (frame: string) => {
    const data = frame.startsWith("data:") ? frame.slice(5).trim() : "";
    if (!data || data === "[DONE]") return;
    try {
      const event = JSON.parse(data) as { text?: string; error?: string };
      if (event.text) answer += event.text;
      if (event.error) failed = true;
    } catch {
      // Not ours to judge; the browser sees the same bytes.
    }
  };
  const tap = new TransformStream<Uint8Array, Uint8Array>({
    async transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true });
      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";
      frames.forEach(read);
      // Saved before the end marker goes out, so the voice request that follows
      // the last word always finds it.
      if (new TextDecoder().decode(chunk).includes("[DONE]")) await settle();
      controller.enqueue(chunk);
    },
    async flush() {
      if (buffer) read(buffer);
      await settle();
    },
  });
  let settled = false;
  const settle = async () => {
    if (settled) return;
    settled = true;
    try {
      if (failed || !answer.trim()) await releaseFreeAnswer(claim.visitorKey);
      else {
        await prisma.freeAnswerUsage.update({
          where: { key: claim.visitorKey },
          data: { answerHash: sign(`${figureSlug}:${answerFingerprint(answer)}`) },
        });
      }
    } catch (error) {
      console.error("[free-answer] could not record the answer", error instanceof Error ? error.name : error);
    }
  };
  const headers = new Headers(response.headers);
  headers.append(
    "Set-Cookie",
    `${FREE_COOKIE}=${claim.cookie}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
  return new Response(response.body.pipeThrough(tap), { status: response.status, headers });
}

/**
 * Claim the one free voicing of the visitor's own free answer. Only the exact
 * answer the guide gave, in that guide's voice, so this is not a free
 * text-to-speech service. Returns the key to release if the voice fails.
 */
export async function claimFreeVoice(cookie: string | undefined, figureSlug: string, text: string): Promise<string | null> {
  try {
    const id = readVisitor(cookie);
    if (!id) return null;
    const key = `visitor:${sign(id)}`;
    const claimed = await prisma.freeAnswerUsage.updateMany({
      where: { key, voicedAt: null, answerHash: sign(`${figureSlug}:${answerFingerprint(text)}`) },
      data: { voicedAt: new Date() },
    });
    return claimed.count ? key : null;
  } catch (error) {
    console.error("[free-answer] voice claim failed", error instanceof Error ? error.name : error);
    return null;
  }
}

export async function releaseFreeVoice(key: string) {
  await prisma.freeAnswerUsage.updateMany({ where: { key }, data: { voicedAt: null } }).catch(() => undefined);
}
