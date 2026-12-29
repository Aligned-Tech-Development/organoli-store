import { Fragment } from "react";
import { isRichText, parseRichText, type RichNode } from "@/lib/richText";

const CLASS: Partial<Record<Exclude<RichNode, string>["tag"], string>> = {
  p: "m-0",
  h3: "m-0 mt-2 text-[1.2em] font-semibold leading-[1.3]",
  h4: "m-0 mt-1 font-semibold leading-[1.3]",
  ul: "m-0 flex list-disc flex-col gap-1.5 pl-5",
  ol: "m-0 list-decimal space-y-1.5 pl-5",
  blockquote: "m-0 border-l-2 border-hairline pl-4 italic",
  strong: "font-semibold",
  a: "underline underline-offset-2",
};

function render(nodes: RichNode[]): React.ReactNode {
  return nodes.map((n, i) => {
    if (typeof n === "string") return <Fragment key={i}>{n}</Fragment>;
    if (n.tag === "br") return <br key={i} />;
    if (n.tag === "a") {
      if (!n.href) return <Fragment key={i}>{render(n.children)}</Fragment>;
      const external = /^https?:/i.test(n.href);
      return (
        <a key={i} href={n.href} className={CLASS.a} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {render(n.children)}
        </a>
      );
    }
    const Tag = n.tag;
    return (
      <Tag key={i} className={CLASS[n.tag]}>
        {render(n.children)}
      </Tag>
    );
  });
}

/** A product description with hader's formatting, or one paragraph per line when there is only plain text. */
export function RichText({ html, text, className = "" }: { html?: string | null; text: string; className?: string }) {
  return (
    <div className={`flex flex-col ${className}`}>
      {isRichText(html)
        ? render(parseRichText(html))
        : text.split("\n").map((line, i) => (
            <p key={i} className="m-0">
              {line}
            </p>
          ))}
    </div>
  );
}
