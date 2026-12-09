// Plain-text excerpt of markdown/HTML post content for feed cards.
const MAX_CHARS = 250;

export function toPlainText(content: string): string[] {
  const text = content
    .replace(/<(script|style|iframe)[\s\S]*?(<\/\1>|$)/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/(\*\*|__|\*|_|~~|`)/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

export function makeExcerpt(content: string | null): string {
  if (!content) return "";
  const paragraphs = toPlainText(content);
  if (paragraphs.length === 0) return "";
  const first = paragraphs[0];
  const hasMore = paragraphs.length > 1;
  if (first.length <= MAX_CHARS) return hasMore ? `${first}…` : first;
  const cut = first.slice(0, MAX_CHARS);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > MAX_CHARS * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s,.;:!?，。；：！？]+$/, "")}…`;
}
