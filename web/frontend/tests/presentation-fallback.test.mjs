import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const moduleSource = await readFile(new URL('../src/features/room/presentation-fallback.ts', import.meta.url), 'utf8');
const compiledModule = ts.transpile(moduleSource, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ES2022,
});
const fallbackModuleUrl = `data:text/javascript;base64,${Buffer.from(compiledModule).toString('base64')}`;
const {
  PRESENTATION_ANSWERS,
  getPresentationFallback,
  getPresentationFallbackForFailure,
  normalizeQuestion,
} = await import(fallbackModuleUrl);

const supportedQuestions = [
  ["What is Newton's second law of motion?", 'newtons-second-law'],
  ['Explain F=ma and show how to rearrange it.', 'force-mass-acceleration'],
  ['Why does a projectile follow a curved path?', 'projectile-motion'],
  ['How do I find horizontal and vertical components of velocity?', 'projectile-components'],
  ['What are the equations of projectile motion?', 'projectile-equations'],
  ['How long does a projectile stay in air?', 'time-of-flight'],
  ['What happens at the highest point of projectile motion?', 'maximum-height'],
  ['How does increasing the launch angle affect horizontal range?', 'horizontal-range'],
];

test('all eight prepared presentation topics have classroom-ready explanations', () => {
  assert.equal(PRESENTATION_ANSWERS.length, 8);
  for (const item of PRESENTATION_ANSWERS) {
    assert.ok(item.answer.trim().length > 250, item.id);
    assert.ok(item.answer.includes('\\[') || item.answer.includes('\\('), item.id);
    assert.ok(item.keywords.length >= 4, item.id);
  }
});

test('matches all eight supported topics and common phrasing variations', () => {
  for (const [question, expectedId] of supportedQuestions) {
    assert.equal(getPresentationFallback(question)?.id, expectedId, question);
  }
  assert.equal(
    getPresentationFallback('If the mass doubles while force stays constant, what happens to acceleration?')?.id,
    'force-mass-acceleration',
  );
  assert.equal(
    getPresentationFallback('At the highest point of projectile motion, what happens to vertical velocity and acceleration?')?.id,
    'maximum-height',
  );
  const realTeacherPrompts = [
    ['Why does an object accelerate when a net force acts on it?', 'newtons-second-law'],
    ['If the mass doubles while force stays constant, what happens to acceleration?', 'force-mass-acceleration'],
    ['Why does a projectile follow a curved path?', 'projectile-motion'],
    ['At the highest point of projectile motion, what happens to vertical velocity and acceleration?', 'maximum-height'],
    ['How does increasing the launch angle affect horizontal range?', 'horizontal-range'],
  ];
  for (const [question, expectedId] of realTeacherPrompts) {
    assert.equal(getPresentationFallback(question)?.id, expectedId, question);
  }
});

test('normalizes case, punctuation, Unicode apostrophes, and spacing', () => {
  assert.equal(normalizeQuestion('  NEWTON’S   SECOND-LAW!!  '), 'newton second law');
  assert.equal(normalizeQuestion('F = ma?'), 'f ma');
  assert.equal(getPresentationFallback('NEWTON’S SECOND-LAW!!')?.id, 'newtons-second-law');
});

test('does not match unrelated or low-confidence single-word questions', () => {
  for (const question of [
    'force',
    'height',
    'projectile',
    'motion',
    'acceleration',
    'Who discovered penicillin?',
    'Explain photosynthesis.',
    'Can you help me with my homework?',
  ]) {
    assert.equal(getPresentationFallback(question), null, question);
  }
});

test('uses a prepared explanation only after a recoverable live lesson failure', () => {
  assert.equal(
    getPresentationFallbackForFailure('Projectile motion', 'live-failure', { code: 'PROVIDER_TIMEOUT' })?.id,
    'projectile-motion',
  );
  assert.equal(
    getPresentationFallbackForFailure('Projectile motion', 'live-failure', { status: 503 })?.id,
    'projectile-motion',
  );
});

test('never masks cancellation, stale turns, success, or preflight failures', () => {
  for (const state of ['cancelled', 'stale', 'success', 'preflight-failure']) {
    assert.equal(getPresentationFallbackForFailure('Projectile motion', state), null, state);
  }
});

test('never masks authentication, authorization, quota, validation, or persistence errors', () => {
  const failures = [
    { status: 401 },
    { status: 403 },
    { status: 429 },
    { code: 'PROVIDER_AUTH_FAILED' },
    { code: 'RATE_LIMITED' },
    { code: 'BUDGET_EXCEEDED' },
    { code: 'PERSISTENCE_UNAVAILABLE' },
    { message: 'Your server-side AI daily limit has been reached.' },
    { message: 'Please sign in to continue your lesson.' },
  ];
  for (const failure of failures) {
    assert.equal(getPresentationFallbackForFailure('Projectile motion', 'live-failure', failure), null);
  }
});
