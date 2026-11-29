import { createElement, type ReactNode } from 'react';

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  radic: '√',
  isin: '∈',
  notin: '∉',
  ni: '∋',
  ne: '≠',
  ge: '≥',
  le: '≤',
  minus: '−',
  plusmn: '±',
  mnplus: '∓',
  times: '×',
  divide: '÷',
  middot: '·',
  cdot: '·',
  theta: 'θ',
  pi: 'π',
  omega: 'ω',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  phi: 'φ',
  rho: 'ρ',
  sigma: 'σ',
  mu: 'μ',
  lambda: 'λ',
  cup: '∪',
  cap: '∩',
  sub: '⊂',
  sup: '⊃',
  sube: '⊆',
  supe: '⊇',
  empty: '∅',
  prime: '′',
  rarr: '→',
  larr: '←',
  hArr: '⇔',
  rArr: '⇒',
  compfn: '∘',
  lowast: '∗',
  sum: '∑',
  prod: '∏',
  int: '∫',
  infin: '∞',
  asymp: '≈',
  equiv: '≡',
  deg: '°',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  sup2: '²',
  sup3: '³',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
};

const TAG_PATTERN = /<(\/?)(sup|sub|code|em|strong)\b[^>]*>|<br\s*\/?>/gi;

type InlineTag = 'sup' | 'sub' | 'code' | 'em' | 'strong';

export function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (match, body: string) => {
    if (body.charAt(0) === '#') {
      const hex = body.charAt(1).toLowerCase() === 'x';
      const code = Number.parseInt(hex ? body.slice(2) : body.slice(1), hex ? 16 : 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[body] ?? match;
  });
}

export function plainText(value: string): string {
  return decodeEntities(value.replace(/<br\s*\/?>/gi, ' ').replace(/<\/?(sup|sub|code|em|strong)\b[^>]*>/gi, ''));
}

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
