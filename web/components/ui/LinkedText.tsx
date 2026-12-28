import Link from "next/link";

import { parseAnswer } from "@/lib/faqAnswer";

/**
 * Plain text from Sanity with inline [label](/path) links turned into links.
 * "light" is for white cards and sections (deep blue, underlined; orange is
 * only ever used on Deep Blue), "dark" is for Deep Blue sections.
 */
export function LinkedText({
  text,
  tone = "light",
}: {
  text: string;
  tone?: "light" | "dark";
}) {
  const linkClass =
    tone === "dark"
      ? "font-medium text-white underline underline-offset-2 hover:no-underline"
      : "font-medium text-deep-blue underline underline-offset-2 hover:no-underline";
  return (
    <>
      {parseAnswer(text).map((part, index) =>
        part.href ? (
          <Link key={index} href={part.href} className={linkClass}>
            {part.text}
          </Link>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}
