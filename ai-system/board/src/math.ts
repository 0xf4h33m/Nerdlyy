export type MathTag = 'mi' | 'mn' | 'mo' | 'mtext' | 'mrow' | 'mfrac' | 'msqrt' | 'msup' | 'msub' | 'msubsup';
export interface MathNode { readonly tag: MathTag; readonly text?: string; readonly children?: readonly MathNode[] }

const greek: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', theta: 'θ', lambda: 'λ', mu: 'μ',
  pi: 'π', sigma: 'σ', omega: 'ω', phi: 'φ', rho: 'ρ', tau: 'τ', epsilon: 'ε',
};
const operators: Record<string, string> = {
  times: '×', cdot: '·', pm: '±', neq: '≠', le: '≤', ge: '≥', lt: '<', gt: '>', approx: '≈', to: '→',
  rightarrow: '→', infty: '∞', sum: '∑', int: '∫',
};
const functions = new Set(['sin', 'cos', 'tan', 'log', 'ln', 'exp', 'max', 'min']);

type Token = { readonly kind: 'command' | 'number' | 'letter' | 'symbol'; readonly value: string };

export function parseMathExpression(input: string): readonly MathNode[] {
  // The board contract allows math expressions up to 10 000 chars
  // (contracts.ts math maxLength); the parser used to reject anything over
  // 2 000, so every valid long math block failed before rendering.
  if (input.length === 0 || input.length > 10_000 || hasControlCharacter(input)) {
    throw new TypeError('Mathematical expression is empty, oversized, or contains control characters.');
  }
  const source = input.trim().replace(/^\$\$?/u, '').replace(/\$\$?$/u, '');
  const tokens = tokenize(source);
  let cursor = 0;
  const peek = (): Token | undefined => tokens[cursor];
  const take = (): Token => {
    const token = tokens[cursor];
    if (!token) throw new TypeError('Mathematical expression ended unexpectedly.');
    cursor += 1;
    return token;
  };
  const parseGroup = (): MathNode => {
    if (peek()?.value !== '{') return parseAtom();
    take();
    const children = parseRow(true);
    if (peek()?.value !== '}') throw new TypeError('Mathematical expression has an unclosed group.');
    take();
    return row(children);
  };
  const parseAtom = (): MathNode => {
    const token = take();
    if (token.value === '{') {
      cursor -= 1;
      return parseGroup();
    }
    if (token.kind !== 'command') return leaf(symbolTag(token), token.value === '*' ? '×' : token.value);
    if (token.value === 'left' || token.value === 'right') return parseAtom();
    if (token.value === 'frac') return { tag: 'mfrac', children: [parseGroup(), parseGroup()] };
    if (token.value === 'sqrt') return { tag: 'msqrt', children: [parseGroup()] };
    if (greek[token.value]) return leaf('mi', greek[token.value]!);
    if (operators[token.value]) return leaf('mo', operators[token.value]!);
    if (functions.has(token.value)) return leaf('mi', token.value);
    throw new TypeError(`Unsupported mathematical command: \\${token.value}`);
  };
  const parseRow = (stopAtBrace = false): MathNode[] => {
    const result: MathNode[] = [];
    while (cursor < tokens.length && !(stopAtBrace && peek()?.value === '}')) {
      if (peek()?.value === '}') throw new TypeError('Mathematical expression has an unmatched closing group.');
      if (peek()?.value === '^' || peek()?.value === '_') {
        if (result.length === 0) throw new TypeError('Mathematical superscripts and subscripts need a base value.');
        const first = result.pop()!;
        let base = first;
        let subscript: MathNode | undefined;
        let superscript: MathNode | undefined;
        while (peek()?.value === '^' || peek()?.value === '_') {
          const operation = take().value;
          const arg = parseGroup();
          if (operation === '^') {
            if (superscript) throw new TypeError('A value cannot have two superscripts.');
            superscript = arg;
          } else {
            if (subscript) throw new TypeError('A value cannot have two subscripts.');
            subscript = arg;
          }
        }
        const tag: MathTag = superscript && subscript ? 'msubsup' : superscript ? 'msup' : 'msub';
        const children: MathNode[] = [base];
        if (subscript) children.push(subscript);
        if (superscript) children.push(superscript);
        base = { tag, children };
        result.push(base);
      } else result.push(parseAtom());
    }
    return result;
  };
  const nodes = parseRow();
  if (cursor !== tokens.length || nodes.length === 0) throw new TypeError('Mathematical expression is malformed or empty.');
  return nodes;
}

export function serializeMathML(input: string, display: boolean): string {
  const contents = parseMathExpression(input).map(serializeNode).join('');
  const displayMode = display ? ' display="block"' : '';
  return `<math xmlns="http://www.w3.org/1998/Math/MathML"${displayMode} aria-label="${escapeXml(input)}"><mrow>${contents}</mrow></math>`;
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let cursor = 0;
  const matcher = /\s+|\\[A-Za-z]+|\d+(?:\.\d+)?|[A-Za-z]|\[|\]|[{}^_()+\-=/,*|.]/uy;
  while (cursor < source.length) {
    matcher.lastIndex = cursor;
    const match = matcher.exec(source);
    if (!match) throw new TypeError(`Unsupported character in mathematical expression at position ${cursor}.`);
    cursor = matcher.lastIndex;
    const value = match[0]!;
    if (/^\s+$/u.test(value)) continue;
    const kind = value.startsWith('\\') ? 'command' : /^\d/u.test(value) ? 'number' : /^[A-Za-z]$/u.test(value) ? 'letter' : 'symbol';
    tokens.push({ kind, value: kind === 'command' ? value.slice(1) : value });
  }
  return tokens;
}

function symbolTag(token: Token): MathTag {
  if (token.kind === 'number') return 'mn';
  if (token.kind === 'letter') return 'mi';
  if ('+-=/*()[]|,.'.includes(token.value)) return 'mo';
  throw new TypeError('Unsupported mathematical token.');
}

function row(children: readonly MathNode[]): MathNode {
  if (children.length === 0) throw new TypeError('Mathematical groups cannot be empty.');
  return children.length === 1 ? children[0]! : { tag: 'mrow', children };
}

function leaf(tag: MathTag, text: string): MathNode { return { tag, text }; }

function serializeNode(node: MathNode): string {
  const content = node.text === undefined ? (node.children ?? []).map(serializeNode).join('') : escapeXml(node.text);
  return `<${node.tag}>${content}</${node.tag}>`;
}

function escapeXml(value: string): string {
  return value.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;').replace(/'/gu, '&apos;');
}

function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0)!;
    if ((code >= 0 && code <= 8) || code === 11 || code === 12 || (code >= 14 && code <= 31)) return true;
  }
  return false;
}
