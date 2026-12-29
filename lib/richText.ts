// Reads a hader description (HTML from its editor) into a small tree of allowed
// tags. The page renders that tree as React elements, so nothing from hader is
// ever injected as raw HTML: unknown tags are dropped (their text stays), and
// every attribute except a safe link address is ignored.
import { decode } from "./normalize.ts";

export type RichTag = "p" | "h3" | "h4" | "ul" | "ol" | "li" | "blockquote" | "strong" | "em" | "s" | "a" | "br";
export type RichNode = string | { tag: RichTag; href?: string; children: RichNode[] };
type RichElement = Exclude<RichNode, string>;

// Headings start at h3: the page's own section titles are h2.
const TAGS: Record<string, RichTag> = {
  p: "p", div: "p", h1: "h3", h2: "h3", h3: "h4", h4: "h4", h5: "h4", h6: "h4", ul: "ul", ol: "ol", li: "li", blockquote: "blockquote",
  strong: "strong", b: "strong", em: "em", i: "em", s: "s", del: "s", strike: "s", a: "a", br: "br",
};
const TOKEN = /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
const INLINE = new Set<RichTag>(["strong", "em", "s", "a", "br"]);
const SAFE_HREF = /^(?:https?:\/\/|mailto:|tel:|\/(?![/\\]))/i;

/** True when the text has paragraphs, headings or lists, i.e. is worth rendering as rich text. */
export const isRichText = (s: string | null | undefined): s is string => /<(?:p|div|h[1-6]|ul|ol|blockquote)[\s>]/i.test(s ?? "");

const hasText = (n: RichNode): boolean => (typeof n === "string" ? n.trim() !== "" : n.children.some(hasText));

/** As browsers do: a new block ends an unclosed paragraph or heading, and a new list item ends the previous one. */
function closeOpenBlock(stack: RichElement[], tag: RichTag) {
  const container = stack.findLastIndex((e) => (tag === "li" ? e.tag === "ul" || e.tag === "ol" : e.tag === "li" || e.tag === "blockquote"));
  const open = stack.findIndex((e, i) => i > container && (e.tag === "p" || e.tag === "h3" || e.tag === "h4" || (tag === "li" && e.tag === "li")));
  if (open >= 0) stack.length = open;
}

export function parseRichText(html: string): RichNode[] {
  const src = html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "");
  const root: RichNode[] = [];
  const stack: RichElement[] = [];
  const add = (n: RichNode) => (stack.length ? stack[stack.length - 1].children : root).push(n);
  const text = (s: string) => s && add(decode(s).replace(/\s+/g, " "));

  let last = 0;
  for (const m of src.matchAll(TOKEN)) {
    text(src.slice(last, m.index));
    last = m.index + m[0].length;
    const tag = TAGS[m[2]?.toLowerCase()];
    if (!tag) continue;
    if (tag === "br") add({ tag, children: [] });
    else if (m[1]) {
      const open = stack.findLastIndex((e) => e.tag === tag);
      if (open >= 0) stack.length = open;
    } else {
      if (!INLINE.has(tag)) closeOpenBlock(stack, tag);
      const el: RichElement = { tag, children: [] };
      if (tag === "a") {
        const h = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[3]);
        const href = decode(h?.[1] ?? h?.[2] ?? "").trim();
        if (SAFE_HREF.test(href)) el.href = href;
      }
      add(el);
      stack.push(el);
    }
  }
  text(src.slice(last));
  return tidy(root, true);
}

/** Drops empty blocks (the editor's blank lines) and the whitespace between blocks; loose top-level text becomes a paragraph. */
function tidy(nodes: RichNode[], top = false): RichNode[] {
  const out: RichNode[] = [];
  let loose: RichElement | null = null;
  for (const n of nodes) {
    const inline = typeof n === "string" || INLINE.has(n.tag);
    if (!inline) {
      loose = null;
      if (hasText(n)) out.push({ ...n, children: tidy(n.children) });
    } else if (!top) out.push(typeof n === "string" ? n : { ...n, children: tidy(n.children) });
    else if (loose) loose.children.push(n);
    else if (hasText(n)) out.push((loose = { tag: "p", children: [n] }));
  }
  return out;
}
