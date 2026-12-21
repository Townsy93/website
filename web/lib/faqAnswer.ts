/**
 * FAQ answers are plain text in Sanity. A link is written inline as
 * [label](/path) or [label](https://example.com). Only site-relative paths and
 * https URLs become links; anything else is left as the literal text it was.
 */
export type AnswerPart = { text: string; href?: string };

const LINK = /\[([^\]\n]+)\]\((\/(?!\/)[^)\s]*|https:\/\/[^)\s]+)\)/g;

export function parseAnswer(answer: string): AnswerPart[] {
  const parts: AnswerPart[] = [];
  let last = 0;
  for (const match of answer.matchAll(LINK)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: answer.slice(last, start) });
    parts.push({ text: match[1], href: match[2] });
    last = start + match[0].length;
  }
  if (last < answer.length) parts.push({ text: answer.slice(last) });
  return parts;
}

/** The answer as plain text, for the FAQPage structured data. */
export function plainAnswer(answer: string): string {
  return parseAnswer(answer)
    .map((part) => part.text)
    .join("");
}
