import type { ChatCitation } from "@/lib/api/types";

const CHUNK_TAG = /\[CHUNK:([^\]]+)\]/gi;

/** Show saved answers that still contain internal chunk tags as Reference numbers. */
export function readableReferences(
  text: string,
  citations: ChatCitation[],
): string {
  const numbers = new Map<string, number>();
  citations.forEach((citation, index) => {
    if (!numbers.has(citation.chunk_id)) {
      numbers.set(citation.chunk_id, index + 1);
    }
  });

  let used = false;
  const replaced = text.replace(CHUNK_TAG, (_match, id: string) => {
    const number = numbers.get(id.trim());
    if (number === undefined) {
      return "";
    }
    used = true;
    return `[Reference ${number}]`;
  });
  if (!used || replaced.includes("\nReferences\n")) {
    return replaced;
  }

  const lines = ["", "References"];
  const seen = new Set<number>();
  for (const match of replaced.matchAll(/\[Reference (\d+)\]/g)) {
    const number = Number(match[1]);
    if (seen.has(number) || number < 1 || number > citations.length) {
      continue;
    }
    seen.add(number);
    const title = citations[number - 1]?.title.trim() || "Untitled";
    lines.push(`${number}. ${title}`);
  }
  if (lines.length === 2) {
    return replaced;
  }
  return `${replaced}${lines.join("\n")}`;
}
