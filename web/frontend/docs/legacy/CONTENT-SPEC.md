# Nerdlyy — Lesson Content Spec (v2)

Each topic page (`topics/<id>.html` shell) renders from:
1. **curriculum metadata** (`js/data/curriculum.js`) — name, objectives, equations, lab links,
2. **a content file** `js/data/content/ch<N>.js` — the lesson prose you write.

Your chapter file registers `N.content` entries for EVERY topic id of your chapter.

## File shape (js/data/content/ch4.js)

```js
/* Nerdlyy lesson content — Chapter 4: Work, Energy and Power */
(function (N) {
  'use strict';
  N.content = N.content || {};
  N.content['work-constant-force'] = { /* ... see below ... */ };
  N.content['work-variable-force'] = { /* ... */ };
  // ... one entry per topic id in your chapter (exact ids from curriculum.js)
})(window.NERDLYY = window.NERDLYY || {});
```

## Entry shape (per topic)

```js
N.content['work-constant-force'] = {
  intro: [ /* 2 paragraphs: the real-world motivation, why this topic exists */ ],
  sections: [
    { heading: '…', body: [ '…', '…' ] },   // 3–5 sections, 1–3 paragraphs each
    // teaching order: intuition → precise definitions → math with worked reasoning →
    // applications → limitations/assumptions
  ],
  workedExample: {
    problem: '…',
    solution: [
      'Step 1 — given: …',
      'Step 2 — find: …',
      'Step 3 — principle: …',
      'Step 4 — substitution: …',
      'Answer: … (with unit) + reasonableness check'
    ]
  },
  keyPoints: [ '…', '…', '…' ],              // 4–6 revision bullets
  misconceptions: [
    { wrong: '…students often say…', right: '…the correct physics…' }  // 2–3
  ],
  checks: [                                    // 3 self-check questions (quiz engine)
    { q: '…?', options: ['A','B','C','D'], a: 1, why: '…explanation…' },
    { q: '…?', options: ['A','B','C','D'], a: 0, why: '…' },
    { q: '…?', options: ['A','B','C','D'], a: 2, why: '…' }
  ],
  faq: [ { q: '…', a: '…' }, { q: '…', a: '…' } ]
};
```

## Quality bar (per topic)
- 600–900 words of body prose. **No section with fewer than 3 sentences.**
- Intuition first: open with the phenomenon or problem that motivates the concept.
- Every formula used in prose must appear with symbols defined and SI units.
- Worked example: full board-style steps, arithmetic you have verified yourself.
- Misconceptions must be real student errors, corrected with reasoning.
- Checks must be answerable from YOUR content, options plausible, `why` explains.
- HTML allowed in prose: `<strong>`, `<em>`, `<sub>`, `<sup>`. No images, no links.
- NO emoji. No invented page references. No exam guarantees.
- Mine `/home/z/my-project/scripts/legacy-content/*.js` for relevant prose to adapt
  (the old module-level lessons), but split/expand to topic level — each topic must
  stand alone.

## Consistency
- Terminology follows the topic `objectives` in curriculum.js.
- Cross-reference labs by name ("the lab below", "in the interactive experiment") —
  the page template already links them; do not hard-code URLs in prose.
- `node --check js/data/content/ch<N>.js` must pass; then open 2–3 of your topic
  pages in a browser (or at minimum verify via the audit script) — no console errors.
