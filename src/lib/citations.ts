// Guides cite as [Source: "Title"], sometimes [Source: "Title" by Author].
const MARKER = /\[Source:\s*([^\]]+)\]/gi;

/** Split an answer into its prose and the sources it names, each listed once. */
export function parseCitations(text: string): { body: string; citations: string[] } {
  const citations = new Set<string>();
  for (const [, inside] of text.matchAll(MARKER)) {
    for (const source of inside.split(/(?<=["”])\s*[;,]\s*(?=["“])/)) {
      const name = source.trim().replace(/^["“](.+)["”](\s+by\s+.+)?$/, "$1$2").trim();
      if (name) citations.add(name);
    }
  }
  const body = text.replace(MARKER, "").replace(/[ \t]+(?=[.,;:!?](?:\s|$))/g, "").replace(/[ \t]+$/gm, "").trim();
  return { body, citations: [...citations] };
}

/** The markers to keep on a saved answer, so its sources survive a reload and later turns. */
export function citationMarkers(citations: string[]): string {
  return citations.map((name) => `[Source: "${name}"]`).join("\n");
}
