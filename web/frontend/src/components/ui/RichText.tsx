import { createElement, type ReactNode } from 'react';
import { decodeEntities } from './rich-text-utils';


const TAG_PATTERN = /<(\/?)(sup|sub|code|em|strong)\b[^>]*>|<br\s*\/?>/gi;

type InlineTag = 'sup' | 'sub' | 'code' | 'em' | 'strong';

function parseInline(value: string): ReactNode[] {
  const root: ReactNode[] = [];
  const stack: Array<{ tag: InlineTag; children: ReactNode[] }> = [];
  let current = root;
  let lastIndex = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  TAG_PATTERN.lastIndex = 0;
  while ((match = TAG_PATTERN.exec(value))) {
    if (match.index > lastIndex) current.push(decodeEntities(value.slice(lastIndex, match.index)));
    const closing = match[1] === '/';
    const tag = match[2]?.toLowerCase() as InlineTag | undefined;

    if (!tag) {
      current.push(createElement('br', { key: 'br-' + key++ }));
    } else if (!closing) {
      const frame = { tag, children: [] as ReactNode[] };
      stack.push(frame);
      current = frame.children;
    } else {
      let index = stack.length - 1;
      while (index >= 0 && stack[index].tag !== tag) index -= 1;
      if (index < 0) {
        current.push(decodeEntities(match[0]));
      } else {
        while (stack.length - 1 > index) {
          const frame = stack.pop();
          if (!frame) break;
          current = stack.length ? stack[stack.length - 1].children : root;
          current.push(...frame.children);
        }
        const frame = stack.pop();
        if (frame) {
          current = stack.length ? stack[stack.length - 1].children : root;
          current.push(createElement(tag, { key: tag + '-' + key++ }, ...frame.children));
        }
      }
    }
    lastIndex = TAG_PATTERN.lastIndex;
  }

  if (lastIndex < value.length) current.push(decodeEntities(value.slice(lastIndex)));
  while (stack.length) {
    const frame = stack.pop();
    if (!frame) break;
    current = stack.length ? stack[stack.length - 1].children : root;
    current.push(createElement(frame.tag, { key: frame.tag + '-' + key++ }, ...frame.children));
  }
  return root;
}

export function RichText({ value }: { value: string }) {
  if (!value) return null;
  return <>{parseInline(value)}</>;
}
