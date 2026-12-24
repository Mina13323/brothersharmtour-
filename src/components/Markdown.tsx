import type { ReactNode } from "react";

/**
 * Minimal, safe Markdown renderer for blog posts. It builds React elements
 * directly (no innerHTML), so authored content can never inject markup.
 *
 * Supported: ## / ### headings, paragraphs, - and 1. lists, > quotes,
 * ![alt](url) images, **bold**, *italic*, [text](url) links, --- rules.
 */

const SAFE_URL = /^(https?:\/\/|\/(?!\/)|mailto:|tel:|#)/i;

function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    const token = m[0];
    const key = `${keyPrefix}-${i++}`;
    if (token.startsWith("**")) out.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("*")) out.push(<em key={key}>{token.slice(1, -1)}</em>);
    else {
      const [, label, href] = /\[([^\]]+)\]\(([^)\s]+)\)/.exec(token)!;
      if (SAFE_URL.test(href)) {
        const external = /^https?:/i.test(href);
        out.push(
          <a key={key} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {label}
          </a>,
        );
      } else out.push(label);
    }
    last = m.index! + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let n = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();
    const key = `b${n++}`;
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    if (heading) {
      const H = heading[1].length === 2 ? "h2" : "h3";
      blocks.push(<H key={key}>{inline(heading[2], key)}</H>);
      i++;
    } else if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={key} />);
      i++;
    } else if (/^!\[[^\]]*\]\([^)\s]+\)$/.test(line.trim())) {
      const [, alt, src] = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line.trim())!;
      if (SAFE_URL.test(src)) {
        blocks.push(
          <figure key={key}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} loading="lazy" decoding="async" />
            {alt ? <figcaption>{alt}</figcaption> : null}
          </figure>,
        );
      }
      i++;
    } else if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push(<blockquote key={key}>{inline(quote.join(" "), key)}</blockquote>);
    } else if (/^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      const itemRe = ordered ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/;
      while (i < lines.length && itemRe.test(lines[i])) items.push(lines[i++].replace(itemRe, ""));
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List key={key}>
          {items.map((it, j) => (
            <li key={j}>{inline(it, `${key}-${j}`)}</li>
          ))}
        </List>,
      );
    } else {
      const para: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{2,3}\s|>|---+$|!\[|\s*[-*]\s+|\s*\d+\.\s+)/.test(lines[i])
      ) {
        para.push(lines[i++].trim());
      }
      if (!para.length) {
        para.push(lines[i++].trim());
      }
      blocks.push(<p key={key}>{inline(para.join(" "), key)}</p>);
    }
  }

  return <div className="blog-prose">{blocks}</div>;
}
