// Shared by the browser and the server: what a guide's answer sounds like, and
// a fingerprint that stays the same however the page has tidied the text.

/** The answer as it should be read aloud: no citations, follow-ups or markdown. */
export function spokenText(answer: string): string {
  return answer
    .replace(/\[Source:[^\]]*\]|\[FOLLOWUP:[^\]]*\]/g, "")
    .replace(/[*#]/g, "")
    .replace(/[–—]/g, ",")
    .trim();
}

/** Letters and digits only, so spacing and punctuation cannot change the match. */
export function answerFingerprint(answer: string): string {
  return spokenText(answer).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

/** Cut to a length at the end of a sentence where possible. */
export function trimToSentence(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end > limit * 0.5 ? cut.slice(0, end + 1) : cut;
}
