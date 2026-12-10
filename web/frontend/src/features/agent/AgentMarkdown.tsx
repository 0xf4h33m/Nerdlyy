import { Fragment, createElement, type ReactNode } from 'react';

type MarkdownBlock =
  | { type: 'heading'; level: number; text: string; key: number }
  | { type: 'paragraph'; text: string; key: number }
  | { type: 'unordered-list'; items: string[]; key: number }
  | { type: 'ordered-list'; items: string[]; key: number }
  | { type: 'blockquote'; text: string; key: number }
  | { type: 'code'; language: string; text: string; key: number }
  | { type: 'rule'; key: number };

const INLINE_MARKDOWN = /(\[[^\]]+\]\((?:https?:\/\/|mailto:|\/|#)[^)]+\)|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|`[^`\n]+`|\*[^*\n]+\*|_[^_\n]+_)/g;
const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/u;
const UNORDERED_ITEM = /^\s*[-+*]\s+(.+)$/u;
const ORDERED_ITEM = /^\s*\d+[.)]\s+(.+)$/u;
const FENCE = /^\s*```([^\s`]*)\s*$/u;

function renderInline(value: string, keyPrefix: string, caretClassName?: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let index = 0;

  INLINE_MARKDOWN.lastIndex = 0;
  for (const match of value.matchAll(INLINE_MARKDOWN)) {
    const token = match[0];
    const start = match.index ?? 0;
    if (start > lastIndex) nodes.push(value.slice(lastIndex, start));

    let node: ReactNode = token;
    const key = keyPrefix + '-' + index++;
    if (token.startsWith('**') && token.endsWith('**')) {
      node = createElement('strong', { key }, token.slice(2, -2));
    } else if (token.startsWith('__') && token.endsWith('__')) {
      node = createElement('strong', { key }, token.slice(2, -2));
    } else if (token.startsWith('`') && token.endsWith('`')) {
      node = createElement('code', { key }, token.slice(1, -1));
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      node = createElement('del', { key }, token.slice(2, -2));
    } else if (token.startsWith('*') && token.endsWith('*')) {
      node = createElement('em', { key }, token.slice(1, -1));
    } else if (token.startsWith('_') && token.endsWith('_')) {
      node = createElement('em', { key }, token.slice(1, -1));
    } else {
      const link = /^\[([^\]]+)\]\((https?:\/\/[^)]+|mailto:[^)]+|\/[^)]+|#[^)]+)\)$/u.exec(token);
      if (link) {
        const href = link[2];
        node = createElement('a', {
          key,
          href,
          ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
        }, link[1]);
      }
    }

    nodes.push(node);
    lastIndex = start + token.length;
  }

  if (lastIndex < value.length) nodes.push(value.slice(lastIndex));
  if (nodes.length === 0) nodes.push(value);
  if (caretClassName) {
    nodes.push(createElement('span', { key: keyPrefix + '-streaming-caret', className: caretClassName, 'aria-hidden': true }));
  }
  return nodes;
}

function isBlockStart(line: string): boolean {
  return HEADING.test(line)
    || FENCE.test(line)
    || /^\s{0,3}(?:---+|\*\*\*+|___+)\s*$/u.test(line)
    || UNORDERED_ITEM.test(line)
    || ORDERED_ITEM.test(line)
    || /^\s*>/u.test(line);
}

function parseBlocks(content: string): MarkdownBlock[] {
  const lines = content.replace(/\r\n?/gu, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      const language = fence[1] ?? '';
      index += 1;
      const codeLines: string[] = [];
      while (index < lines.length && !/^\s*```\s*$/u.test(lines[index] ?? '')) {
        codeLines.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ type: 'code', language, text: codeLines.join('\n'), key: blocks.length });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1]!.length, text: heading[2] ?? '', key: blocks.length });
      index += 1;
      continue;
    }

    if (/^\s{0,3}(?:---+|\*\*\*+|___+)\s*$/u.test(line)) {
      blocks.push({ type: 'rule', key: blocks.length });
      index += 1;
      continue;
    }

    if (/^\s*>/u.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\s*>/u.test(lines[index] ?? '')) {
        quote.push((lines[index] ?? '').replace(/^\s*>\s?/u, ''));
        index += 1;
      }
      blocks.push({ type: 'blockquote', text: quote.join(' '), key: blocks.length });
      continue;
    }

    const unordered = UNORDERED_ITEM.exec(line);
    if (unordered) {
      const items = [unordered[1] ?? ''];
      index += 1;
      while (index < lines.length) {
        const next = UNORDERED_ITEM.exec(lines[index] ?? '');
        if (!next) break;
        items.push(next[1] ?? '');
        index += 1;
      }
      blocks.push({ type: 'unordered-list', items, key: blocks.length });
      continue;
    }

    const ordered = ORDERED_ITEM.exec(line);
    if (ordered) {
      const items = [ordered[1] ?? ''];
      index += 1;
      while (index < lines.length) {
        const next = ORDERED_ITEM.exec(lines[index] ?? '');
        if (!next) break;
        items.push(next[1] ?? '');
        index += 1;
      }
      blocks.push({ type: 'ordered-list', items, key: blocks.length });
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (index < lines.length) {
      const next = lines[index] ?? '';
      if (!next.trim() || isBlockStart(next)) break;
      paragraph.push(next.trim());
      index += 1;
    }
    blocks.push({ type: 'paragraph', text: paragraph.join(' '), key: blocks.length });
  }

  return blocks;
}

export function AgentMarkdown({
  content,
  className,
  caretClassName,
}: {
  content: string;
  className?: string;
  caretClassName?: string;
}) {
  const blocks = parseBlocks(content);
  if (!content && !caretClassName) return null;

  return (
    <div className={className}>
      {!blocks.length && caretClassName ? <p><span className={caretClassName} aria-hidden="true" /></p> : null}
      {blocks.map((block, blockIndex) => {
        const isLastBlock = blockIndex === blocks.length - 1;
        const trailingCaretClass = isLastBlock ? caretClassName : undefined;
        if (block.type === 'heading') {
          const tag = 'h' + block.level;
          return createElement(tag, { key: block.key }, ...renderInline(block.text, 'heading-' + block.key, trailingCaretClass));
        }
        if (block.type === 'paragraph') {
          return <p key={block.key}>{renderInline(block.text, 'paragraph-' + block.key, trailingCaretClass)}</p>;
        }
        if (block.type === 'unordered-list' || block.type === 'ordered-list') {
          const tag = block.type === 'unordered-list' ? 'ul' : 'ol';
          return createElement(tag, { key: block.key },
            ...block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{renderInline(item, 'list-' + block.key + '-' + itemIndex, isLastBlock && itemIndex === block.items.length - 1 ? caretClassName : undefined)}</li>
            )),
          );
        }
        if (block.type === 'blockquote') {
          return <blockquote key={block.key}>{renderInline(block.text, 'quote-' + block.key, trailingCaretClass)}</blockquote>;
        }
        if (block.type === 'code') {
          return (
            <pre key={block.key} data-language={block.language || undefined}>
              <code>{block.text}{trailingCaretClass ? <span className={trailingCaretClass} aria-hidden="true" /> : null}</code>
            </pre>
          );
        }
        return (
          <Fragment key={block.key}>
            <hr />
            {trailingCaretClass ? <p><span className={trailingCaretClass} aria-hidden="true" /></p> : null}
          </Fragment>
        );
      })}
    </div>
  );
}
