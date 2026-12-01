import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

// A small Markdown renderer for owner copy stored in the database
// (Service.longDescription, Service.pricingGuidance). Server-only by use (no
// 'use client'), no dependency, and never HTML: the source is turned into
// React elements, so React escapes every piece of text. There is no
// dangerouslySetInnerHTML anywhere, and raw HTML in the source shows as text.
//
// Supported, and nothing else:
// - paragraphs (lines separated by a blank line; single line breaks join)
// - "#" headings of any level, all rendered as h3 (the page section is an h2,
//   so the heading order stays valid)
// - "-", "*" or "+" bullet lists and "1." or "1)" numbered lists (no nesting)
// - **bold** and *italic*, nestable
// - [text](url) links to a site path ("/contact") or an https:// URL; any
//   other link shows its text only
// - a backslash escapes the next punctuation character
// Everything else (code, images, tables, quotes, HTML) shows as plain text.
//
// The parser runs in linear time: each closing-marker search either succeeds
// (and consumes the text) or marks that marker as absent for the rest of the
// text, the next "]" is found once per stretch of text, and link destinations
// come from one pass that pairs every "(" with its ")". Long lines or many
// unmatched markers cannot slow a render.

export type MarkdownBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'bullets' | 'numbers'; items: string[] };

const HEADING_OPEN = /^ {0,3}#{1,6}(?=\s|$)/;
const BULLET = /^ {0,3}[-*+]\s+(.*)$/;
const NUMBER = /^ {0,3}\d{1,9}[.)]\s+(.*)$/;
const ESCAPABLE = new Set('\\`*_{}[]()#+-.!>|~<'.split(''));
const MAX_NESTING = 3;
const MAX_DESTINATION = 2048;

/** The text of an ATX heading line ("## Title ##" -> "Title"), or null if the line is not one. */
function headingText(line: string): string | null {
  const open = HEADING_OPEN.exec(line);
  if (!open) return null;
  let text = line.slice(open[0].length).trim();
  // An optional closing run of "#", when it follows a space.
  let end = text.length;
  while (end > 0 && text[end - 1] === '#') end -= 1;
  if (end === 0) text = '';
  else if (end < text.length && /\s/.test(text[end - 1])) text = text.slice(0, end).trim();
  return text;
}

/** Splits the source into blocks (exported for tests). */
export function parseBlocks(source: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  // The block being built; kept in an object so the helpers below can reset it.
  const state: { open: MarkdownBlock | null } = { open: null };
  const close = () => {
    if (state.open) blocks.push(state.open);
    state.open = null;
  };

  for (const rawLine of source.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.replace(/\t/g, '    ');
    if (line.trim() === '') {
      close();
      continue;
    }
    const heading = headingText(line);
    if (heading !== null) {
      close();
      if (heading) blocks.push({ kind: 'heading', text: heading });
      continue;
    }
    const bullet = BULLET.exec(line);
    const item = bullet ?? NUMBER.exec(line);
    const open = state.open;
    if (item) {
      const kind = bullet ? 'bullets' : 'numbers';
      if (open?.kind === kind) open.items.push(item[1].trim());
      else {
        close();
        state.open = { kind, items: [item[1].trim()] };
      }
      continue;
    }
    const text = line.trim();
    if (open?.kind === 'paragraph') open.text += ` ${text}`;
    else if ((open?.kind === 'bullets' || open?.kind === 'numbers') && /^\s/.test(line)) {
      // An indented line continues the last list item.
      open.items[open.items.length - 1] += ` ${text}`;
    } else {
      close();
      state.open = { kind: 'paragraph', text };
    }
  }
  close();
  return blocks;
}

/** A site path ("/contact", not "//host") or an absolute https URL; anything else is refused. */
export function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (/^\/(?![/\\])/.test(href) && !/[\s\\]/.test(href)) return href;
  try {
    const url = new URL(href);
    if (url.protocol === 'https:' && url.hostname && !url.username && !url.password) return url.href;
  } catch {
    // not a URL
  }
  return null;
}

/**
 * Link destinations of one inline text, indexed in one pass: for every "(",
 * the ")" that closes it (balanced, backslash escapes skipped), and for every
 * position, the next whitespace. A destination is the text between a "(" and
 * its ")" when it holds no whitespace and is at most MAX_DESTINATION long, so
 * each link check afterwards is constant time ("alert(1)" stays whole).
 */
