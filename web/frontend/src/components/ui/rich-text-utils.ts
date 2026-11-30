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


export function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (match, body: string) => {
    if (body.charAt(0) === '#') {
      const hex = body.charAt(1).toLowerCase() === 'x';
      const code = Number.parseInt(hex ? body.slice(2) : body.slice(1), hex ? 16 : 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[body] ?? match;
  });
}

export function plainText(value: string): string {
  return decodeEntities(value.replace(/<br\s*\/?>/gi, ' ').replace(/<\/?(sup|sub|code|em|strong)\b[^>]*>/gi, ''));
}
