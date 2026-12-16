import { FOLLOWUP_RULE } from "@/lib/guidePrompts";
import { SAFETY_RULES } from "@/lib/crisis";
import { PERSON_GUIDE_RULES, personVoiceRules } from "@/lib/guideContract";

import { auth } from "@/auth";
import type { ChatMessageInput } from "@/lib/aiTypes";
import { buildGuideGrounding } from "@/lib/guideRetrieval";
import { styleBlock } from "@/lib/guideStyle";
import { AI_CONFIG, getFigure } from "@/lib/figures";
import {
  authenticateMcpToken,
  consumeGuideSession,
  licenseError,
} from "@/lib/membership";
import { isLifeContextBrief, LIFE_CONTEXT_RULES } from "@/lib/lifeContext";
import {
  claimFreeAnswer,
  FREE_ANSWER_RULE,
  FREE_ANSWER_TOKENS,
  FREE_COOKIE,
  FREE_QUESTION_CHARS,
  recordFreeAnswer,
} from "@/lib/freeAnswer";
import { streamOpenRouter } from "@/lib/openrouter";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const session = await auth();
  const mcpUserId = session?.user?.id
    ? null
    : await authenticateMcpToken(req.headers.get("authorization"));
  const userId = session?.user?.id ?? mcpUserId ?? undefined;
  // A visitor with no account and no token may have one free answer. Everyone
  // else goes through the membership check exactly as before.
  const visitor = !userId && !req.headers.get("authorization");
  if (!visitor) {
    const license = await consumeGuideSession(userId);
    if (!license.ok) return licenseError(license);
  }

  const { figure: figureSlug, messages: sentMessages, mode } = (await req.json()) as {
    figure?: string;
    messages?: ChatMessageInput[];
    mode?: string;
  };
  const figure = figureSlug ? getFigure(figureSlug) : undefined;
  if (!figure) {
    return Response.json({ error: "Figure not found" }, { status: 404 });
  }
  if (!Array.isArray(sentMessages) || !sentMessages.length) {
    return Response.json({ error: "Messages required" }, { status: 400 });
  }

  // The free answer takes one short question and nothing else from the request.
  const question = sentMessages.at(-1);
  const free =
    visitor &&
    sentMessages.length === 1 &&
    question?.role === "user" &&
    typeof question.content === "string" &&
    question.content.trim() &&
    question.content.length <= FREE_QUESTION_CHARS
      ? await claimFreeAnswer(req.headers, req.cookies.get(FREE_COOKIE)?.value)
      : null;
  if (visitor && !free) return licenseError({ ok: false, code: "sign_in_required" });
  const messages: ChatMessageInput[] = free
    ? [{ role: "user", content: question!.content }]
    : sentMessages;

  // Keep the persona and its documented corpus together in one system
  // message. OpenRouter tries the current free-quality queue first and then
  // automatically falls through to capped-cost models when needed.
  const query = messages.filter(message => message.role === "user").slice(-3).map(message => message.content).join("\n").slice(-8000);
  const grounding = buildGuideGrounding(figure.slug, query);
  const hasLifeContext = messages.some(
    (message) => message.role === "user" && isLifeContextBrief(message.content),
  );
  const systemText = [
    figure.systemPrompt,
    styleBlock(figure.slug),
    `EVIDENCE: Ground substantive advice and biographical claims in relevant retrieved notes with exact source citations. Distinguish what you actually said or did from how you apply it to the user's situation. Only use quotation marks for exact words that appear in the provided notes, never for paraphrases or generated advice. If the notes do not support the answer, say so plainly and ask a useful clarifying question instead of inventing a position. If no retrieved corpus is connected, say that your sources here are limited. Never use em dashes or en dashes; use commas, periods, or parentheses.`,
    grounding,
    PERSON_GUIDE_RULES,
    SAFETY_RULES,
    hasLifeContext ? LIFE_CONTEXT_RULES : "",
    mode === "voice" ? "VOICE CONVERSATION: Give a natural spoken response, usually 2-4 short sentences. Make one useful point, then ask one thoughtful question if needed. Avoid lists, headings, and long monologues. Keep source citations at the end for the transcript. Stay in first person as the guide; never imply a real phone connection." : "",
    personVoiceRules(figure.name, /present|contemporary|living/i.test(figure.era), figure.members),
  ]
    .filter(Boolean)
    .join("\n\n");

  const answer = streamOpenRouter({
    system: [systemText, free ? FREE_ANSWER_RULE : "", FOLLOWUP_RULE].filter(Boolean).join("\n\n"),
    messages,
    maxTokens: free ? FREE_ANSWER_TOKENS : AI_CONFIG.maxTokens,
    logLabel: free ? "chat/free" : "chat",
  });
  return free ? recordFreeAnswer(answer, free, figure.slug) : answer;
}