function indexDestinations(text: string): (open: number) => number {
  const closeOf = new Int32Array(text.length).fill(-1);
  const nextSpace = new Int32Array(text.length + 1).fill(text.length);
  const stack: number[] = [];
  for (let at = 0; at < text.length; at += 1) {
    const ch = text[at];
    if (ch === '\\') at += 1;
    else if (ch === '(') stack.push(at);
    else if (ch === ')' && stack.length > 0) closeOf[stack.pop() as number] = at;
  }
  for (let at = text.length - 1; at >= 0; at -= 1) nextSpace[at] = /\s/.test(text[at]) ? at : nextSpace[at + 1];
  return (open) => {
    const close = closeOf[open];
    return close !== -1 && nextSpace[open] > close && close - open - 1 <= MAX_DESTINATION ? close : -1;
  };
}

/** Index of the closing marker (not followed by another marker character), or -1. */
function findCloser(text: string, marker: string, from: number): number {
  let at = text.indexOf(marker, from);
  while (at !== -1) {
    const before = text[at - 1];
    const after = text[at + marker.length];
    if (before !== undefined && /\S/.test(before) && before !== '\\' && after !== '*' && at > from) return at;
    at = text.indexOf(marker, at + 1);
  }
  return -1;
}

function parseInline(text: string, depth: number, inLink: boolean, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let buffer = '';
  const absent = new Set<string>(); // closing markers known not to occur in the rest of the text
  let closeBracket = -2; // cached position of the next "]" (-1 = none left)
  let destinationEnd: ((open: number) => number) | null = null; // built on the first link candidate
  const flush = () => {
    if (buffer) out.push(buffer);
    buffer = '';
  };
  const key = () => `${keyPrefix}${out.length}`;

  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    if (ch === '\\' && i + 1 < text.length && ESCAPABLE.has(text[i + 1])) {
      buffer += text[i + 1];
      i += 2;
      continue;
    }

    if (ch === '*') {
      const marker = text.startsWith('**', i) ? '**' : '*';
      const next = text[i + marker.length];
      if (depth < MAX_NESTING && !absent.has(marker) && next !== undefined && /\S/.test(next)) {
        const close = findCloser(text, marker, i + marker.length);
        if (close === -1) absent.add(marker);
        else {
          flush();
          const k = key();
          const inner = parseInline(text.slice(i + marker.length, close), depth + 1, inLink, `${k}.`);
          out.push(marker === '**' ? <strong key={k}>{inner}</strong> : <em key={k}>{inner}</em>);
          i = close + marker.length;
          continue;
        }
      }
      buffer += marker;
      i += marker.length;
      continue;
    }

    if (ch === '[' && !inLink && depth < MAX_NESTING) {
      if (closeBracket !== -1 && closeBracket < i) closeBracket = text.indexOf(']', i + 1);
      if (closeBracket > i && text[closeBracket + 1] === '(') {
        destinationEnd ??= indexDestinations(text);
        const closeParen = destinationEnd(closeBracket + 1);
        if (closeParen !== -1) {
          const label = text.slice(i + 1, closeBracket);
          const href = safeHref(text.slice(closeBracket + 2, closeParen));
          flush();
          const k = key();
          const inner = parseInline(label, depth + 1, true, `${k}.`);
          if (href === null) out.push(<React.Fragment key={k}>{inner}</React.Fragment>);
          else if (href.startsWith('/')) {
            out.push(
              <Link key={k} href={href}>
                {inner}
              </Link>,
            );
          } else {
            out.push(
              <a key={k} href={href} rel="noopener noreferrer">
                {inner}
              </a>,
            );
          }
          i = closeParen + 1;
          continue;
        }
      }
    }

    buffer += ch;
    i += 1;
  }
  flush();
  return out;
}

/** Inline content of one block as React nodes (exported for tests). */
export function renderInline(text: string): React.ReactNode[] {
  return parseInline(text, 0, false, 'i');
}

type MarkdownProps = {
  source: string;
  className?: string;
};

/** Owner Markdown as plain, escaped React elements (see the rules above). */
export function Markdown({ source, className }: MarkdownProps) {
  const blocks = parseBlocks(source);
  return (
    <div className={cn('max-w-[65ch] space-y-md [overflow-wrap:anywhere]', className)}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case 'heading':
            return (
              <h3 key={index} className="pt-sm">
                {renderInline(block.text)}
              </h3>
            );
          case 'bullets':
          case 'numbers': {
            const List = block.kind === 'bullets' ? 'ul' : 'ol';
            return (
              <List key={index} className={cn('space-y-xs pl-lg', block.kind === 'bullets' ? 'list-disc' : 'list-decimal')}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInline(item)}</li>
                ))}
              </List>
            );
          }
          default:
            return <p key={index}>{renderInline(block.text)}</p>;
        }
      })}
    </div>
  );
}
